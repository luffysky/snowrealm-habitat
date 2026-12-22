"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { animate, createTimeline, stagger } from "animejs";
import { Download, Music, VolumeX, Gift, Mail, TreePine, Snowflake, Home, Check, RotateCcw } from "lucide-react";
import type { Product } from "@/lib/products";
import type { GiftPayload } from "@/lib/gift-crypto";
import { SnowCanvas, useMusicBox } from "./ui";
import { addToCollection, isCollected } from "@/lib/store";
import { defaultDesign, type CardDesign } from "@/lib/design";
import InteractionPlayer from "./InteractionPlayer";
import { normalizePlan } from "@/lib/interactions";
import { mediaGet } from "@/lib/media-library";
import DesignLayers from "./DesignLayers";
import ExportPanel from "./ExportPanel";
import Panorama from "./Panorama";
import { useLang } from "@/lib/i18n";
import { senderLine } from "@/lib/sender-line.mjs";

export interface ExperienceData {
  recipient: string;
  sender: string;
  message: string;
  photo?: string | null;
}

const demoData: ExperienceData = {
  recipient: "重要的人",
  sender: "SnowRealm",
  message: "聖誕快樂。這是體驗預覽，客製你的祝福後，就能把它送給真正想送的人。",
};

export default function Experience({
  product, data = demoData, giftId, autoOpen = false, design, interactiveStickers, onStickerMove, selectedSticker, onSelectSticker, previewMode, hideCollect, ...dp
}: {
  product: Product;
  data?: ExperienceData;
  giftId?: string;
  autoOpen?: boolean;
  design?: CardDesign;
  previewMode?: boolean;
  hideCollect?: boolean; // 寄件人預覽：收藏權益只給收件人
  interactiveStickers?: boolean;
  onStickerMove?: (uid: string, x: number, y: number) => void;
  selectedSticker?: string | null;
  onSelectSticker?: (uid: string | null) => void;
}) {
  const d = design ?? defaultDesign(product.motion?.effect);
  const plan = normalizePlan(d.interactions);
  const [interactionsDone, setInteractionsDone] = useState(false);
  if (plan.steps.length > 0 && !interactionsDone) {
    return (
      <InteractionPlayer plan={plan}
        occasion={product.occasion === "過年限定" ? "new-year" : "christmas"}
        image={product.image} previewMode={previewMode}
        onDone={() => setInteractionsDone(true)} />
    );
  }
  if (product.kind === "static") return <StaticCard product={product} data={data} giftId={giftId} design={d} hideCollect={hideCollect}
    interactiveStickers={interactiveStickers} onStickerMove={onStickerMove} selectedSticker={selectedSticker} onSelectSticker={onSelectSticker} />;
  if (product.kind === "dynamic") return <DynamicCard product={product} data={data} giftId={giftId} autoOpen={autoOpen} design={d} hideCollect={hideCollect}
    interactiveStickers={interactiveStickers} onStickerMove={onStickerMove} selectedSticker={selectedSticker} onSelectSticker={onSelectSticker} />;
  return <CabinWorld product={product} data={data} giftId={giftId} design={d} hideCollect={hideCollect} {...dp} />;
}

type DesignProps = {
  design: CardDesign;
  hideCollect?: boolean;
  interactiveStickers?: boolean;
  onStickerMove?: (uid: string, x: number, y: number) => void;
  selectedSticker?: string | null;
  onSelectSticker?: (uid: string | null) => void;
};

function CollectButton({ product, data, giftId, design }: { product: Product; data: ExperienceData; giftId?: string; design?: CardDesign }) {
  const { t } = useLang();
  const id = giftId ?? `preview-${product.slug}`;
  const [done, setDone] = useState(false);
  useEffect(() => { setDone(isCollected(id)); }, [id]);
  return (
    <span className="collect-wrap">
      <button
        className="btn gold"
        disabled={done}
        onClick={() => {
          addToCollection({
            id, productSlug: product.slug, recipient: data.recipient, sender: data.sender,
            message: data.message, photo: data.photo ?? null, design, collectedAt: new Date().toISOString(),
          });
          setDone(true);
        }}
      >
        {done ? <Check size={17} /> : <Home size={17} />} {done ? t("collected") : t("collect")}
      </button>
      {done && <Link className="btn ghost" href="/habitat">去我的寄居所看</Link>}
    </span>
  );
}

