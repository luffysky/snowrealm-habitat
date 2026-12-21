// 定價參數（可設定，調整價格只改這裡）
// 聖誕首發免費體驗；正式收費待金流開通，目前不假結帳、不宣稱已可付款。
export const pricing = {
  launchFree: true, // 首發免費體驗開關
  paymentEnabled: false, // 金流尚未開通
  currency: "NT$",
  tiers: {
    static: { label: "靜態賀卡・基礎客製", price: 0 },
    dynamic: { label: "動態賀卡", price: 49 },
    interactive: { label: "互動賀卡（加互動環節）", price: 99 },
    world: { label: "沉浸式世界", price: 199 },
    business: { label: "企業客製", price: 4800, from: true },
  },
} as const;

export type PricingTier = keyof typeof pricing.tiers;

export function tierPriceText(tier: PricingTier): string {
  const t = pricing.tiers[tier];
  if (t.price === 0) return "免費";
  return `${pricing.currency}${t.price.toLocaleString()}${"from" in t && t.from ? " 起" : ""}`;
}

/** 商品卡價格顯示：首發免費 + 正式定價並列，誠實標示金流未開通 */
export function productPriceText(kind: "static" | "dynamic" | "world"): string {
  if (kind === "static") return "免費 · 基礎客製";
  const formal = tierPriceText(kind);
  return pricing.launchFree ? `首發免費體驗 · 正式 ${formal}` : formal;
}

export const pricingNote =
  "聖誕首發免費體驗中；正式定價如上，收費功能待金流開通後啟用，目前不會收取任何費用。";
export const currencies={TWD:{symbol:"NT$",dynamic:49,interactive:99,world:199,pass:299,blind:49,blind10:399},USD:{symbol:"US$",dynamic:1.99,interactive:3.99,world:6.99,pass:9.99,blind:1.99,blind10:12.99},CNY:{symbol:"¥",dynamic:9.9,interactive:19.9,world:39.9,pass:59.9,blind:9.9,blind10:79.9}} as const;
export type Currency=keyof typeof currencies;
export const currencyForLang=(lang:string):Currency=>lang==="en"?"USD":lang==="zh-CN"?"CNY":"TWD";
