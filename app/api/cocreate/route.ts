import { NextRequest, NextResponse } from "next/server";
import { getDb, ensureSchema, sha256Hex } from "@/lib/db";

// 多人共創：朋友免註冊提交加密留言（密文存 DB），寄件人審核刪除。
// 防濫用：每邀請上限 50 則、單則密文上限、IP 速率限制（記憶體）。
const ipHits = new Map<string, number[]>();
function rateLimited(ip: string) {
  const now = Date.now();
  const hits = (ipHits.get(ip) ?? []).filter((t) => now - t < 3600_000);
  hits.push(now);
  ipHits.set(ip, hits);
  return hits.length > 20;
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const sql = getDb();
  if (!sql) return NextResponse.json({ stored: false, reason: "db_not_configured" });
  await ensureSchema();
  await sql`CREATE TABLE IF NOT EXISTS habitat_cocreate (
    id BIGSERIAL PRIMARY KEY,
    invite_id TEXT NOT NULL,
    owner_token_hash TEXT NOT NULL,
    cipher TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
  )`;
  const inviteId = String(body?.inviteId ?? "").slice(0, 64);
  if (!inviteId) return NextResponse.json({ error: "bad_request" }, { status: 400 });

  if (body.action === "submit") {
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0] ?? "unknown";
    if (rateLimited(ip)) return NextResponse.json({ error: "rate_limited" }, { status: 429 });
    const cipher = String(body.cipher ?? "");
    if (!cipher || cipher.length > 400_000) return NextResponse.json({ error: "bad_request" }, { status: 400 });
    const count = await sql`SELECT count(*)::int AS n FROM habitat_cocreate WHERE invite_id=${inviteId}`;
    if ((count as any[])[0].n >= 50) return NextResponse.json({ error: "full" }, { status: 409 });
    await sql`INSERT INTO habitat_cocreate (invite_id, owner_token_hash, cipher)
      VALUES (${inviteId}, ${String(body.ownerTokenHash ?? "")}, ${cipher})`;
    return NextResponse.json({ stored: true });
  }
  if (body.action === "list" || body.action === "delete" || body.action === "report") {
    const hash = await sha256Hex(`${inviteId}:${String(body.ownerToken ?? "").trim().toUpperCase()}`);
    if (body.action === "list") {
      const rows = await sql`SELECT id, cipher, created_at FROM habitat_cocreate
        WHERE invite_id=${inviteId} AND owner_token_hash=${hash} ORDER BY created_at`;
      return NextResponse.json({ items: rows });
    }
    const rows = await sql`DELETE FROM habitat_cocreate
      WHERE id=${Number(body.id)} AND invite_id=${inviteId} AND owner_token_hash=${hash} RETURNING id`;
    return NextResponse.json({ deleted: (rows as any[]).length > 0 });
  }
  return NextResponse.json({ error: "unknown_action" }, { status: 400 });
}
