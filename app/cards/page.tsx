import { products } from "@/lib/products";
import { ProductCard, SectionTitle } from "@/components/ui";
export default function Page() {
  const cards = products.filter(p => p.series === "SnowRealm Cards");
  return <div className="page wide">
    <SectionTitle eyebrow="SnowRealm Cards" title="電子賀卡" sub="靜態、動態、沉浸世界三個層次。Cards 是入口，Habitat 是長期平台——送出的每一張卡，都能住進對方的寄居所。" />
    <div className="product-grid">{cards.map(p => <ProductCard key={p.slug} product={p} />)}</div>
  </div>;
}
