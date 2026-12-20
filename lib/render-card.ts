"use client";
import type { Product } from "./products";
import { fontStack, stickerSrc, type CardDesign } from "./design";
import { createParticles, drawEffects } from "./effects-engine";

export interface RenderData { recipient: string; sender: string; message: string; photo?: string | null }

const loadImage = (src: string) => new Promise<HTMLImageElement>((resolve, reject) => {
  const img = new Image();
  img.crossOrigin = "anonymous";
  img.onload = () => resolve(img);
  img.onerror = reject;
  img.src = src;
});

export interface PreparedAssets {
  bg: HTMLImageElement;
  stickers: Map<string, HTMLImageElement>;
  photo: HTMLImageElement | null;
  particles: ReturnType<typeof createParticles>;
}

export async function prepareAssets(product: Product, data: RenderData, design: CardDesign): Promise<PreparedAssets> {
  const bgSrc = design.background.type !== "illustration" && design.background.image
    ? design.background.image : product.image;
  const bg = await loadImage(bgSrc);
  const stickers = new Map<string, HTMLImageElement>();
  for (const s of design.stickers) {
    if (!stickers.has(s.type)) {
      try { stickers.set(s.type, await loadImage(stickerSrc(s.type))); } catch { /* 貼紙缺失時跳過 */ }
    }
  }
  const photo = data.photo ? await loadImage(data.photo).catch(() => null) : null;
  return { bg, stickers, photo, particles: createParticles(design.effects) };
}

function drawCover(
  ctx: CanvasRenderingContext2D, img: CanvasImageSource, iw: number, ih: number,
  w: number, h: number, fit: "cover" | "contain", scale: number, ox: number, oy: number,
) {
  const base = fit === "cover" ? Math.max(w / iw, h / ih) : Math.min(w / iw, h / ih);
  const dw = iw * base * scale, dh = ih * base * scale;
  const dx = (w - dw) / 2 + (ox / 100) * w;
  const dy = (h - dh) / 2 + (oy / 100) * h;
  ctx.drawImage(img, dx, dy, dw, dh);
}

/**
 * 繪製一幀。t 為秒；intro=true 時前段播放信封開啟→卡面揭曉（動態卡匯出），
 * 之後特效持續。videoEl 提供時以其當前幀為背景（影片背景匯出）。
 */
