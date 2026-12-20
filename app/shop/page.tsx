import { products } from "@/lib/products";
import { ProductCard, SectionTitle } from "@/components/ui";
export default function Page() {
  return <div className="page wide">
    <SectionTitle eyebrow="SnowRealm Shop" title="禮品商城" sub="聖誕限定首發免費領取，精品款價格確認中可登記意願。每一份禮物都能客製、贈送、收藏。" />
    <div className="product-grid">{products.map(p => <ProductCard key={p.slug} product={p} />)}</div>
  </div>;
}
