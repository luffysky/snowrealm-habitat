import { cleanEnv, cleanEnvText } from "@/lib/env";
import { NextRequest, NextResponse } from "next/server";
import { getDb, ensureSchema, sha256Hex } from "@/lib/db";
import { getCloudConfig, R2CipherStore } from "@/lib/cloud-transfer";
import { normalizeClaimMode } from "@/lib/claim-binding";
import { applyClaim, resetBinding, sessionUserId } from "@/lib/claim-server";

// 模式 C 加密雲端傳送：Neon 只存 metadata（密文位置/狀態），R2 只存密文。
// 密文長期保留至寄件人撤銷/刪除，不自動到期刪除。檔案大小不設硬上限，防濫用靠速率與數量限制。
// R2 或 Neon 未配置時 configured:false，UI 停用此模式。
export async function GET() {
  const config = getCloudConfig();
  const dbReady = Boolean(cleanEnv("DATABASE_URL"));
  return NextResponse.json({
    configured: Boolean(config && dbReady),
    maxCipherBytes: config?.maxCipherBytes ?? 25 * 1024 * 1024,
  });
}

export async function POST(req: NextRequest) {
  const config = getCloudConfig();
  const sql = getDb();
  if (!config || !sql) {
    return NextResponse.json({ configured: false, error: "cloud_not_configured" }, { status: 503 });
  }
  const body = await req.json().catch(() => null);
  if (!body?.action || !body?.giftId) return NextResponse.json({ error: "bad_request" }, { status: 400 });
  await ensureSchema();
  // 速率限制：同 IP 每分鐘最多 20 次（in-memory，單 instance 保護；正式版可換 Upstash）
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  if (!rateLimit(ip)) return NextResponse.json({ error: "rate_limited" }, { status: 429 });
  const store = new R2CipherStore(config);
  const key = `gifts/${body.giftId}.bin`;

  if (body.action === "register") {
    if (!body.productSlug || !body.claimCodeHash || !body.ownerToken || !body.cipherBytes) {
      return NextResponse.json({ error: "bad_request" }, { status: 400 });
    }
    if (config.maxCipherBytes > 0 && body.cipherBytes > config.maxCipherBytes) {
      return NextResponse.json({ error: "cipher_too_large", maxCipherBytes: config.maxCipherBytes }, { status: 413 });
    }
    // 數量上限：全站每日建立上限（可設定參數）
    const today = await sql`SELECT count(*)::int AS n FROM habitat_gifts
      WHERE cloud_key IS NOT NULL AND created_at > now() - interval '1 day'`;
    if ((today[0]?.n ?? 0) >= config.maxGiftsPerDay * 20) {
      return NextResponse.json({ error: "daily_limit_reached" }, { status: 429 });
    }
    await sql`INSERT INTO habitat_gifts (id, product_slug, claim_code_hash, owner_token_hash, cloud_key, claim_mode)
      VALUES (${body.giftId}, ${body.productSlug}, ${body.claimCodeHash},
        ${await sha256Hex(body.ownerToken)}, ${key}, ${normalizeClaimMode(body.claimMode)})
      ON CONFLICT (id) DO NOTHING`;
    return NextResponse.json({
      configured: true, uploadUrl: await store.presignPut(key, body.cipherBytes),
    });
  }

  // 直傳 R2 被瀏覽器/CORS 擋時的備援：密文經本站 API 轉存（仍只有密文，伺服器看不到明文）。
  // 受平台請求體積限制，僅適合約 3MB 內密文；大檔仍走簽名直傳。
  if (body.action === "upload") {
    if (!body.ownerToken || !body.cipherBase64) return NextResponse.json({ error: "bad_request" }, { status: 400 });
    const rows = await sql`SELECT id FROM habitat_gifts
      WHERE id = ${body.giftId} AND owner_token_hash = ${await sha256Hex(body.ownerToken)}`;
    if (!rows.length) return NextResponse.json({ error: "not_found" }, { status: 404 });
    const bytes = Buffer.from(String(body.cipherBase64), "base64");
    if (bytes.length > 3.2 * 1024 * 1024) return NextResponse.json({ error: "cipher_too_large_for_proxy" }, { status: 413 });
    await store.put(key, new Uint8Array(bytes));
    return NextResponse.json({ uploaded: true, bytes: bytes.length });
  }
  if (body.action === "download" || body.action === "claim") {
    if (!body.claimCodeHash && !body.ownerToken) return NextResponse.json({ error: "bad_request" }, { status: 400 });
    const r = await applyClaim(sql, body.giftId, {
      claimCodeHash: body.claimCodeHash ?? "", bindToken: body.bindToken,
      ownerToken: body.ownerToken, userId: await sessionUserId(req),
    });
    if (!r.found || !r.cloudKey) return NextResponse.json({ found: false }, { status: 404 });
    if (r.revoked) return NextResponse.json({ revoked: true });
    if (!r.valid) return NextResponse.json({ valid: false }, { status: 403 });
    if (r.decision === "already-claimed") {
      // 專屬一人已被領取：不給密文、不洩漏內容
      return NextResponse.json({ valid: true, alreadyClaimed: true, decision: r.decision, claimMode: r.claimMode }, { status: 409 });
    }
    if (body.action === "claim") {
      return NextResponse.json({
        valid: true, decision: r.decision, claimMode: r.claimMode,
        ownerPreview: r.decision === "owner-preview",
        downloadUrl: await store.presignGet(r.cloudKey),
      });
    }
    const bytes = await store.getBytes(r.cloudKey);
    return NextResponse.json({ valid: true, decision: r.decision, cipherBase64: Buffer.from(bytes).toString("base64") });
  }

  if (body.action === "reset-binding") {
    if (!body.ownerToken) return NextResponse.json({ error: "bad_request" }, { status: 400 });
    return NextResponse.json({ reset: await resetBinding(sql, body.giftId, body.ownerToken) });
  }

  if (body.action === "revoke") {
    if (!body.ownerToken) return NextResponse.json({ error: "bad_request" }, { status: 400 });
    const rows = await sql`UPDATE habitat_gifts SET status = 'revoked'
      WHERE id = ${body.giftId} AND owner_token_hash = ${await sha256Hex(body.ownerToken)}
      RETURNING cloud_key`;
    if (rows.length && rows[0].cloud_key) await store.delete(rows[0].cloud_key).catch(() => {});
    return NextResponse.json({ revoked: rows.length > 0 });
  }
  if (body.action === "report") {
    // 收件人刪除請求 / 濫用檢舉：記錄待管理員查核，不直接刪（避免惡意刪除他人禮物）
    await sql`CREATE TABLE IF NOT EXISTS habitat_reports (
      id BIGSERIAL PRIMARY KEY, gift_id TEXT NOT NULL, reason TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now())`;
    await sql`INSERT INTO habitat_reports (gift_id, reason)
      VALUES (${body.giftId}, ${String(body.reason ?? "").slice(0, 500)})`;
    return NextResponse.json({ reported: true });
  }
  return NextResponse.json({ error: "unknown_action" }, { status: 400 });
}

const hits = new Map<string, number[]>();
function rateLimit(ip: string): boolean {
  const now = Date.now();
  const list = (hits.get(ip) ?? []).filter((t) => now - t < 60000);
  list.push(now);
  hits.set(ip, list);
  return list.length <= 20;
}
