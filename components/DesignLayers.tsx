"use client";
import { useEffect, useRef, useState } from "react";
import { Volume2, VolumeX } from "lucide-react";
import { fontStack, stickerSrc, type CardDesign } from "@/lib/design";
import { createParticles, drawEffects } from "@/lib/effects-engine";
import { mediaGet } from "@/lib/media-library";
import type { RenderData } from "@/lib/render-card";

export function EffectsCanvas({ design }: { design: CardDesign }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const particles = createParticles(design.effects, window.innerWidth < 700 ? 240 : 420);
    let raf = 0;
    const resize = () => {
      const r = canvas.parentElement?.getBoundingClientRect();
      canvas.width = Math.max(300, r?.width ?? 600);
      canvas.height = Math.max(300, r?.height ?? 600);
    };
    resize();
    window.addEventListener("resize", resize);
    const start = performance.now();
    const tick = () => {
      const t = reduced ? 1.2 : (performance.now() - start) / 1000;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      drawEffects(ctx, design.effects, particles, t, canvas.width, canvas.height);
      if (!reduced) raf = requestAnimationFrame(tick);
    };
    tick();
    return () => { cancelAnimationFrame(raf); window.removeEventListener("resize", resize); };
  }, [design.effects]);
  return <canvas ref={ref} className="effects-canvas" aria-hidden="true" />;
}

/** 設計圖層：背景（插畫/自訂圖/本機影片）＋特效＋貼紙＋文字，與匯出共用同一份 design */
export default function DesignLayers({ design, data, fallbackImage, interactiveStickers, onStickerMove, selectedSticker, onSelectSticker, overlayOnly }: {
  design: CardDesign;
  data: RenderData;
  fallbackImage: string;
  interactiveStickers?: boolean;
  onStickerMove?: (uid: string, x: number, y: number) => void;
  selectedSticker?: string | null;
  onSelectSticker?: (uid: string | null) => void;
  overlayOnly?: boolean; // 只疊特效/貼紙（沉浸場景用）
}) {
  const bg = design.background;
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [muted, setMuted] = useState(bg.muted ?? true);
  const videoRef = useRef<HTMLVideoElement>(null);
  const dragRef = useRef<{ uid: string } | null>(null);

  useEffect(() => {
    let url: string | null = null;
    if (bg.type === "video" && bg.mediaId) {
      mediaGet(bg.mediaId).then((item) => {
        if (item) { url = URL.createObjectURL(item.blob); setVideoUrl(url); }
      }).catch(() => {});
    } else setVideoUrl(null);
    return () => { if (url) URL.revokeObjectURL(url); };
  }, [bg.type, bg.mediaId]);

  const bgStyle: React.CSSProperties = {
    objectFit: bg.fit,
    transform: `scale(${bg.scale}) translate(${bg.x}%, ${bg.y}%)`,
    filter: `blur(${bg.blur}px) brightness(${bg.brightness})`,
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current || !onStickerMove) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.min(100, Math.max(0, ((e.clientX - rect.left) / rect.width) * 100));
    const y = Math.min(100, Math.max(0, ((e.clientY - rect.top) / rect.height) * 100));
    onStickerMove(dragRef.current.uid, x, y);
  };

  return (
    <div className="design-layers" style={{ borderRadius: bg.radius }}
      onPointerMove={onPointerMove}
      onPointerUp={() => { dragRef.current = null; }}
      onClick={() => interactiveStickers && onSelectSticker?.(null)}>
      {overlayOnly ? null : bg.type === "video" && videoUrl ? (
        <>
          <video ref={videoRef} className="design-bg" style={bgStyle} src={videoUrl}
            autoPlay loop muted={muted} playsInline
            onTimeUpdate={() => {
              const v = videoRef.current;
              if (v && bg.videoDuration && v.currentTime > (bg.videoStart ?? 0) + bg.videoDuration) {
                v.currentTime = bg.videoStart ?? 0;
              }
            }}
            onLoadedMetadata={() => { if (videoRef.current) videoRef.current.currentTime = bg.videoStart ?? 0; }} />
          <button type="button" className="video-mute" aria-label={muted ? "開啟影片聲音" : "靜音"}
            onClick={(e) => { e.stopPropagation(); setMuted(!muted); }}>
            {muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
          </button>
        </>
      ) : (
        /* eslint-disable-next-line @next/next/no-img-element */
        <img className="design-bg" style={bgStyle}
          src={bg.type !== "illustration" && bg.image ? bg.image : fallbackImage} alt="賀卡背景" />
      )}
      {!overlayOnly && <div className="design-shade" />}
      <EffectsCanvas design={design} />
      {design.stickers.map((s) => (
        /* eslint-disable-next-line @next/next/no-img-element */
        <img key={s.uid} src={stickerSrc(s.type)} alt=""
          className={`design-sticker ${interactiveStickers ? "interactive" : ""} ${selectedSticker === s.uid ? "selected" : ""}`}
          style={{
            left: `${s.x}%`, top: `${s.y}%`,
            width: `${24 * s.scale}%`,
            transform: `translate(-50%,-50%) rotate(${s.rotation}deg) scaleX(${s.flip ? -1 : 1})`,
          }}
          draggable={false}
          onPointerDown={(e) => {
            if (!interactiveStickers) return;
            e.stopPropagation();
            onSelectSticker?.(s.uid);
            dragRef.current = { uid: s.uid };
            (e.target as HTMLElement).setPointerCapture(e.pointerId);
          }} />
      ))}
      {data.photo && /* eslint-disable-next-line @next/next/no-img-element */ <img className="card-photo" src={data.photo} alt="專屬照片" />}
      {!overlayOnly && <div className="design-text" style={{
        left: `${design.text.x}%`, top: `${design.text.y}%`,
        transform: "translate(-50%,-50%)",
        textAlign: design.text.align,
        fontFamily: fontStack(design.text.font),
        color: design.text.color,
        fontSize: `${design.text.size}%`,
        textShadow: design.text.shadow ? "0 2px 14px rgba(0,0,0,.6)" : "none",
        WebkitTextStroke: design.text.stroke ? "1px rgba(23,48,40,.85)" : undefined,
      }}>
        <span className="design-text-name">給 {data.recipient}</span>
        <p>{data.message}</p>
        <small>— {data.sender}</small>
      </div>}
    </div>
  );
}
