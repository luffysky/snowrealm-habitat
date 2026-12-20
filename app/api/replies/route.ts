import { NextRequest, NextResponse } from "next/server";
import { getDb, ensureSchema, sha256Hex } from "@/lib/db";
import { linePush } from "@/lib/line-push";

// 收件人回覆：回覆內容在瀏覽器端以領取碼加密，伺服器只存密文。
// 不是公開留言牆：讀取需寄件人 ownerToken，刪除/檢舉同樣驗證身分。
// 長度上限、每份禮物回覆數上限、IP 速率限制防濫用。
const hits = new Map<string, number[]>();
function rateLimit(ip: string): boolean {
  const now = Date.now();
  const list = (hits.get(ip) ?? []).filter((t) => now - t < 60000);
  list.push(now);
  hits.set(ip, list);
  return list.length <= 20;
}

export async function POST(req: NextRequest) {
  const sql = getDb();
  if (!sql) return NextResponse.json({ configured: false, error: "db_not_configured" }, { status: 503 });
  const body = await req.json().catch(() => null);
  if (!body?.action || !body?.giftId) return NextResponse.json({ error: "bad_request" }, { status: 400 });
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  if (!rateLimit(ip)) return NextResponse.json({ error: "rate_limited" }, { status: 429 });
  await ensureSchema();
  await sql`CREATE TABLE IF NOT EXISTS habitat_replies (
    id BIGSERIAL PRIMARY KEY, gift_id TEXT NOT NULL, cipher TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now())`;

  if (body.action === "create") {
    // 收件人須證明持有領取碼（hash 與禮物登記一致）；未登記者不接受回覆
    if (!body.claimCodeHash || !body.cipher) return NextResponse.json({ error: "bad_request" }, { status: 400 });
    if (String(body.cipher).length > 8000) return NextResponse.json({ error: "too_long" }, { status: 413 });
    const gift = await sql`SELECT claim_code_hash, status FROM habitat_gifts WHERE id = ${body.giftId}`;
    if (!gift.length) return NextResponse.json({ error: "gift_not_registered" }, { status: 404 });
    if (gift[0].status === "revoked") return NextResponse.json({ error: "revoked" }, { status: 403 });
    if (gift[0].claim_code_hash !== body.claimCodeHash) return NextResponse.json({ error: "invalid_code" }, { status: 403 });
    const count = await sql`SELECT count(*)::int AS n FROM habitat_replies WHERE gift_id = ${body.giftId}`;
    if ((count[0]?.n ?? 0) >= 20) return NextResponse.json({ error: "reply_limit" }, { status: 429 });
    await sql`INSERT INTO habitat_replies (gift_id, cipher) VALUES (${body.giftId}, ${String(body.cipher)})`;
    try {
      const rows = await sql`SELECT line_user_id FROM habitat_gift_opens WHERE gift_id=${body.giftId}`;
      const uid = (rows as any[])[0]?.line_user_id;
      if (uid) await linePush(uid, "收件人回覆了你的禮物。到「我的收藏／我送出的禮物」閱讀：https://habitat.snowrealm.pet/collection");
    } catch { /* 推播失敗不影響回覆 */ }
    return NextResponse.json({ created: true });
  }

  if (body.action === "list" || body.action === "delete" || body.action === "report") {
    if (!body.ownerToken) return NextResponse.json({ error: "bad_request" }, { status: 400 });
    const gift = await sql`SELECT id FROM habitat_gifts
      WHERE id = ${body.giftId} AND owner_token_hash = ${await sha256Hex(body.ownerToken)}`;
    if (!gift.length) return NextResponse.json({ error: "not_owner" }, { status: 403 });
    if (body.action === "list") {
      const rows = await sql`SELECT id, cipher, created_at FROM habitat_replies
        WHERE gift_id = ${body.giftId} ORDER BY created_at DESC LIMIT 20`;
      return NextResponse.json({ replies: rows });
    }
    if (body.action === "delete") {
      await sql`DELETE FROM habitat_replies WHERE id = ${Number(body.replyId)} AND gift_id = ${body.giftId}`;
      return NextResponse.json({ deleted: true });
    }
    await sql`CREATE TABLE IF NOT EXISTS habitat_reports (
      id BIGSERIAL PRIMARY KEY, gift_id TEXT NOT NULL, reason TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now())`;
    await sql`INSERT INTO habitat_reports (gift_id, reason)
      VALUES (${body.giftId}, ${`reply:${body.replyId} ${String(body.reason ?? "").slice(0, 400)}`})`;
    await sql`DELETE FROM habitat_replies WHERE id = ${Number(body.replyId)} AND gift_id = ${body.giftId}`;
    return NextResponse.json({ reported: true, deleted: true });
  }
  return NextResponse.json({ error: "unknown_action" }, { status: 400 });
}
