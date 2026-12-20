import { products } from "@/lib/products";
import { ProductCard, SectionTitle } from "@/components/ui";
export default function Page() {
  const list = products.filter(p => p.occasion === "過年限定");
  return <div className="page wide">
    <SectionTitle eyebrow="Lunar New Year 2027 · 羊年" title="過年限定系列"
      sub="2027 羊年春節（除夕 2 月 5 日、初一 2 月 6 日）提前開放體驗：紅包世界、舞獅、燈籠夜市與羊年吉祥物，現在就能客製贈送，過年免費領取。" />
    <div className="product-grid">{list.map(p => <ProductCard key={p.slug} product={p} />)}</div>
  </div>;
}