function downloadPng(product: Product, data: ExperienceData) {
  const canvas = document.createElement("canvas");
  canvas.width = 1080; canvas.height = 1440;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const img = new Image();
  img.onload = () => {
    ctx.drawImage(img, 0, 0, 1080, 1440);
    const grad = ctx.createLinearGradient(0, 900, 0, 1440);
    grad.addColorStop(0, "rgba(20,32,26,0)");
    grad.addColorStop(1, "rgba(20,32,26,0.82)");
    ctx.fillStyle = grad; ctx.fillRect(0, 900, 1080, 540);
    ctx.fillStyle = "#fdf8ec"; ctx.textAlign = "center";
    ctx.font = "600 54px 'Noto Serif TC', serif";
    ctx.fillText(`給 ${data.recipient}`, 540, 1080);
    ctx.font = "36px 'Noto Sans TC', sans-serif";
    const lines: string[] = [];
    let line = "";
    for (const ch of data.message) {
      if (ctx.measureText(line + ch).width > 880) { lines.push(line); line = ch; } else line += ch;
    }
    if (line) lines.push(line);
    lines.slice(0, 4).forEach((l, i) => ctx.fillText(l, 540, 1160 + i * 52));
    ctx.font = "32px 'Noto Sans TC', sans-serif";
    ctx.fillStyle = "#e8cf9e";
    ctx.fillText(senderLine(data.sender, "SnowRealm Cards"), 540, 1380);
    const a = document.createElement("a");
    a.download = `${product.slug}-card.png`;
    a.href = canvas.toDataURL("image/png");
    a.click();
  };
  img.src = product.image;
}

function StaticCard({ product, data, giftId, design, ...dp }: { product: Product; data: ExperienceData; giftId?: string } & DesignProps) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (ref.current) animate(ref.current, { opacity: [0, 1], translateY: [26, 0], duration: 900, ease: "outCubic" });
  }, []);
  return (
    <div className="experience">
      <div className="static-card" ref={ref}>
        <DesignLayers design={design} data={data} fallbackImage={product.image} {...dp} />
      </div>
      <div className="experience-actions">
        <button className="btn" onClick={() => downloadPng(product, data)}><Download size={17} /> 下載 PNG 賀卡</button>
        {!dp.hideCollect && <CollectButton product={product} data={data} giftId={giftId} design={design} />}
      </div>
      <ExportPanel product={product} data={data} design={design} />
    </div>
  );
}

