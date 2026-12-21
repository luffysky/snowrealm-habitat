"use client";
// 收件人裝置綁定 token：本機隨機產生保存，伺服器只存 hash。不強制註冊；
// 清掉瀏覽器資料會遺失，需寄件人重置綁定（或登入當初領取的帳號）。
const KEY = "habitat-bind-token";
export function getBindToken(): string {
  try {
    let t = localStorage.getItem(KEY);
    if (!t) {
      t = [...crypto.getRandomValues(new Uint8Array(24))]
        .map((b) => b.toString(16).padStart(2, "0")).join("");
      localStorage.setItem(KEY, t);
    }
    return t;
  } catch {
    return "";
  }
}
/** 寄件人是否已付費（兌換權益或月卡通行證有效）→ 付費判定用 */
export function hasPaidEntitlement(): boolean {
  try {
    const pass = localStorage.getItem("habitat-pass-until");
    if (pass && new Date(pass).getTime() > Date.now()) return true;
    const list = JSON.parse(localStorage.getItem("habitat-entitlements") || "[]");
    return Array.isArray(list) && list.length > 0;
  } catch { return false; }
}
