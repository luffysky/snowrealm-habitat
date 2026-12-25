"use client";
import { useRef, useState } from "react";
import { Download, Film, ImageIcon, Loader2 } from "lucide-react";

import type { Product } from "@/lib/products";
import type { CardDesign } from "@/lib/design";
import { prepareAssets, drawFrame, type RenderData } from "@/lib/render-card";
import { mediaGet } from "@/lib/media-library";
import { musicStreamTrack } from "@/lib/music";

// 動態匯出：GIF（540×720/12fps）與影片（720×960/30fps，MP4 優先、WebM 備援）。
// 全部在瀏覽器端產生，不上傳私人內容。含信封開啟→揭曉→特效的完整段落。
const DURATION = 5;

export default function ExportPanel({ product, data, design }: {
  product: Product; data: RenderData; design: CardDesign;
}) {
  const [busy, setBusy] = useState<"" | "gif" | "video" | "png">("");
  const [progress, setProgress] = useState(0);
  const [note, setNote] = useState("");
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const isWorld = product.kind === "world";
  const dims = isWorld ? { gif: [560, 315], vid: [960, 540] } : { gif: [360, 480], vid: [720, 960] };

  async function setupVideoEl(): Promise<HTMLVideoElement | null> {
    if (design.background.type !== "video" || !design.background.mediaId) return null;
    const item = await mediaGet(design.background.mediaId).catch(() => undefined);
    if (!item) return null;
    const video = document.createElement("video");
    video.muted = true; video.playsInline = true; video.loop = true;
    video.src = URL.createObjectURL(item.blob);
    await new Promise<void>((resolve) => { video.onloadedmetadata = () => resolve(); video.onerror = () => resolve(); });
    video.currentTime = design.background.videoStart ?? 0;
    videoRef.current = video;
    return video;
  }

  function saveBlob(blob: Blob, filename: string) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }

  async function exportPng() {
    setBusy("png"); setNote("");
    try {
      const [w, h] = dims.vid;
      const canvas = document.createElement("canvas"); canvas.width = w; canvas.height = h;
      const ctx = canvas.getContext("2d")!;
      const assets = await prepareAssets(product, data, design);
      const videoEl = await setupVideoEl();
      if (videoEl) await new Promise((r) => setTimeout(r, 350)); // 等封面幀就緒
      drawFrame(ctx, w, h, DURATION - 0.1, product, data, design, assets, { intro: product.kind === "dynamic", videoEl });
      const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/png"));
      if (blob) { saveBlob(blob, `${product.slug}-card.png`); setNote(`PNG 已產生（${w}×${h}，${(blob.size / 1024).toFixed(0)} KB）。`); }
    } catch { setNote("PNG 產生失敗，請再試一次。"); }
    setBusy("");
  }

  async function exportGif() {
    setBusy("gif"); setProgress(0); setNote("");
    try {
      const [w, h] = dims.gif;
      const fps = 8, frames = DURATION * fps;
      const canvas = document.createElement("canvas"); canvas.width = w; canvas.height = h;
      const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
      const assets = await prepareAssets(product, data, design);
      const videoEl = await setupVideoEl();
      const gifenc = await import("gifenc");
      const { GIFEncoder, quantize, applyPalette } = gifenc;
      const gif = GIFEncoder();
      let palette: number[][] | null = null;
      for (let i = 0; i < frames; i++) {
        const t = i / fps;
        if (videoEl) {
          videoEl.currentTime = (design.background.videoStart ?? 0) + (t % (design.background.videoDuration ?? DURATION));
          await new Promise((r) => { videoEl.onseeked = () => r(null); setTimeout(r, 120); });
        }
        drawFrame(ctx, w, h, t, product, data, design, assets, { intro: product.kind === "dynamic", videoEl });
        const rgba = ctx.getImageData(0, 0, w, h).data;
        if (!palette || i === Math.floor(frames / 2)) {
          // 取樣量化（1/16 像素）避免全幀量化卡住主執行緒
          const sample = new Uint8ClampedArray(Math.ceil((w * h) / 16) * 4);
          let sj = 0;
          for (let px = 0; px < w * h; px += 16) { sample.set(rgba.subarray(px * 4, px * 4 + 4), sj * 4); sj += 1; }
          palette = quantize(sample, 128);
        }
        const index = applyPalette(rgba, palette);
        gif.writeFrame(index, w, h, { palette, delay: Math.round(1000 / fps), repeat: 0 });
        setProgress(Math.round(((i + 1) / frames) * 100));
        if (i % 6 === 0) await new Promise((r) => setTimeout(r, 0)); // 讓 UI 更新進度
      }
      gif.finish();
      const blob = new Blob([gif.bytes().buffer as ArrayBuffer], { type: "image/gif" });
      saveBlob(blob, `${product.slug}-card.gif`);
      setNote(`GIF 已產生（${w}×${h}、8fps、${DURATION} 秒循環、${(blob.size / 1024 / 1024).toFixed(2)} MB）。`);
    } catch (e) { console.error("GIF export failed: " + (e instanceof Error ? e.message + " " + e.stack : String(e))); setNote("GIF 產生失敗。請降低特效密度後再試，或改用影片匯出。"); }
    setBusy(""); setProgress(0);
  }

  async function exportVideo() {
    setBusy("video"); setProgress(0); setNote("");
    try {
      const [w, h] = dims.vid;
      const canvas = document.createElement("canvas"); canvas.width = w; canvas.height = h;
      const ctx = canvas.getContext("2d")!;
      const assets = await prepareAssets(product, data, design);
      const videoEl = await setupVideoEl();
      const stream = canvas.captureStream(30);
      const music = design.music && design.music !== "none" ? musicStreamTrack(design.music, DURATION) : null;
      if (music) stream.addTrack(music.track);
      // 語音留言軌（付費功能）：混入匯出影片
      let voiceCtx: AudioContext | null = null;
      if (design.voiceDataUrl) {
        try {
          voiceCtx = new AudioContext();
          const dest = voiceCtx.createMediaStreamDestination();
          const buf = await (await fetch(design.voiceDataUrl)).arrayBuffer();
          const audio = await voiceCtx.decodeAudioData(buf);
          const src = voiceCtx.createBufferSource();
          src.buffer = audio;
          src.connect(dest);
          stream.addTrack(dest.stream.getAudioTracks()[0]);
          (window as any).__voiceStart = () => src.start();
        } catch { voiceCtx = null; }
      }
      const mime = ["video/mp4;codecs=avc1", "video/mp4", "video/webm;codecs=vp9", "video/webm"]
        .find((m) => typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported(m));
      if (!mime) {
        setNote("這個瀏覽器不支援影片錄製（MediaRecorder）。請改用 GIF 匯出，相容性最高。");
        setBusy(""); return;
      }
      const recorder = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 6_000_000 });
      const chunks: Blob[] = [];
      recorder.ondataavailable = (e) => chunks.push(e.data);
      const done = new Promise<void>((r) => { recorder.onstop = () => r(); });
      if (videoEl) { videoEl.currentTime = design.background.videoStart ?? 0; await videoEl.play().catch(() => {}); }
      recorder.start(200);
      (window as any).__voiceStart?.();
      const start = performance.now();
      await new Promise<void>((resolve) => {
        const tick = () => {
          const t = (performance.now() - start) / 1000;
          if (videoEl && t > (design.background.videoDuration ?? DURATION)) {
            videoEl.currentTime = design.background.videoStart ?? 0;
          }
          drawFrame(ctx, w, h, Math.min(t, DURATION), product, data, design, assets,
            { intro: product.kind === "dynamic", videoEl });
          setProgress(Math.min(100, Math.round((t / DURATION) * 100)));
          if (t >= DURATION) resolve(); else requestAnimationFrame(tick);
        };
        tick();
      });
      recorder.stop();
      await done;
      music?.close();
      voiceCtx?.close().catch(() => {});
      videoEl?.pause();
      const ext = mime.includes("mp4") ? "mp4" : "webm";
      const blob = new Blob(chunks, { type: mime });
      saveBlob(blob, `${product.slug}-card.${ext}`);
      setNote(`影片已產生（${ext.toUpperCase()}、${w}×${h}、30fps、${DURATION} 秒、${(blob.size / 1024 / 1024).toFixed(2)} MB）。${ext === "webm" ? "此瀏覽器不支援 MP4 錄製，已用 WebM；IG/LINE 若不支援請改用 GIF。" : ""}`);
    } catch { setNote("影片產生失敗，請改用 GIF 匯出。"); }
    setBusy(""); setProgress(0);
  }

  return (
    <div className="export-panel">
      <strong>匯出封面預覽（本機產生，不上傳）</strong>
      <div className="experience-actions">
        <button className="btn ghost" disabled={!!busy} onClick={exportPng}>
          {busy === "png" ? <Loader2 size={16} className="spin" /> : <ImageIcon size={16} />} PNG 封面圖
        </button>
        <button className="btn ghost" disabled={!!busy} onClick={exportGif}>
          {busy === "gif" ? <Loader2 size={16} className="spin" /> : <Film size={16} />}
          GIF 封面動圖{busy === "gif" ? ` ${progress}%` : ""}
        </button>
        <button className="btn ghost" disabled={!!busy} onClick={exportVideo}>
          {busy === "video" ? <Loader2 size={16} className="spin" /> : <Film size={16} />}
          影片 MP4/WebM{busy === "video" ? ` ${progress}%` : ""}
        </button>
      </div>
      <small>GIF {dims.gif[0]}×{dims.gif[1]}・8fps・{DURATION} 秒循環，預估 1–4 MB；影片 {dims.vid[0]}×{dims.vid[1]}・30fps，依瀏覽器支援 MP4 或 WebM。</small>
      {data.message.trim().length > 50 && (
        <small className="privacy-note">祝福比較長：PNG/GIF/影片只做封面預覽（前 3 行），不把全文擠進圖裡。
          完整祝福請用專屬禮物連結或 QR 開啟，收件人在卡片裡自己上下划慢慢看{data.shareUrl ? "（封面已附 QR，領取碼不在 QR 裡）" : "；先建立專屬禮物連結，再匯出封面就會附 QR"}。</small>
      )}
      {note && <p className="success" role="status">{note}</p>}
    </div>
  );
}
