import Link from "next/link";
import { notFound } from "next/navigation";
import { Check, Gift, Play } from "lucide-react";
import { products, getProduct } from "@/lib/products";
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
      <p className={product.access === "free" ? "price free big-price" : "price big-price"}>
        {product.access === "free" ? "聖誕首發 · 免費領取" : "精品款 · 首發價格確認中（登記意願不收費）"}
      </p>
      <div className="product-actions">
        <Link className="btn gold big" href={`/studio/${product.slug}`}>
          <Gift size={18} /> {product.access === "free" ? "客製並免費領取" : "登記意願"}
        </Link>
        <Link className="btn ghost big" href={`/experience/${product.slug}`}><Play size={18} /> 體驗預覽</Link>
      </div>
      <p className="privacy-note">贈送方式：建立專屬禮物連結＋領取碼，兩者分開傳給收件人。沒有領取碼，任何人打不開。</p>
    </div>
  </div>;
}
