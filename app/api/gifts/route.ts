import { NextRequest, NextResponse } from "next/server";
import { getDb, ensureSchema, sha256Hex } from "@/lib/db";
import { normalizeClaimMode } from "@/lib/claim-binding";
import { applyClaim, resetBinding, sessionUserId } from "@/lib/claim-server";

// 禮物雲端登記：register / claim / revoke / reset-binding / status
// 領取綁定：付費專屬一人（exclusive）、免費可轉發（shareable），寄件人預覽不消耗。
// 無 DATABASE_URL 時回 cloud: <redacted>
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
    await sql`INSERT INTO habitat_gifts (id, product_slug, claim_code_hash, owner_token_hash, claim_mode)
      VALUES (${giftId}, ${body.productSlug}, ${body.claimCodeHash},
        ${await sha256Hex(body.ownerToken)}, ${normalizeClaimMode(body.claimMode)})
      ON CONFLICT (id) DO NOTHING`;
    return NextResponse.json({ cloud: true, stored: true });
  }
  if (action === "claim") {
    if (!body.claimCodeHash && !body.ownerToken) {
      return NextResponse.json({ error: "bad_request" }, { status: 400 });
    }
    const r = await applyClaim(sql, giftId, {
      claimCodeHash: body.claimCodeHash ?? "", bindToken: body.bindToken,
      ownerToken: body.ownerToken, userId: await sessionUserId(req),
    });
    if (!r.found) return NextResponse.json({ cloud: true, found: false });
    if (r.revoked) return NextResponse.json({ cloud: true, revoked: true });
    if (!r.valid) return NextResponse.json({ cloud: true, valid: false });
    return NextResponse.json({
      cloud: true, valid: true, decision: r.decision, claimMode: r.claimMode,
      alreadyClaimed: r.decision === "already-claimed",
      ownerPreview: r.decision === "owner-preview",
    });
  }
  if (action === "reset-binding") {
    if (!body.ownerToken) return NextResponse.json({ error: "bad_request" }, { status: 400 });
    return NextResponse.json({ cloud: true, reset: await resetBinding(sql, giftId, body.ownerToken) });
  }
  if (action === "revoke") {
    if (!body.ownerToken) return NextResponse.json({ error: "bad_request" }, { status: 400 });
    const rows = await sql`UPDATE habitat_gifts SET status = 'revoked'
      WHERE id = ${giftId} AND owner_token_hash = ${await sha256Hex(body.ownerToken)} RETURNING id`;
    return NextResponse.json({ cloud: true, revoked: rows.length > 0 });
  }
  if (action === "status") {
    const rows = await sql`SELECT status, claim_mode,
      (bound_token_hash IS NOT NULL OR bound_user_id IS NOT NULL) AS bound
      FROM habitat_gifts WHERE id = ${giftId}`;
    return NextResponse.json({
      cloud: true, found: rows.length > 0, status: rows[0]?.status ?? null,
      claimMode: rows[0]?.claim_mode ?? null, bound: Boolean(rows[0]?.bound),
    });
  }
  return NextResponse.json({ error: "unknown_action" }, { status: 400 });
}
