import { products } from "@/lib/products";
import { ProductCard, SectionTitle } from "@/components/ui";
export default function Page() {
  const list = products.filter(p => p.occasion === "聖誕限定");
  return <div className="page wide">
    <SectionTitle eyebrow="Christmas Collection" title="聖誕限定系列" sub="聖誕首發免費領取：挑一份心意，客製祝福，建立專屬禮物連結與領取碼，送給重要的人。" />
    <div className="product-grid">{list.map(p => <ProductCard key={p.slug} product={p} />)}</div>
  </div>;
}
