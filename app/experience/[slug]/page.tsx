import Link from "next/link";
import { notFound } from "next/navigation";
import { Gift } from "lucide-react";
import { products, getProduct } from "@/lib/products";
import Experience from "@/components/Experience";
export function generateStaticParams() { return products.map(p => ({ slug: p.slug })); }
export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const product = getProduct((await params).slug);
  if (!product) notFound();
  return <div className="page wide center-page">
    <span className="eyebrow">Experience Preview · {product.kindLabel}</span>
    <h1>{product.name}</h1>
    <p className="lede">{product.tagline}（以下為體驗預覽，客製後祝福會換成你的話。）</p>
    <Experience product={product} />
    <Link className="btn gold big" href={`/studio/${product.slug}`}><Gift size={18} /> 客製這份禮物</Link>
  </div>;
}
