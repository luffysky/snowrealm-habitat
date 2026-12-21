"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Globe, Home, Gift, Menu, Sparkles, TreePine, User, X } from "lucide-react";
import { usePathname } from "next/navigation";
import { useLang, langLabels, Lang } from "@/lib/i18n";
import type { Product } from "@/lib/products";
import { getPlayerState, subscribePlayer, toggleTrack, pausePlayer } from "@/lib/player-store";
import { productPriceText, currencies, currencyForLang } from "@/lib/pricing";
import { localized } from "@/lib/localize";
import { useSession } from "@/lib/auth-client";

export function Nav() {
  const { t, lang, setLang } = useLang();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const { data: session } = useSession();
  const user = session?.user;
  const initial = (user?.name || user?.email || "").trim().charAt(0).toUpperCase();
  useEffect(() => { setOpen(false); }, [pathname]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open ]);
  const links = [
    { href: "/shop", label: t("shop") },
    { href: "/cards", label: t("cards") },
    { href: "/collections/christmas", label: t("christmas") },
    { href: "/collections/new-year", label: t("newYear") },
    { href: "/festivals", label: "節日全系列" },
    { href: "/collection-book", label: "收集冊" },
    { href: "/couple", label: "情侶空間" },
    { href: "/events", label: "聖誕活動" },
    { href: "/blind-box", label: "抽盲盒" },
    { href: "/pass", label: "月卡" },
    { href: "/music", label: "音樂庫" },
    { href: "/habitat", label: t("habitat") },
    { href: "/collection", label: t("collection") },
    { href: "/business", label: t("business") },
  ];
  const isActive = (href: string) => pathname === href || pathname.startsWith(href + "/");
  const langSelect = (
    <label className="lang-select">
      <Globe size={16} />
      <select value={lang} onChange={(e) => setLang(e.target.value as Lang)} aria-label="Language">
        {(Object.keys(langLabels) as Lang[]).map((l) => (
          <option key={l} value={l}>{langLabels[l]}</option>
        ))}
      </select>
    </label>
  );
  return (
    <header className="nav">
      <Link href="/" className="brand">
        <span className="brand-mark"><TreePine size={20} /></span>
        <span>SnowRealm<small>造界所 · HABITAT</small></span>
      </Link>
      <nav className="nav-links">
        {links.map((l) => (
          <Link key={l.href} href={l.href} className={isActive(l.href) ? "active" : ""} aria-current={isActive(l.href) ? "page" : undefined}>{l.label}</Link>
        ))}
        <Link href={user ? "/account" : "/login"} aria-label={user ? `會員中心 ${user.email}` : t("login")} title={user?.email ?? ""} className={isActive("/account") || isActive("/login") ? "active" : ""}>{user ? <span className="nav-avatar">{initial}</span> : <User size={18} />}</Link>
        {langSelect}
      </nav>
      <div className="nav-mobile-actions">
        <Link href={user ? "/account" : "/login"} aria-label={user ? `會員中心 ${user.email}` : t("login")} className="nav-icon-btn">{user ? <span className="nav-avatar">{initial}</span> : <User size={20} />}</Link>
        <button type="button" className="nav-icon-btn" aria-label={open ? "關閉選單" : "開啟選單"} aria-expanded={open} onClick={() => setOpen(!open)}>
          {open ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>
      <div className={`mobile-menu${open ? " open" : ""}`} aria-hidden={!open}>
        <nav className="mobile-menu-inner">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className={isActive(l.href) ? "active" : ""} aria-current={isActive(l.href) ? "page" : undefined} onClick={() => setOpen(false)}>{l.label}</Link>
          ))}
          <Link href={user ? "/account" : "/login"} className={isActive("/login") || isActive("/account") ? "active" : ""} onClick={() => setOpen(false)}>{user ? `會員中心（${user.email}）` : t("login")}</Link>
          <div className="mobile-menu-lang">{langSelect}</div>
        </nav>
      </div>
    </header>
  );
}

