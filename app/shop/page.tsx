import { products } from "@/lib/products";
import { ProductCard, SectionTitle } from "@/components/ui";
import PricingTable from "@/components/Pricing";
export default function Page() {
  return <div className="page wide">
    <SectionTitle eyebrow="SnowRealm Shop" title="禮品商城" sub="聖誕首發免費體驗；正式定價：動態卡 NT$49、互動卡 NT$99、沉浸世界 NT$199，收費待金流開通。" />
    <PricingTable />
    <div className="product-grid">{products.map(p => <ProductCard key={p.slug} product={p} />)}</div>
  </div>;
}