export function drawFrame(
  ctx: CanvasRenderingContext2D, w: number, h: number, t: number,
  product: Product, data: RenderData, design: CardDesign,
  assets: PreparedAssets, opts: { intro?: boolean; videoEl?: HTMLVideoElement | null } = {},
) {
  const introDur = opts.intro ? 1.8 : 0;
  const reveal = opts.intro ? Math.min(1, Math.max(0, (t - 0.7) / 1.1)) : 1;
  ctx.save();
  ctx.fillStyle = "#173028"; ctx.fillRect(0, 0, w, h);

  // 背景
  ctx.save();
  const bg = design.background;
  ctx.filter = `blur(${bg.blur}px) brightness(${bg.brightness})`;
  const scaleIn = 0.94 + 0.06 * reveal;
  ctx.translate(w / 2, h / 2); ctx.scale(scaleIn, scaleIn); ctx.translate(-w / 2, -h / 2);
  if (opts.videoEl && opts.videoEl.videoWidth) {
    drawCover(ctx, opts.videoEl, opts.videoEl.videoWidth, opts.videoEl.videoHeight, w, h, bg.fit, bg.scale, bg.x, bg.y);
  } else {
    drawCover(ctx, assets.bg, assets.bg.naturalWidth, assets.bg.naturalHeight, w, h, bg.fit, bg.scale, bg.x, bg.y);
  }
  ctx.restore();

  // 底部漸層（文字可讀性）
  const grad = ctx.createLinearGradient(0, h * 0.55, 0, h);
  grad.addColorStop(0, "rgba(16,30,24,0)");
  grad.addColorStop(1, "rgba(16,30,24,0.78)");
  ctx.fillStyle = grad; ctx.fillRect(0, h * 0.55, w, h * 0.45);

  // 特效（揭曉後全開）
  ctx.globalAlpha = 0.25 + 0.75 * reveal;
  drawEffects(ctx, design.effects, assets.particles, t, w, h);
  ctx.globalAlpha = 1;

  // 貼紙
  for (const s of design.stickers) {
    const img = assets.stickers.get(s.type);
    if (!img) continue;
    const size = Math.min(w, h) * 0.24 * s.scale;
    ctx.save();
    ctx.globalAlpha = reveal;
    ctx.translate((s.x / 100) * w, (s.y / 100) * h);
    ctx.rotate((s.rotation * Math.PI) / 180);
    if (s.flip) ctx.scale(-1, 1);
    ctx.drawImage(img, -size / 2, -size / 2, size, size);
    ctx.restore();
  }

  // 專屬照片
  if (assets.photo) {
    const pw = w * 0.2;
    ctx.save(); ctx.globalAlpha = reveal;
    ctx.beginPath(); ctx.roundRect(w - pw - w * 0.04, h * 0.035, pw, pw, 16); ctx.clip();
    drawCover(ctx, assets.photo, assets.photo.naturalWidth, assets.photo.naturalHeight, pw, pw, "cover", 1, 0, 0);
    ctx.restore();
  }

  // 文字（逐句浮現）
  const ts = design.text;
  const tx = (ts.x / 100) * w, ty = (ts.y / 100) * h;
  ctx.save();
  ctx.textAlign = ts.align;
  const alignX = ts.align === "left" ? tx - w * 0.38 : ts.align === "right" ? tx + w * 0.38 : tx;
  if (ts.shadow) { ctx.shadowColor = "rgba(0,0,0,0.55)"; ctx.shadowBlur = 14; ctx.shadowOffsetY = 3; }
  const nameSize = (w * 0.058 * ts.size) / 100;
  ctx.font = `700 ${nameSize}px ${fontStack(ts.font)}`;
  ctx.globalAlpha = reveal;
  if (ts.stroke) { ctx.lineWidth = nameSize / 9; ctx.strokeStyle = "rgba(23,48,40,0.9)"; ctx.strokeText(`給 ${data.recipient}`, alignX, ty - h * 0.09); }
  ctx.fillStyle = ts.color;
  ctx.fillText(`給 ${data.recipient}`, alignX, ty - h * 0.09);
  const msgSize = (w * 0.04 * ts.size) / 100;
  ctx.font = `${msgSize}px ${fontStack(ts.font)}`;
  const lines = wrapText(ctx, data.message, w * 0.8);
  lines.slice(0, 4).forEach((line, i) => {
    const lineReveal = opts.intro ? Math.min(1, Math.max(0, (t - introDur - i * 0.45) / 0.5)) : 1;
    ctx.globalAlpha = reveal * lineReveal;
    if (ts.stroke) { ctx.lineWidth = msgSize / 9; ctx.strokeText(line, alignX, ty - h * 0.03 + i * msgSize * 1.5); }
    ctx.fillText(line, alignX, ty - h * 0.03 + i * msgSize * 1.5);
  });
  ctx.globalAlpha = reveal;
  ctx.font = `${msgSize * 0.85}px ${fontStack(ts.font)}`;
  ctx.fillStyle = "#e8cf9e";
  ctx.fillText(`— ${data.sender} · SnowRealm`, alignX, ty + h * 0.075);
  ctx.restore();

  // 信封 intro：緞帶＋封蓋
  if (opts.intro && t < introDur) {
    const p = Math.min(1, t / 0.7); // 緞帶拆解
    ctx.save();
    ctx.globalAlpha = 1 - reveal * 0.92;
    ctx.fillStyle = "#f3e5c3";
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(w, 0); ctx.lineTo(w / 2, h * 0.42 * (1 - reveal) + h * 0.06); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#7d2e35";
    const rw = w * 0.07 * (1 - p);
    if (rw > 1) { ctx.fillRect(w / 2 - rw / 2, 0, rw, h); ctx.fillRect(0, h / 2 - rw / 2, w, rw); }
    if (p < 1) {
      ctx.fillStyle = "#c9a35c";
      ctx.beginPath(); ctx.arc(w / 2, h / 2, w * 0.055 * (1 - p * 0.5), 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }
  ctx.restore();
}

function wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const lines: string[] = [];
  let line = "";
  for (const ch of text) {
    if (ctx.measureText(line + ch).width > maxWidth && line) { lines.push(line); line = ch; }
    else line += ch;
  }
  if (line) lines.push(line);
  return lines;
}