export function Footer() {
  return (
    <footer className="footer">
      <div className="footer-grid">
        <div>
          <strong>SnowRealm 造界所</strong>
          <p>萬物寄居所 — 讓每一份心意，都有可以永久珍藏的位置。</p>
        </div>
        <div>
          <strong>商品</strong>
          <Link href="/shop">禮品商城</Link>
          <Link href="/cards">SnowRealm Cards</Link>
          <Link href="/collections/christmas">聖誕限定系列</Link>
          <Link href="/collections/new-year">過年限定系列・羊年</Link>
          <Link href="/business">企業版・整批賀卡</Link>
          <Link href="/ar/red-packet">AR 紅包原型</Link>
          <Link href="/festivals">節日全系列</Link>
          <Link href="/collection-book">收集冊圖鑑</Link>
          <Link href="/couple">情侶共同空間</Link>
        </div>
        <div>
          <strong>我的世界</strong>
          <Link href="/habitat">我的寄居所</Link>
          <Link href="/collection">我的收藏</Link>
          <Link href="/account">會員中心</Link>
        </div>
        <div>
          <strong>即將到來</strong>
          <span>SnowRealm Stickers</span>
          <span>SnowRealm Gifts</span>
          <span>實體 × 數位禮物</span>
        </div>
        <div>
          <strong>政策與權利</strong>
          <Link href="/privacy">隱私政策</Link>
          <Link href="/terms">服務條款</Link>
          <Link href="/cookies">Cookie 說明</Link>
          <Link href="/copyright">版權與檢舉</Link>
          <Link href="/support">客服</Link>
        </div>
      </div>
      <p className="footer-note">© 2026 SnowRealm 造界所 · 聖誕首發免費體驗中，正式收費待金流開通，目前不會收取任何費用。
        <br /><small>版本 {process.env.NEXT_PUBLIC_BUILD_ID ?? "dev"}</small></p>
    </footer>
  );
}

export function ProductCard({ product }: { product: Product }) {
  const { t, lang } = useLang(); const L=localized(product,lang); const cur=currencies[currencyForLang(lang)];
  return (
    <article className="product-card">
      <Link href={`/product/${product.slug}`} className="product-img">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={product.image} alt={L.name} loading="lazy" />
        <span className="badge">{L.occasion}</span>
      </Link>
      <div className="product-body">
        <span className="eyebrow">{product.series} · {L.kindLabel}</span>
        <h3>{L.name}</h3>
        <p>{L.tagline}</p>
        <div className="product-actions">
          <span className="price free">{product.kind==="static"?(lang==="en"?"Free":lang==="zh-CN"?"免费":"免費"):`${lang==="en"?"Launch free · ":"首發免費 · "}${cur.symbol}${cur[product.kind]}`}</span>
          <Link className="btn small" href={`/product/${product.slug}`}>查看商品</Link>
        </div>
      </div>
    </article>
  );
}

/** Canvas 飄雪粒子 */
export function SnowCanvas({ density = 90 }: { density?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    let raf = 0;
    let w = 0, h = 0;
    const resize = () => {
      const r = canvas.parentElement?.getBoundingClientRect();
      w = canvas.width = Math.max(300, r?.width ?? 800);
      h = canvas.height = Math.max(300, r?.height ?? 600);
    };
    resize();
    window.addEventListener("resize", resize);
    const flakes = Array.from({ length: density }, () => ({
      x: Math.random(), y: Math.random(), r: 1 + Math.random() * 2.6,
      s: 0.0006 + Math.random() * 0.0016, drift: Math.random() * Math.PI * 2,
    }));
    const tick = () => {
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = "rgba(255,252,245,0.9)";
      for (const f of flakes) {
        f.y += f.s; f.drift += 0.008;
        if (f.y > 1.02) { f.y = -0.02; f.x = Math.random(); }
        ctx.beginPath();
        ctx.arc((f.x + Math.sin(f.drift) * 0.008) * w, f.y * h, f.r, 0, Math.PI * 2);
        ctx.fill();
      }
      raf = requestAnimationFrame(tick);
    };
    tick();
    return () => { cancelAnimationFrame(raf); window.removeEventListener("resize", resize); };
  }, [density]);
  return <canvas ref={ref} className="snow-canvas" aria-hidden="true" />;
}

/** 音樂播放：全站單一來源（底部播放器同步，不疊音） */
export function useMusicBox(trackId?: string) {
  const [, force] = useState(0);
  useEffect(() => subscribePlayer(() => force((n) => n + 1)), []);
  const st = getPlayerState();
  const playing = Boolean(trackId && trackId !== "none" && st.id === trackId && st.playing);
  const toggle = () => { if (trackId && trackId !== "none") toggleTrack(trackId); };
  const stop = () => { if (playing) pausePlayer(); };
  return { playing, toggle, stop };
}

export function SectionTitle({ eyebrow, title, sub }: { eyebrow: string; title: string; sub?: string }) {
  return (
    <div className="section-title">
      <span className="eyebrow">{eyebrow}</span>
      <h2>{title}</h2>
      {sub && <p>{sub}</p>}
    </div>
  );
}

export { Home, Gift, Sparkles };
