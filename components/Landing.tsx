"use client";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { animate, stagger } from "animejs";
import { Gift, Home, Lock, QrCode, Sparkles, TreePine, Mail, Heart, ShieldCheck, ChevronRight } from "lucide-react";
import { products } from "@/lib/products";
import { ProductCard, SectionTitle, SnowCanvas } from "./ui";
import { useLang } from "@/lib/i18n";

export default function Landing() {
  const { t } = useLang();
  const heroRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    animate(".hero-reveal", { opacity: [0, 1], translateY: [28, 0], duration: 950, delay: stagger(140), ease: "outCubic" });
  }, []);
  const christmas = products.filter((p) => p.occasion === "聖誕限定");
  const newYear = products.filter((p) => p.occasion === "過年限定");
  return (
    <div ref={heroRef}>
      <section className="hero">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="hero-bg" src="/assets/hero.webp" alt="雪夜森林裡發著暖光的微縮小屋" />
        <SnowCanvas density={100} />
        <div className="hero-content">
          <span className="eyebrow light hero-reveal">{t("heroTag")} · SnowRealm Habitat</span>
          <h1 className="hero-reveal">{t("heroTitle").split(/(?<=[，,。])\s*/).filter(Boolean).map((line, i) => (
            <span className="hero-line" key={i}>{line}</span>
          ))}</h1>
          <p className="hero-reveal">{t("heroSub")}</p>
          <div className="hero-cta hero-reveal">
            <Link className="btn gold big" href="/collections/christmas"><Gift size={18} /> {t("startGift")}</Link>
            <Link className="btn glass big" href="/collections/christmas"><TreePine size={18} /> {t("explore")}</Link>
            <Link className="btn glass-wine big" href="/collections/new-year"><Sparkles size={18} /> {t("exploreNewYear")}</Link>
          </div>
          <small className="hero-reveal">{t("freeLaunch")} · 不需下載 App · 專屬連結＋領取碼私人開啟</small>
        </div>
        <div className="hero-products hero-reveal">
          {christmas.slice(0, 2).map((p) => (
            <Link key={p.slug} href={`/product/${p.slug}`} className="hero-product">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.image} alt={p.name} />
              <span>{p.name}<small>{p.kindLabel} · 聖誕首發免費</small></span>
            </Link>
          ))}
          <Link href="/collections/christmas" className="hero-product hero-product-all">
            <span className="hero-product-count">{christmas.length} 款</span>
            <span>聖誕限定全系列<small>靜態・動態・沉浸世界，全部免費首發</small></span>
          </Link>
          <Link href="/collections/new-year" className="hero-product hero-product-all hero-product-newyear">
            <span className="hero-product-count">{newYear.length} 款</span>
            <span>過年限定・羊年<small>紅包世界・舞獅・燈籠夜市，提前體驗</small></span>
          </Link>
        </div>
      </section>

      <section className="section tint">
        <SectionTitle eyebrow="Christmas Collection" title="聖誕限定系列"
          sub={`共 ${christmas.length} 款聖誕限定：精緻靜態賀卡、Anime.js 動態賀卡、沉浸式聖誕小屋世界。聖誕首發免費領取。`} />
        <div className="product-grid">
          {christmas.map((p) => <ProductCard key={p.slug} product={p} />)}
        </div>
      </section>

      <section className="section">
        <SectionTitle eyebrow="Lunar New Year 2027 · 羊年" title="過年限定・提前體驗"
          sub="2027 羊年春節（除夕 2 月 5 日、初一 2 月 6 日）系列已開放先行體驗：紅包世界、舞獅、燈籠夜市、羊年吉祥物，現在就能客製贈送。" />
        <div className="product-grid">
          {newYear.map((p) => <ProductCard key={p.slug} product={p} />)}
        </div>
        <p style={{ textAlign: "center", marginTop: 18 }}>
          <Link className="btn gold" href="/collections/new-year">看過年限定全系列</Link>
        </p>
      </section>

      <section className="section concept">
        <SectionTitle eyebrow="The Concept" title="萬物皆可擁有自己的數位寄居所"
          sub="一張賀卡、一張貼紙、一個紅包、一份禮物——現實中的每件物品，都可以對應一個專屬的私人數位世界。透過專屬連結與領取碼進入，有所有權、有權限、能持續成長。" />
        <div className="feature-grid">
          {[
            { icon: Gift, title: "禮物是一個世界", text: "不是看完就丟的圖片，而是可以走進去互動、收藏、再次造訪的場景。" },
            { icon: Lock, title: "真正的私人權限", text: "祝福以領取碼加密，沒有領取碼打不開；不是拿到網址就能看的公開頁。" },
            { icon: Home, title: "收藏進寄居所", text: "收到的禮物住進你的私人空間，聖誕小屋、生日花園、秘密房間，慢慢長成你的世界。" },
            { icon: QrCode, title: "實體 × 數位", text: "未來的實體賀卡、貼紙與紅包，都能透過 QR Code 連到專屬數位世界。" },
          ].map((f) => (
            <article className="feature-card" key={f.title}>
              <f.icon size={26} /><h3>{f.title}</h3><p>{f.text}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="section split">
        <div>
          <span className="eyebrow">SnowRealm Cards</span>
          <h2>從一張卡，開始一個世界</h2>
          <p>Cards 是商品入口：靜態賀卡下載傳送、動態賀卡拆緞帶開信封、沉浸世界走進小屋點燈拆禮物。每一份都能客製收件人、祝福與專屬照片，再以私人連結贈送。</p>
          <div className="tier-list">
            <Link href="/experience/nuomi-cat-christmas"><Sparkles size={17} /> 第一層 · 精緻靜態賀卡 <ChevronRight size={16} /></Link>
            <Link href="/experience/snow-night-letter"><Mail size={17} /> 第二層 · 動態賀卡（動畫） <ChevronRight size={16} /></Link>
            <Link href="/experience/christmas-cabin-world"><TreePine size={17} /> 第三層 · 沉浸式聖誕世界 <ChevronRight size={16} /></Link>
          </div>
          <Link className="btn" href="/cards">看所有電子賀卡</Link>
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="split-img" src="/assets/card-snow-night.webp" alt="雪夜情書動態賀卡" />
      </section>

      <section className="section split reverse tint">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="split-img wide" src="/assets/habitat-room.webp" alt="私人寄居所房間" />
        <div>
          <span className="eyebrow">Private Habitat</span>
          <h2>你的私人寄居所</h2>
          <p>個人房間、禮物收藏室、照片與回憶牆。收到的每一份心意都陳列在這裡，節日過後也能回來看看。情侶共同空間、家庭空間與空間擴建將陸續開放。</p>
          <Link className="btn gold" href="/habitat"><Home size={17} /> 進入我的寄居所</Link>
        </div>
      </section>

      <section className="section">
        <SectionTitle eyebrow="How It Works" title="送禮流程" />
        <ol className="steps">
          {["瀏覽商品，挑一份心意", "客製收件人、祝福與照片", "即時預覽，免費領取建立禮物", "把專屬連結與領取碼分開傳給對方", "對方開啟信封，進入互動世界", "收藏進寄居所，隨時再回來"].map((s, i) => (
            <li key={s}><strong>{String(i + 1).padStart(2, "0")}</strong><span>{s}</span></li>
          ))}
        </ol>
      </section>

      <section className="section tint split">
        <div>
          <span className="eyebrow">Privacy & Access</span>
          <h2>私人，就是真的私人</h2>
          <p><ShieldCheck size={17} /> 祝福內容以領取碼做 AES-GCM 加密，只存在連結的加密片段中，不上傳伺服器。領取碼不進網址，請與連結分開傳送。</p>
          <p>雲端登記啟用後，禮物的領取與撤銷由伺服器驗證，寄件人可以撤銷尚未開啟的禮物；啟用狀態會在建立禮物時誠實顯示。</p>
        </div>
        <div className="faq">
          {[
            ["需要下載 App 嗎？", "不用。專屬連結用瀏覽器就能開啟，手機、平板、電腦都可以。"],
            ["聖誕首發真的免費嗎？", "聖誕首發免費體驗。正式定價：靜態免費、動態卡 NT$49、互動卡 NT$99、沉浸世界 NT$199、企業客製 NT$4,800 起；收費待金流開通，目前不會收費或自動扣款。"],
            ["領取碼弄丟怎麼辦？", "領取碼是解密鑰匙，我們無法代為還原。請寄件人重新建立一份禮物。"],
            ["禮物會過期嗎？", "不會。收藏進寄居所後，節日過後也能再次造訪。"],
            ["實體商品什麼時候有？", "實體賀卡、QR 貼紙與 AR 紅包在規劃中，會與數位世界共用同一套所有權系統。"],
          ].map(([q, a]) => (
            <details key={q}><summary>{q}</summary><p>{a}</p></details>
          ))}
        </div>
      </section>

      <section className="final-cta">
        <Heart size={28} />
        <h2>送給重要的人，不只是一張賀卡，而是一個世界。</h2>
        <Link className="btn gold big" href="/collections/christmas"><Gift size={18} /> {t("startGift")}</Link>
      </section>
    </div>
  );
}
