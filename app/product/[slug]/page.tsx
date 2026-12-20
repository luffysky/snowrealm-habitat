import Link from "next/link";
import { notFound } from "next/navigation";
import { Check, Gift, Play } from "lucide-react";
import { products, getProduct } from "@/lib/products";
import { productPriceText, pricingNote } from "@/lib/pricing";
export function generateStaticParams() { return products.map(p => ({ slug: p.slug })); }
export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const product = getProduct((await params).slug);
  if (!product) notFound();
  return <div className="page wide product-detail">
    <div className="product-detail-img">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={product.image} alt={product.name} />
      <span className="badge">{product.occasion}</span>
    </div>
    <div>
      <span className="eyebrow">{product.series} · {product.kindLabel}</span>
      <h1>{product.name}</h1>
      <p className="lede">{product.tagline}</p>
      <p>{product.description}</p>
      <ul className="feature-list">
        {product.features.map(f => <li key={f}><Check size={17} /> {f}</li>)}
      </ul>
      <p className="price free big-price">{productPriceText(product.kind)}</p>
      <p className="privacy-note">{pricingNote} 加互動環節的互動卡正式定價 NT$99。</p>
      <div className="product-actions">
        <Link className="btn gold big" href={`/studio/${product.slug}`}>
          <Gift size={18} /> 客製並免費領取
        </Link>
        <Link className="btn ghost big" href={`/experience/${product.slug}`}><Play size={18} /> 體驗預覽</Link>
      </div>
      <p className="privacy-note">
        真互動說明：{product.kind === "world"
          ? "這款內建可點場景（點燈、開禮物盒、讀信）。"
          : product.kind === "dynamic"
            ? "這款本身是動畫卡（信封緞帶、粒子、音樂），不是互動遊戲。"
            : "這款本身是靜態插畫卡。"}
        所有商品都可在工作室加「互動環節」：裝飾聖誕樹、堆雪人、刮刮卡、問答解鎖、接禮物小遊戲等 14 種真互動，
        由買家編排順序與揭曉文字，收件人完成才看到最終祝福。
      </p>
      <p className="privacy-note">贈送方式：建立專屬禮物連結＋領取碼，兩者分開傳給收件人。沒有領取碼，任何人打不開。</p>
    </div>
  </div>;
}
