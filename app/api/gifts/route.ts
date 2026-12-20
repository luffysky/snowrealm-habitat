import { NextRequest, NextResponse } from "next/server";
import { getDb, ensureSchema, sha256Hex } from "@/lib/db";

// 禮物雲端登記：register / claim / revoke / status
// 無 DATABASE_URL 時回 cloud:false（誠實標示），不假裝已登記。
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  if (!body?.action || !body?.giftId) {
    return NextResponse.json({ error: "bad_request" }, { status: 400 });
  }
  const sql = getDb();
  if (!sql) return NextResponse.json({ cloud: false, stored: false });
  await ensureSchema();
  const { action, giftId } = body as { action: string; giftId: string };

  if (action === "register") {
    if (!body.productSlug || !body.claimCodeHash || !body.ownerToken) {
      return NextResponse.json({ error: "bad_request" }, { status: 400 });
    }
    await sql`INSERT INTO habitat_gifts (id, product_slug, claim_code_hash, owner_token_hash)
      VALUES (${giftId}, ${body.productSlug}, ${body.claimCodeHash}, ${await sha256Hex(body.ownerToken)})
      ON CONFLICT (id) DO NOTHING`;
    return NextResponse.json({ cloud: true, stored: true });
  }
  if (action === "claim") {
    if (!body.claimCodeHash) return NextResponse.json({ error: "bad_request" }, { status: 400 });
    const rows = await sql`SELECT status, claim_code_hash FROM habitat_gifts WHERE id = ${giftId}`;
    if (!rows.length) return NextResponse.json({ cloud: true, found: false });
    if (rows[0].status === "revoked") return NextResponse.json({ cloud: true, revoked: true });
    if (rows[0].claim_code_hash !== body.claimCodeHash) {
      return NextResponse.json({ cloud: true, valid: false });
    }
    await sql`UPDATE habitat_gifts SET status = 'claimed', claimed_at = now() WHERE id = ${giftId}`;
    return NextResponse.json({ cloud: true, valid: true });
  }
  if (action === "revoke") {
    if (!body.ownerToken) return NextResponse.json({ error: "bad_request" }, { status: 400 });
    const rows = await sql`UPDATE habitat_gifts SET status = 'revoked'
      WHERE id = ${giftId} AND owner_token_hash = ${await sha256Hex(body.ownerToken)} RETURNING id`;
    return NextResponse.json({ cloud: true, revoked: rows.length > 0 });
  }
  if (action === "status") {
    const rows = await sql`SELECT status FROM habitat_gifts WHERE id = ${giftId}`;
    return NextResponse.json({ cloud: true, found: rows.length > 0, status: rows[0]?.status ?? null });
  }
  return NextResponse.json({ error: "unknown_action" }, { status: 400 });
}
