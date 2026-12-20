import Link from "next/link";
import { notFound } from "next/navigation";
import { Gift } from "lucide-react";
import { products, getProduct } from "@/lib/products";
import Experience from "@/components/Experience";
import { defaultDesign } from "@/lib/design";
import { presetPlan } from "@/lib/interactions";
export function generateStaticParams() { return products.map(p => ({ slug: p.slug })); }
export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const product = getProduct((await params).slug);
  if (!product) notFound();
  return <div className="page wide center-page">
    <span className="eyebrow">Experience Preview · {product.kindLabel}</span>
    <h1>{product.name}</h1>
    <p className="lede">{product.tagline}（以下為體驗預覽：先玩買家可編排的互動環節範例，再看卡面。客製後祝福會換成你的話。）</p>
    <Experience product={product} previewMode
        design={{ ...defaultDesign(product.motion?.effect), interactions: presetPlan(product.occasion === "過年限定" ? "new-year" : "christmas") }} />
    <Link className="btn gold big" href={`/studio/${product.slug}`}><Gift size={18} /> 客製這份禮物</Link>
  </div>;
}
