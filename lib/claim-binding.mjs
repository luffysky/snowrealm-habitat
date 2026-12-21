// 領取綁定純邏輯（2026-12-21 拍板：付費專屬一人、免費可轉發，寄件人可改）
// 模式：exclusive = 專屬一人（第一次解鎖綁裝置 token 或帳號）；shareable = 可轉發。
export const CLAIM_MODES = ["exclusive", "shareable"];
export function normalizeClaimMode(mode) {
  return mode === "exclusive" ? "exclusive" : "shareable";
}
/**
 * 預設模式判定（誠實處理金流未接）：
 * - 靜態基礎卡永遠免費 → shareable
 * - 付費層級（動態49/互動99/沉浸199）且金流已開通 → exclusive
 * - 寄件人已兌換付費權益/月卡通行證（真的付過）→ exclusive
 * - 首發免費體驗期間、未付費 → shareable（不擋聖誕傳播），寄件人可手動改專屬
 */
export function defaultClaimMode({ kind, hasInteractions = false, paymentEnabled = false, hasPaidEntitlement = false }) {
  const paidTier = kind === "dynamic" || kind === "world" || hasInteractions;
  if (!paidTier) return "shareable";
  if (paymentEnabled || hasPaidEntitlement) return "exclusive";
  return "shareable";
}
/**
 * 領取判定。輸入皆為 hash/身分，不含明文 token。
 * 回傳：owner-preview（寄件人預覽，不綁定不消耗）/ shareable / bind（首次綁定）/
 *       bound-ok（同一裝置或帳號）/ already-claimed（別人已領取，擋下）
 */
export function decideClaim({ mode, boundTokenHash = null, boundUserId = null, presentedTokenHash = null, userId = null, isOwner = false }) {
  if (isOwner) return "owner-preview";
  if (normalizeClaimMode(mode) !== "exclusive") return "shareable";
  const bound = Boolean(boundTokenHash || boundUserId);
  if (!bound) return "bind";
  if (presentedTokenHash && boundTokenHash && presentedTokenHash === boundTokenHash) return "bound-ok";
  if (userId && boundUserId && userId === boundUserId) return "bound-ok";
  return "already-claimed";
}
/** 權益（收藏/空間裝飾/盲盒獎勵）只給真正收件人，寄件人預覽不發。 */
export function benefitsAllowed(decision) {
  return decision === "shareable" || decision === "bind" || decision === "bound-ok";
}
