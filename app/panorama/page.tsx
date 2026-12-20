import Panorama from "@/components/Panorama";
export default function Page() {
  return (
    <div className="page wide">
      <span className="eyebrow">SnowRealm Habitat 360</span>
      <h1>360 全景寄居所</h1>
      <p className="lede">拖曳或轉動手機看四周，點聖誕樹、禮物盒、信件與收藏品熱點。</p>
      <Panorama scene="cabin" />
      <h2>寄居所房間</h2>
      <Panorama scene="room" />
    </div>
  );
}
