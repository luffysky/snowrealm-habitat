import Link from "next/link";
import { pricing, tierPriceText, pricingNote, type PricingTier } from "@/lib/pricing";

const rows: { tier: PricingTier; desc: string }[] = [
  { tier: "static", desc: "原創插畫卡面、基礎客製、PNG 下載、專屬禮物連結" },
  { tier: "dynamic", desc: "信封緞帶動畫、粒子特效、音樂、GIF／影片匯出" },
  { tier: "interactive", desc: "買家編排互動環節：裝飾聖誕樹、堆雪人、刮刮卡、小遊戲等 14 種" },
  { tier: "world", desc: "可進入的沉浸場景、收藏進寄居所、持續成長的世界" },
  { tier: "business", desc: "整批賀卡、品牌客製、名單匯入、寄送與開啟報表" },
];

export default function PricingTable() {
  return (
    <div className="pricing-table">
      {rows.map(({ tier, desc }) => (
        <div key={tier} className="pricing-row">
          <div>
            <strong>{pricing.tiers[tier].label}</strong>
            <p>{desc}</p>
          </div>
          <div className="pricing-price">
            {pricing.launchFree && tier !== "static" && tier !== "business"
              ? <><s>{tierPriceText(tier)}</s><span>首發免費體驗</span></>
              : <span>{tierPriceText(tier)}</span>}
          </div>
        </div>
      ))}
      <p className="privacy-note">{pricingNote} 企業方案請至 <Link href="/business">企業版</Link> 詢價。</p>
    </div>
  );
}
