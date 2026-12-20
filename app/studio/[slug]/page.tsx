import { notFound } from "next/navigation";
import { products, getProduct } from "@/lib/products";
import Studio from "@/components/Studio";
export function generateStaticParams() { return products.map(p => ({ slug: p.slug })); }
export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const product = getProduct((await params).slug);
  if (!product) notFound();
  return <div className="page wide">
    <span className="eyebrow">Studio · {product.series}</span>
    <h1>{product.name}</h1>
    <Studio product={product} />
  </div>;
}
