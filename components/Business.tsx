"use client";
import { useState } from "react";
import Link from "next/link";
import { Building2, Users, BarChart3, PartyPopper, Palette, Send } from "lucide-react";
import { tierPriceText, pricingNote } from "@/lib/pricing";
import PricingTable from "./Pricing";

const features = [
  { icon: Palette, title: "品牌專屬場景", desc: "公司 logo、品牌色、專屬插畫場景與祝福文案，整批賀卡同一套品牌識別。" },
  { icon: Users, title: "名單匯入・每人專屬連結", desc: "匯入員工／客戶名單，每人一份專屬禮物連結＋領取碼，不用一張一張做。" },
  { icon: BarChart3, title: "寄送與開啟報表", desc: "誰已開啟、誰還沒看，一目了然；只記錄開啟事件，不追蹤裝置指紋。" },
  { icon: PartyPopper, title: "尾牙抽獎互動", desc: "刮刮卡、開禮物盒、三扇門選一扇等互動環節，尾牙／春酒現場一起玩。" },
];

export default function Business() {
  const [form, setForm] = useState({ company: "", contactName: "", contact: "", quantity: "50–200 份", needs: "" });
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">("idle");
  const submit = async () => {
    setState("sending");
    try {
      const res = await fetch("/api/business-inquiry", {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json().catch(() => ({}));
      setState(res.ok && data.stored ? "done" : "error");
    } catch { setState("error"); }
  };
  return (
    <div className="page wide">
      <span className="eyebrow">SnowRealm Business</span>
      <h1>企業版・整批賀卡</h1>
      <p className="lede">聖誕、過年、尾牙、週年——給全公司與客戶的祝福，不只是一張卡，而是一個可以收藏的世界。</p>
      <p className="price free big-price">企業客製 {tierPriceText("business")}</p>
      <p className="privacy-note">{pricingNote}</p>
      <div className="feature-grid">
        {features.map(({ icon: Icon, title, desc }) => (
          <article key={title} className="feature-card">
            <Icon size={26} />
            <h3>{title}</h3>
            <p>{desc}</p>
          </article>
        ))}
      </div>
      <h2>範例展示</h2>
      <div className="product-grid">
        {[
          { slug: "christmas-cabin-world", name: "聖誕小屋世界", img: "/assets/cabin-world.webp" },
          { slug: "aurora-cabin", name: "極光下的小屋", img: "/assets/card-aurora-cabin.webp" },
          { slug: "red-envelope-world", name: "紅包裡的世界", img: "/assets/card-red-envelope-world.webp" },
        ].map((p) => (
          <article key={p.slug} className="product-card">
            <Link href={`/experience/${p.slug}`} className="product-img">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.img} alt={p.name} loading="lazy" />
            </Link>
            <div className="product-body"><h3>{p.name}</h3>
              <Link className="btn small" href={`/experience/${p.slug}`}>體驗範例</Link>
            </div>
          </article>
        ))}
      </div>
      <h2>定價</h2>
      <PricingTable />
      <h2><Building2 size={22} /> 詢價</h2>
      <p>填寫後我們會人工回覆確認需求與報價，不會自動寄出報價單，也不會自動扣款。</p>
      {state === "done" ? (
        <p className="notice ok">已收到詢價，我們會人工回覆。急件也可直接寄信 service@snowrealm.pet。</p>
      ) : (
        <form className="business-form" onSubmit={(e) => { e.preventDefault(); submit(); }}>
          <label>公司名稱<input required value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} placeholder="公司／品牌名稱" /></label>
          <label>聯絡人<input required value={form.contactName} onChange={(e) => setForm({ ...form, contactName: e.target.value })} placeholder="聯絡人姓名" /></label>
          <label>Email 或電話<input required value={form.contact} onChange={(e) => setForm({ ...form, contact: e.target.value })} placeholder="回覆用的 Email 或電話" /></label>
          <label>預估數量
            <select value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })}>
              {["50 份以內", "50–200 份", "200–1000 份", "1000 份以上"].map((q) => <option key={q}>{q}</option>)}
            </select>
          </label>
          <label>需求說明<textarea rows={4} value={form.needs} onChange={(e) => setForm({ ...form, needs: e.target.value })} placeholder="節慶、場景想法、是否要抽獎互動、希望完成時間…" /></label>
          <button type="submit" className="btn gold big" disabled={state === "sending"}>
            <Send size={17} /> {state === "sending" ? "送出中…" : "送出詢價"}
          </button>
          {state === "error" && <p className="notice err">送出失敗，資料庫可能尚未啟用。請直接寄信 service@snowrealm.pet，我們人工處理。</p>}
        </form>
      )}
    </div>
  );
}
