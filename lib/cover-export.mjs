// 長文匯出改封面預覽：PNG/GIF/影片只放前 3 行，完整祝福走專屬連結/QR，
// 收件人在互動卡裡自己上下划（文字區 3 行捲動），不再把全文擠進一張圖。
export const COVER_MAX_LINES = 3;

/** 祝福排版超過 3 行（或字數明顯過長）就走封面模式，不縮字硬塞。 */
export function shouldCoverExport(message, messageRowCount) {
  if (typeof messageRowCount === "number") return messageRowCount > COVER_MAX_LINES;
  return (message ?? "").trim().length > 90;
}

export function coverHint(hasQr) {
  return hasQr
    ? "掃 QR 開專屬連結，自己上下划看完整祝福"
    : "完整祝福在專屬連結裡，點開自己上下划";
}
