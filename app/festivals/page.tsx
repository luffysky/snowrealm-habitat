import Link from "next/link";
import { festivals } from "@/lib/festivals";
import { products } from "@/lib/products";
import { ProductCard, SectionTitle } from "@/components/ui";
import { CustomFestivals, RecurringSchedules } from "@/components/FestivalTools";
export default function Page(){return <div className="page wide">
<SectionTitle eyebrow="SnowRealm Festivals" title="節日全系列" sub="生日、情人節、父母節、紀念日、中秋、萬聖節……每個節日都有原創插畫卡，也能自創只屬於你們的節日。"/>
<div className="festival-grid">{festivals.map(f=>{const first=products.find(p=>p.slug===f.cards[0].slug);return <Link key={f.slug} href={`/festivals/${f.slug}`} className="festival-card">{first&&<img src={first.image} alt={f.name}/>}<div><strong>{f.name}</strong><span>{f.dateLabel}</span><p>{f.blurb}</p></div></Link>})}</div>
<CustomFestivals/><RecurringSchedules/>
<SectionTitle eyebrow="New" title="節日新卡" sub="32 款原創插畫，靜態與動態各半，全部可加互動環節。"/>
<div className="product-grid">{products.filter(p=>festivals.some(f=>f.name===p.occasion)).slice(0,8).map(p=><ProductCard key={p.slug} product={p}/>)}</div>
</div>}
