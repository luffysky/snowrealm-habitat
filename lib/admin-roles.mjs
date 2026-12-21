// 管理後台權限：env 白名單三角色。未設定任何白名單 = 後台停用（誠實顯示）。
// ADMIN_EMAILS=管理員、SUPPORT_EMAILS=客服、READONLY_EMAILS=唯讀，逗號分隔。
export function parseEmails(v) {
  return String(v ?? "").split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);
}
export function roleFor(email, env) {
  if (!email) return null;
  const e = String(email).trim().toLowerCase();
  if (parseEmails(env.ADMIN_EMAILS).includes(e)) return "admin";
  if (parseEmails(env.SUPPORT_EMAILS).includes(e)) return "support";
  if (parseEmails(env.READONLY_EMAILS).includes(e)) return "readonly";
  return null;
}
export function adminConfigured(env) {
  return parseEmails(env.ADMIN_EMAILS).length + parseEmails(env.SUPPORT_EMAILS).length +
    parseEmails(env.READONLY_EMAILS).length > 0;
}
// 動作權限：readonly 只看；support 可處理 CRM/詢價/檢舉/跟進/寄信；
// admin 全權（使用者停用、兌換碼產生、定價、庫存、訂單、活動）。
const SUPPORT_ACTIONS = new Set([
  "inquiry-stage", "followup-add", "followup-done", "crm-tags", "email-send", "report-resolve",
]);
export function canDo(role, action) {
  if (!role) return false;
  if (role === "admin") return true;
  if (role === "support") return SUPPORT_ACTIONS.has(action);
  return false; // readonly
}
export const INQUIRY_STAGES = ["new", "contacting", "quoted", "won", "lost"];
export const STAGE_LABELS = { new: "新詢價", contacting: "聯繫中", quoted: "已報價", won: "成交", lost: "流失" };
