import { sha256Hex } from "@/lib/db";
import { decideClaim, normalizeClaimMode, type ClaimDecision } from "@/lib/claim-binding";
import { auth, authConfigured } from "@/lib/auth";

// 領取綁定伺服器端：只存 bind token 的 hash 與（可選）帳號 id，不存明文、不強制註冊。
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Sql = any;

export async function sessionUserId(req: Request): Promise<string | null> {
  if (!authConfigured) return null;
  try {
    const s = await auth.api.getSession({ headers: req.headers });
    return s?.user?.id ?? null;
  } catch { return null; }
}

export interface ClaimResult {
  found: boolean; revoked?: boolean; valid?: boolean;
  decision?: ClaimDecision; claimMode?: string; cloudKey?: string | null;
}

/** 驗領取碼 + 綁定判定；bind 時寫入綁定，owner-preview 不消耗，already-claimed 不洩漏內容。 */
export async function applyClaim(
  sql: Sql, giftId: string,
  opts: { claimCodeHash: string; bindToken?: string; ownerToken?: string; userId?: string | null },
): Promise<ClaimResult> {
  const rows = await sql`SELECT status, claim_code_hash, cloud_key, owner_token_hash,
      claim_mode, bound_token_hash, bound_user_id
    FROM habitat_gifts WHERE id = ${giftId}`;
  if (!rows.length) return { found: false };
  const row = rows[0];
  if (row.status === "revoked") return { found: true, revoked: true };
  const isOwner = Boolean(opts.ownerToken) &&
    (await sha256Hex(opts.ownerToken as string)) === row.owner_token_hash;
  if (!isOwner && row.claim_code_hash !== opts.claimCodeHash) {
    return { found: true, valid: false };
  }
  const presentedTokenHash = opts.bindToken ? await sha256Hex(opts.bindToken) : null;
  const decision = decideClaim({
    mode: row.claim_mode, boundTokenHash: row.bound_token_hash, boundUserId: row.bound_user_id,
    presentedTokenHash, userId: opts.userId ?? null, isOwner,
  });
  if (decision === "already-claimed") {
    return { found: true, valid: true, decision, claimMode: normalizeClaimMode(row.claim_mode) };
  }
  if (decision === "bind") {
    // 原子綁定：只有尚未綁定者能寫入，競態下第二人會 already-claimed
    const updated = await sql`UPDATE habitat_gifts
      SET bound_token_hash = ${presentedTokenHash}, bound_user_id = ${opts.userId ?? null},
          bound_at = now(), status = 'claimed', claimed_at = COALESCE(claimed_at, now())
      WHERE id = ${giftId} AND bound_token_hash IS NULL AND bound_user_id IS NULL
      RETURNING id`;
    if (!updated.length) {
      // 有人搶先綁定：重查是否就是自己（同 token 重試）
      const again = await sql`SELECT bound_token_hash, bound_user_id FROM habitat_gifts WHERE id = ${giftId}`;
      const d2 = decideClaim({
        mode: row.claim_mode, boundTokenHash: again[0]?.bound_token_hash,
        boundUserId: again[0]?.bound_user_id, presentedTokenHash, userId: opts.userId ?? null,
      });
      return { found: true, valid: true, decision: d2, claimMode: "exclusive", cloudKey: row.cloud_key };
    }
  } else if (decision === "shareable" || decision === "bound-ok") {
    await sql`UPDATE habitat_gifts SET status = 'claimed',
      claimed_at = COALESCE(claimed_at, now()),
      bound_user_id = COALESCE(bound_user_id, ${opts.userId ?? null})
      WHERE id = ${giftId}`;
  }
  // owner-preview：不改狀態、不綁定
  return {
    found: true, valid: true, decision,
    claimMode: normalizeClaimMode(row.claim_mode), cloudKey: row.cloud_key,
  };
}

/** 寄件人重置綁定（換手機/清資料）：驗 ownerToken，清空綁定回到可重新領取。 */
export async function resetBinding(sql: Sql, giftId: string, ownerToken: string): Promise<boolean> {
  const rows = await sql`UPDATE habitat_gifts
    SET bound_token_hash = NULL, bound_user_id = NULL, bound_at = NULL,
        status = CASE WHEN status = 'claimed' THEN 'active' ELSE status END, claimed_at = NULL
    WHERE id = ${giftId} AND owner_token_hash = ${await sha256Hex(ownerToken)}
      AND status <> 'revoked'
    RETURNING id`;
  return rows.length > 0;
}
