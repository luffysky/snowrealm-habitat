// AI 擴圖成 2:1 全景的擴展計畫（純邏輯，可測）
// fal outpaint 每邊上限 2048px；單次擴太多品質差，分步每邊 ≤768
export function outpaintPlan(w, h) {
  if (!w || !h) return [];
  const targetW = h * 2;
  if (w >= targetW * 0.92) return []; // 已接近 2:1 不用擴
  const steps = [];
  let cur = w;
  while (cur < targetW) {
    const need = targetW - cur;
    const per = Math.min(768, Math.ceil(need / 2));
    steps.push({ expand_left: per, expand_right: Math.min(768, need - per) });
    cur += per + Math.min(768, need - per);
    if (steps.length > 6) break;
  }
  return steps;
}
export const FREE_DAILY = 3;
export const PAID_DAILY = 30;