function DynamicCard({ product, data, giftId, autoOpen, design, ...dp }: { product: Product; data: ExperienceData; giftId?: string; autoOpen?: boolean } & DesignProps) {
  const [opened, setOpened] = useState(false);
  const { playing, toggle } = useMusicBox(design.music);
  const rootRef = useRef<HTMLDivElement>(null);

  const open = () => {
    if (opened) return;
    setOpened(true);
    requestAnimationFrame(() => {
      const tl = createTimeline({ defaults: { ease: "outCubic" } });
      tl.add(".ribbon-v, .ribbon-h", { scale: [1, 0], opacity: [1, 0], duration: 650 })
        .add(".envelope-flap", { rotateX: [0, 180], duration: 800 }, "-=250")
        .add(".dynamic-card-inner", { opacity: [0, 1], translateY: [70, 0], scale: [0.92, 1], duration: 1000 }, "-=350")
        .add(".reveal-line", { opacity: [0, 1], translateY: [16, 0], duration: 700, delay: stagger(260) }, "-=450");
    });
  };
  useEffect(() => { if (autoOpen) { const id = setTimeout(open, 500); return () => clearTimeout(id); } // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoOpen]);

  return (
    <div className="experience dynamic-stage" ref={rootRef}>
      <SnowCanvas density={110} />
      {!opened ? (
        <button className="envelope" onClick={open} aria-label="開啟信封">
          <span className="envelope-flap" />
          <span className="ribbon-v" style={{ background: product.motion?.ribbon }} /><span className="ribbon-h" style={{ background: product.motion?.ribbon }} />
          <span className="envelope-seal"><Mail size={22} /></span>
          <span className="envelope-text">給 {data.recipient}<small>{product.motion?.openText ?? "點按拆開緞帶，開啟這封雪夜情書"}</small></span>
        </button>
      ) : (
        <div className="dynamic-card-inner">
          <DesignLayers design={design} data={data} fallbackImage={product.image} {...dp} />
        </div>
      )}
      <div className="experience-actions">
        <button className="btn ghost" onClick={toggle}>
          {playing ? <VolumeX size={17} /> : <Music size={17} />} {playing ? "關閉音樂" : "播放音樂"}
        </button>
        {opened && <button className="btn" onClick={() => downloadPng(product, data)}><Download size={17} /> 下載 PNG</button>}
        {opened && !dp.hideCollect && <CollectButton product={product} data={data} giftId={giftId} design={design} />}
      </div>
      <ExportPanel product={product} data={data} design={design} />
    </div>
  );
}

const giftBlessings = [
  "第一個禮物盒：願你今年的努力，都被溫柔接住。",
  "第二個禮物盒：願想見的人，剛好也在想你。",
  "第三個禮物盒：願明年的你，比今年更喜歡自己的生活。",
];

function CabinWorld({ product, data, giftId, design, hideCollect, ...dp }: { product: Product; data: ExperienceData; giftId?: string; design: CardDesign; hideCollect?: boolean } & Omit<DesignProps, "design" | "hideCollect">) {
  const [lit, setLit] = useState(false);
  const [openedGifts, setOpenedGifts] = useState<number[]>([]);
  const [note, setNote] = useState("歡迎來到聖誕夜的小屋。點亮聖誕樹，打開禮物盒，讀一封信。");
  const [showLetter, setShowLetter] = useState(false);
  const [snowing, setSnowing] = useState(true);
  const { playing, toggle } = useMusicBox(design.music);
  const stageRef = useRef<HTMLDivElement>(null);
  const bg = design.background;
  const hasCustom = bg.type !== "illustration" && Boolean(bg.image || bg.mediaId);
  const placement = bg.placement ?? "frame";
  const [frameVideoUrl, setFrameVideoUrl] = useState<string | null>(null);
  const [imgRatio, setImgRatio] = useState<number | undefined>(undefined);
  useEffect(() => {
    if (bg.type !== "video" && bg.image) {
      const im = new Image();
      im.onload = () => setImgRatio(im.naturalWidth / Math.max(1, im.naturalHeight));
      im.src = bg.image;
    } else setImgRatio(undefined);
  }, [bg.type, bg.image]);
  useEffect(() => {
    let url: string | null = null;
    if (bg.type === "video" && bg.mediaId) {
      mediaGet(bg.mediaId).then((item) => {
        if (item) { url = URL.createObjectURL(item.blob); setFrameVideoUrl(url); }
      }).catch(() => {});
    } else setFrameVideoUrl(null);
    return () => { if (url) URL.revokeObjectURL(url); };
  }, [bg.type, bg.mediaId]);

  useEffect(() => {
    if (stageRef.current) animate(stageRef.current, { opacity: [0, 1], scale: [1.03, 1], duration: 1100, ease: "outCubic" });
  }, []);

  const openGift = (i: number) => {
    if (!openedGifts.includes(i)) setOpenedGifts([...openedGifts, i]);
    setNote(giftBlessings[i]);
    animate(`.gift-box-${i}`, { scale: [1, 1.35, 1], rotate: [0, -8, 8, 0], duration: 650, ease: "outBack" });
  };
  const lightTree = () => {
    setLit(!lit);
    setNote(lit ? "聖誕樹的燈熄了，小屋安靜下來。" : "聖誕樹亮起來了，整間小屋都暖了。");
    animate(".tree-glow", { opacity: lit ? [0.85, 0] : [0, 0.85], duration: 900 });
  };
  const reset = () => { setLit(false); setOpenedGifts([]); setShowLetter(false); setNote("歡迎來到聖誕夜的小屋。點亮聖誕樹，打開禮物盒，讀一封信。"); };

  if (design.panorama?.enabled) {
    const custom = hasCustom
      ? bg.type === "video"
        ? (frameVideoUrl ? { kind: "video" as const, src: frameVideoUrl } : null)
        : bg.image ? { kind: "image" as const, src: bg.image, ratio: imgRatio } : null
      : null;
    return (
      <div className="experience">
        <Panorama scene="cabin" custom={custom} mode={design.panorama.mode}
          placement={design.panorama.placement} size={design.panorama.size} />
        <p className="cabin-note" role="status">給 {data.recipient}：{data.message} — {data.sender}</p>
        <div className="experience-actions">
          <button className="btn ghost" onClick={toggle}>{playing ? <VolumeX size={17} /> : <Music size={17} />} {playing ? "關閉音樂" : "播放音樂"}</button>
          {!hideCollect && <CollectButton product={product} data={data} giftId={giftId} design={design} />}
        </div>
        <ExportPanel product={product} data={data} design={design} />
      </div>
    );
  }
  return (
    <div className="experience">
      <div className="cabin-stage" ref={stageRef}>
        {hasCustom && placement === "background" ? (
          <div className="cabin-custom-bg">
            <DesignLayers design={design} data={data} fallbackImage={product.image} {...dp} />
          </div>
        ) : (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={product.image} alt="聖誕夜的小屋場景" />
            {hasCustom && (
              <figure className="cabin-frame" aria-label="你的照片相框">
                {bg.type === "video" && frameVideoUrl
                  ? <video src={frameVideoUrl} autoPlay loop muted playsInline />
                  : /* eslint-disable-next-line @next/next/no-img-element */
                    <img src={bg.image ?? product.image} alt="你上傳的照片" />}
              </figure>
            )}
            <div className="cabin-effects"><DesignLayers design={{ ...design, background: { ...design.background, type: "illustration", image: null }, stickers: design.stickers }} data={{ recipient: "", sender: "", message: "" }} fallbackImage={product.image} overlayOnly {...dp} /></div>
          </>
        )}
        {snowing && <SnowCanvas density={70} />}
        <span className="tree-glow" style={{ opacity: lit ? 0.85 : 0 }} aria-hidden="true" />
        <button className="hotspot" style={{ left: "31%", top: "30%" }} onClick={lightTree} aria-label="點亮聖誕樹">
          <TreePine size={18} /> {lit ? "熄燈" : "點亮聖誕樹"}
        </button>
        <button className="hotspot" style={{ left: "60%", top: "18%" }} onClick={() => { setSnowing(!snowing); setNote(snowing ? "雪停了，窗外是安靜的冬夜。" : "窗外又下起雪了。"); }} aria-label="窗外雪景">
          <Snowflake size={18} /> 窗外雪景
        </button>
        {[0, 1, 2].map((i) => (
          <button key={i} className={`hotspot gift-box-${i} ${openedGifts.includes(i) ? "opened" : ""}`}
            style={{ left: `${50 + i * 8}%`, top: "66%" }} onClick={() => openGift(i)} aria-label={`打開第 ${i + 1} 個禮物盒`}>
            <Gift size={18} /> {openedGifts.includes(i) ? "已開啟" : "禮物盒"}
          </button>
        ))}
        <button className="hotspot" style={{ left: "78%", top: "76%" }} onClick={() => { setShowLetter(!showLetter); setNote(showLetter ? "信收好了。" : "桌上有一封寫給你的信。"); }} aria-label="閱讀信件">
          <Mail size={18} /> 閱讀信件
        </button>
        {showLetter && (
          <div className="letter-panel">
            <span>給 {data.recipient}</span>
            <p>{data.message}</p>
            <small>— {data.sender}</small>
            {data.photo && /* eslint-disable-next-line @next/next/no-img-element */ <img src={data.photo} alt="專屬照片" />}
          </div>
        )}
      </div>
      <p className="cabin-note" role="status">{note}</p>
      <p className="cabin-progress">已發現祝福 {openedGifts.length} / 3{lit ? " · 聖誕樹已點亮" : ""}</p>
      <div className="experience-actions">
        <button className="btn ghost" onClick={toggle}>{playing ? <VolumeX size={17} /> : <Music size={17} />} {playing ? "關閉音樂" : "播放音樂"}</button>
        <button className="btn ghost" onClick={reset}><RotateCcw size={17} /> 重新體驗</button>
        {!hideCollect && <CollectButton product={product} data={data} giftId={giftId} design={design} />}
      </div>
      <ExportPanel product={product} data={data} design={design} />
    </div>
  );
}

export type { GiftPayload };
