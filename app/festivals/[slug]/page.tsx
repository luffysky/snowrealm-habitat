import { notFound } from "next/navigation";
import { getFestival } from "@/lib/festivals";
import { products } from "@/lib/products";
import { ProductCard, SectionTitle } from "@/components/ui";
export default async function Page({params}:{params:Promise<{slug:string}>}){const {slug}=await params;const f=getFestival(slug);if(!f)notFound();
return <div className="page wide"><SectionTitle eyebrow={f.dateLabel} title={`${f.name}賀卡`} sub={f.blurb}/>
<div className="product-grid">{products.filter(p=>p.occasion===f.name).map(p=><ProductCard key={p.slug} product={p}/>)}</div></div>}
