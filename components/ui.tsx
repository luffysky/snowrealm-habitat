"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Globe, Home, Gift, Sparkles, TreePine, User } from "lucide-react";
import { useLang, langLabels, Lang } from "@/lib/i18n";
import type { Product } from "@/lib/products";

export function Nav() {
  const { t, lang, setLang } = useLang();
  return (
    <header className="nav">
      <Link href="/" className="brand">
        <span className="brand-mark"><TreePine size={20} /></span>
        <span>SnowRealm<small>造界所 · HABITAT</small></span>
      </Link>
      <nav className="nav-links">
        <Link href="/shop">{t("shop")}</Link>
        <Link href="/cards">{t("cards")}</Link>
        <Link href="/collections/christmas">{t("christmas")}</Link>
        <Link href="/habitat">{t("habitat")}</Link>
        <Link href="/collection">{t("collection")}</Link>
        <Link href="/account" aria-label={t("account")}><User size={18} /></Link>
        <label className="lang-select">
          <Globe size={16} />
          <select value={lang} onChange={(e) => setLang(e.target.value as Lang)} aria-label="Language">
            {(Object.keys(langLabels) as Lang[]).map((l) => (
              <option key={l} value={l}>{langLabels[l]}</option>
            ))}
          </select>
        </label>
      </nav>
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
        </div>
      </div>
      <p className="footer-note">© 2026 SnowRealm 造界所 · 聖誕首發免費領取中，精品款價格確認中，不會在未告知下收費。</p>
    </footer>
  );
}

export function ProductCard({ product }: { product: Product }) {
  const { t } = useLang();
  return (
    <article className="product-card">
      <Link href={`/product/${product.slug}`} className="product-img">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={product.image} alt={product.name} loading="lazy" />
        <span className="badge">{product.occasion}</span>
      </Link>
      <div className="product-body">
        <span className="eyebrow">{product.series} · {product.kindLabel}</span>
        <h3>{product.name}</h3>
        <p>{product.tagline}</p>
        <div className="product-actions">
          <span className={product.access === "free" ? "price free" : "price"}>
            {product.access === "free" ? t("freeLaunch") : "價格確認中"}
          </span>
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

/** WebAudio 原創音樂盒旋律（無外部音檔） */
export function useMusicBox() {
  const [playing, setPlaying] = useState(false);
  const ctxRef = useRef<AudioContext | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const stop = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = null;
    ctxRef.current?.close().catch(() => {});
    ctxRef.current = null;
    setPlaying(false);
  };
  const toggle = () => {
    if (playing) return stop();
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AC();
    ctxRef.current = ctx;
    // 原創音樂盒琶音：C 大調冬夜進行
    const notes = [523.25, 659.25, 783.99, 1046.5, 783.99, 659.25, 587.33, 659.25, 523.25, 440, 523.25, 659.25];
    let i = 0;
    const playNote = () => {
      if (!ctxRef.current) return;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = notes[i % notes.length];
      gain.gain.setValueAtTime(0.12, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 1.4);
      osc.connect(gain).connect(ctx.destination);
      osc.start(); osc.stop(ctx.currentTime + 1.5);
      i += 1;
    };
    playNote();
    timerRef.current = setInterval(playNote, 620);
    setPlaying(true);
  };
  useEffect(() => () => { if (timerRef.current) clearInterval(timerRef.current); ctxRef.current?.close().catch(() => {}); }, []);
  return { playing, toggle };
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
