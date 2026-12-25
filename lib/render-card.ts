"use client";
import type { Product } from "./products";
import { fontStack, stickerSrc, type CardDesign } from "./design";
import { createParticles, drawEffects } from "./effects-engine";
import { ensureFontLoaded } from "./fonts";
import { senderLine } from "./sender-line.mjs";
import { COVER_MAX_LINES, shouldCoverExport, coverHint } from "./cover-export.mjs";

export interface RenderData { recipient: string; sender: string; message: string; photo?: string | null; shareUrl?: string | null }

const loadImage = (src: string) => new Promise<HTMLImageElement>((resolve, reject) => {
  const img = new Image();
  img.crossOrigin = "anonymous";
  img.onload = () => resolve(img);
  img.onerror = reject;
  img.src = src;
});

export interface PreparedAssets {
  bg: HTMLImageElement;
  scene?: HTMLImageElement | null; // 沉浸式相框模式的場景圖
  stickers: Map<string, HTMLImageElement>;
  photo: HTMLImageElement | null;
  qr: HTMLImageElement | null; // 長文封面引導 QR（只含禮物連結，不含領取碼）
  particles: ReturnType<typeof createParticles>;
}

export async function prepareAssets(product: Product, data: RenderData, design: CardDesign): Promise<PreparedAssets> {
  const bgSrc = design.background.image ? design.background.image : product.image;
  const bg = await loadImage(bgSrc);
  const scene = product.kind === "world" && design.background.placement !== "background" && design.background.image
    ? await loadImage(product.image).catch(() => null) : null;
  const stickers = new Map<string, HTMLImageElement>();
  for (const s of design.stickers) {
    if (!stickers.has(s.type)) {
      try { stickers.set(s.type, await loadImage(stickerSrc(s.type))); } catch { /* 貼紙缺失時跳過 */ }
    }
  }
  const photo = data.photo ? await loadImage(data.photo).catch(() => null) : null;
  await ensureFontLoaded(design.text.font, `${data.recipient}${data.sender}${data.message}`);
  for (const para of design.text.rich ?? []) for (const r of para.runs)
    if (r.font) await ensureFontLoaded(r.font, r.text);
  let qr: HTMLImageElement | null = null;
  if (data.shareUrl && data.message.trim().length > 50) {
    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const QRCode = (await import("qrcode" as any)).default;
      const url = await QRCode.toDataURL(data.shareUrl, {
        errorCorrectionLevel: data.shareUrl.length > 200 ? "L" : "M", margin: 1, width: 480,
        color: { dark: "#173028", light: "#fffaf0" },
      });
      qr = await loadImage(url);
    } catch { qr = null; /* 連結太長塞不進 QR 時只顯示文字引導，不假裝有 QR */ }
  }
  return { bg, scene, stickers, photo, qr, particles: createParticles(design.effects) };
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
  if (assets.scene) {
    // 沉浸式相框模式：場景為底，自己的照片/影片封面進牆面金框
    drawCover(ctx, assets.scene, assets.scene.naturalWidth, assets.scene.naturalHeight, w, h, "cover", 1, 0, 0);
    const fw = w * 0.34, fh = fw * 0.78, fx = w * 0.60, fy = h * 0.10;
    ctx.save();
    ctx.fillStyle = "#c9a35c"; ctx.beginPath(); ctx.roundRect(fx - 8, fy - 8, fw + 16, fh + 16, 14); ctx.fill();
    ctx.beginPath(); ctx.roundRect(fx, fy, fw, fh, 10); ctx.clip();
    if (opts.videoEl && opts.videoEl.videoWidth) {
      ctx.translate(fx, fy);
      drawCover(ctx, opts.videoEl, opts.videoEl.videoWidth, opts.videoEl.videoHeight, fw, fh, "cover", 1, 0, 0);
    } else {
      ctx.translate(fx, fy);
      drawCover(ctx, assets.bg, assets.bg.naturalWidth, assets.bg.naturalHeight, fw, fh, "cover", 1, 0, 0);
    }
    ctx.restore();
  } else if (opts.videoEl && opts.videoEl.videoWidth) {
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

  // 特效文字（樣式＋動畫，套用自訂收件人/祝福/寄件人；t 決定性計算，匯出一致）
  const ts = design.text;
  const tx = (ts.x / 100) * w, ty = (ts.y / 100) * h;
  ctx.save();
  ctx.textAlign = "left";
  // 流式排版：行距依字級（非畫布高度），寬幅/長祝福不再重疊；整塊超高自動縮字。
  // 高度必須用實際要畫的列計算（富文字段落數/字級/行高都算進去），
  // 只用純文字估高會讓多段富文字衝出畫布底部、署名被裁掉。
  const unit = Math.min(w, h * 1.45);
  let nameSize = (unit * 0.058 * ts.size) / 100;
  let msgSize = (unit * 0.04 * ts.size) / 100;
  const nameText = `給 ${data.recipient}`;
  type Mark = { bold?: boolean; italic?: boolean; underline?: boolean; strike?: boolean;
    color?: string; highlight?: string; font?: string; sizeScale?: number; href?: string };
  type Row = { text: string; size: number; y: number; bold?: boolean; small?: boolean;
    marks?: Mark[]; align?: string; quote?: boolean; kind?: "name" | "message" | "hint" | "sender" };
  const buildRows = (nSize: number, mSize: number): { rows: Row[]; totalH: number } => {
    const rows: Row[] = [];
    let cy = 0;
    const gap = mSize * 0.55;
    const pushRow = (text: string, size: number, lineH: number, extra?: object) => {
      cy += lineH; rows.push({ text, size, y: cy - lineH * 0.22, ...extra });
    };
    pushRow(nameText, nSize, nSize * 1.35, { bold: true, kind: "name" });
    cy += gap;
    if (ts.rich?.length) {
      for (const para of ts.rich) {
        const headScale = para.type === "heading" ? [1.6, 1.35, 1.15][(para.level ?? 2) - 1] : 1;
        const pSize = mSize * (para.sizeScale ?? 1) * headScale;
        const marker = para.type === "bullet" ? "• " : para.type === "ordered" ? `${para.index ?? 1}. ` : "";
        const chars: ({ ch: string } & Mark)[] = [...marker].map((ch) => ({ ch, bold: true }));
        for (const r of para.runs) for (const ch of r.text)
          chars.push({ ch, bold: r.bold || para.type === "heading", italic: r.italic || para.type === "quote",
            underline: r.underline, strike: r.strike, color: r.color, highlight: r.highlight,
            font: r.font, sizeScale: r.sizeScale, href: r.href });
        const maxScale = Math.max(1, ...chars.map((c) => c.sizeScale ?? 1));
        let line: typeof chars = [], lineW = 0;
        const flush = () => { if (line.length) { cy += pSize * maxScale * 1.6;
          rows.push({ text: line.map((c) => c.ch).join(""), size: pSize, y: cy - pSize * maxScale * 0.35,
            marks: line, align: para.align, quote: para.type === "quote", kind: "message" }); line = []; lineW = 0; } };
        for (const c of chars) {
          if (c.ch === "\n") { flush(); continue; }
          ctx.font = `${c.italic ? "italic " : ""}${c.bold ? "700 " : ""}${pSize * (c.sizeScale ?? 1)}px ${fontStack(c.font ?? ts.font)}`;
          const cw = ctx.measureText(c.ch).width;
          if (lineW + cw > w * 0.84 && line.length) flush();
          line.push(c); lineW += cw;
        }
        flush();
      }
    } else {
      ctx.font = `${mSize}px ${fontStack(ts.font)}`;
      for (const line of wrapText(ctx, data.message, w * 0.84)) pushRow(line, mSize, mSize * 1.5, { kind: "message" });
    }
    cy += gap;
    pushRow(senderLine(data.sender), mSize * 0.85, mSize * 0.85 * 1.4, { small: true, kind: "sender" });
    return { rows, totalH: cy };
  };
  const maxH = h * 0.62;
  let built = buildRows(nameSize, msgSize);
  // 長文封面模式：只留前 3 行＋引導列，字級維持可讀，不再縮字把全文擠進圖裡。
  // 完整祝福在專屬連結/QR 的互動卡裡，收件人自己上下划（文字區 3 行捲動）。
  const messageRows = built.rows.filter((r) => r.kind === "message");
  const isCover = shouldCoverExport(data.message, messageRows.length);
  if (isCover) {
    const kept = built.rows.filter((r) => r.kind !== "message").slice(0, 1)
      .concat(messageRows.slice(0, COVER_MAX_LINES));
    const lastMsg = kept[kept.length - 1];
    if (lastMsg && !lastMsg.text.endsWith("…")) lastMsg.text += " …";
    kept.push({ text: coverHint(Boolean(assets.qr)), size: msgSize * 0.82, y: 0, bold: true, small: true, kind: "hint" });
    const senderRow = built.rows.find((r) => r.kind === "sender");
    if (senderRow) kept.push(senderRow);
    let cy = 0;
    for (const r of kept) {
      const lineH = r.kind === "name" ? r.size * 1.35 : r.kind === "message" ? r.size * 1.6 : r.size * 1.5;
      cy += lineH; r.y = cy - lineH * 0.25;
      if (r.kind === "name" || r.kind === "hint") cy += msgSize * 0.45;
    }
    built = { rows: kept, totalH: cy };
  }
  for (let i = 0; i < 8 && built.totalH > maxH; i++) {
    const k = maxH / built.totalH;
    nameSize *= k;
    msgSize = Math.max(unit * 0.02, msgSize * k);
    built = buildRows(nameSize, msgSize);
    if (msgSize <= unit * 0.02) break;
  }
  // 標題過長縮到塞得下（只縮標題列，不影響已算好的總高太多）
  ctx.font = `700 ${nameSize}px ${fontStack(ts.font)}`;
  const nameW = ctx.measureText(nameText).width;
  if (nameW > w * 0.86) { nameSize *= (w * 0.86) / nameW; built.rows[0].size = nameSize; }
  const cursorY = Math.min(Math.max(ty - built.totalH / 2, h * 0.04), Math.max(h * 0.04, h * 0.97 - built.totalH));
  const rows = built.rows.map((r) => ({ ...r, y: r.y + cursorY }));
  if (isCover || data.message.length > 40) {
    ctx.save(); ctx.globalAlpha = reveal;
    const pad = msgSize * 0.9, pw = w * 0.9;
    const top = rows[0].y - nameSize * 1.25;
    const ph = (rows[rows.length - 1].y - top) + msgSize * 0.7;
    ctx.beginPath(); ctx.roundRect(tx - pw / 2, top, pw, ph, 24);
    ctx.fillStyle = "rgba(16,30,24,0.55)"; ctx.fill();
    ctx.restore();
  }
  const totalChars = rows.reduce((n, r) => n + r.text.length, 0);
  const anim = ts.anim ?? "none";
  const speed = ts.animSpeed ?? 50;
  const animT = Math.max(0, t - introDur);
  const cps = 4 + (speed / 100) * 26;
  const typed = anim === "typewriter" ? Math.floor(animT * cps) : totalChars;
  let charIdx = 0;
  for (const row of rows) {
    const charFont = (i: number) => `${row.marks?.[i]?.italic ? "italic " : ""}${(row.bold || row.marks?.[i]?.bold) ? "700 " : ""}${row.size * (row.marks?.[i]?.sizeScale ?? 1)}px ${fontStack(row.marks?.[i]?.font ?? (ts.style === "ink" ? "hand" : ts.font))}`;
    const widths = [...row.text].map((ch, i) => { ctx.font = charFont(i); return ctx.measureText(ch).width; });
    const rowW = widths.reduce((a, b) => a + b, 0);
    const align = row.align ?? ts.align;
    let cx = align === "left" || align === "justify" || row.quote ? tx - w * 0.38 : align === "right" ? tx + w * 0.38 - rowW : tx - rowW / 2;
    if (row.quote) { ctx.save(); ctx.globalAlpha = reveal; ctx.fillStyle = "#c9a35c";
      ctx.fillRect(tx - w * 0.41, row.y - row.size, Math.max(3, row.size * 0.12), row.size * 1.35); ctx.restore(); }
    [...row.text].forEach((ch, i) => {
      const gi = charIdx + i;
      let alpha = reveal, dy = 0;
      if (anim === "typewriter") alpha = gi < typed ? reveal : 0;
      else if (anim === "fade-chars") alpha = reveal * Math.min(1, Math.max(0, animT * (2 + speed / 25) - gi * 0.12));
      else if (anim === "wave") dy = Math.sin(animT * 4 + gi * 0.55) * row.size * 0.16;
      else if (anim === "twinkle") alpha = reveal * (0.35 + 0.65 * Math.abs(Math.sin(animT * 3 + gi * 0.7)));
      if (alpha > 0) {
        ctx.font = charFont(i);
        ctx.globalAlpha = alpha;
        const mk = row.marks?.[i];
        if (mk?.highlight) { ctx.save(); ctx.shadowBlur = 0; ctx.fillStyle = mk.highlight;
          ctx.beginPath(); ctx.roundRect(cx, row.y + dy - row.size * (mk.sizeScale ?? 1) * 0.95, widths[i], row.size * (mk.sizeScale ?? 1) * 1.25, 4); ctx.fill(); ctx.restore(); }
        applyTextStyle(ctx, ts.style ?? "classic", ch, cx, row.y + dy, row.size, ts.color, row.small);
        if (mk?.color) ctx.fillStyle = mk.color;
        else if (mk?.href) ctx.fillStyle = "#ffd9dc";
        if (ts.stroke && (ts.style ?? "classic") === "classic") {
          ctx.lineWidth = row.size / 9; ctx.strokeStyle = "rgba(23,48,40,0.9)";
          ctx.strokeText(ch, cx, row.y + dy);
        }
        ctx.fillText(ch, cx, row.y + dy);
        const mk2 = row.marks?.[i];
        if (mk2?.underline || mk2?.href || mk2?.strike) {
          ctx.save(); ctx.shadowBlur = 0; ctx.strokeStyle = mk2.color ?? (mk2.href ? "#ffd9dc" : ts.color);
          ctx.lineWidth = Math.max(1.5, row.size / 14); ctx.beginPath();
          const ly = mk2.strike && !mk2.underline && !mk2.href ? row.y + dy - row.size * 0.32 : row.y + dy + row.size * 0.14;
          ctx.moveTo(cx, ly); ctx.lineTo(cx + widths[i], ly); ctx.stroke(); ctx.restore();
        }
      }
      cx += widths[i];
    });
    // 打字機游標
    if (anim === "typewriter" && typed < totalChars && typed >= charIdx && typed <= charIdx + row.text.length) {
      if (Math.floor(animT * 1.6) % 2 === 0) {
        ctx.globalAlpha = reveal;
        ctx.fillStyle = ts.color;
        ctx.fillRect(cx + 3, row.y - row.size * 0.85, Math.max(2, row.size * 0.07), row.size);
      }
    }
    charIdx += row.text.length;
  }
  ctx.restore();

  // 長文封面 QR 徽章（右上）：掃碼進專屬連結自己划完整祝福；領取碼不在 QR 裡
  if (isCover && assets.qr) {
    const qs = Math.min(w, h) * 0.23, pad = qs * 0.09, labelH = qs * 0.24;
    const qx = w - qs - pad * 2 - w * 0.03, qy = h * 0.03;
    ctx.save(); ctx.globalAlpha = reveal;
    ctx.fillStyle = "#fffaf0";
    ctx.beginPath(); ctx.roundRect(qx, qy, qs + pad * 2, qs + pad * 2 + labelH, 18); ctx.fill();
    ctx.strokeStyle = "#c9a35c"; ctx.lineWidth = 3; ctx.stroke();
    ctx.drawImage(assets.qr, qx + pad, qy + pad, qs, qs);
    ctx.fillStyle = "#173028"; ctx.textAlign = "center";
    ctx.font = `700 ${Math.max(15, qs * 0.15)}px 'Noto Sans TC', sans-serif`;
    ctx.fillText("掃碼划全文", qx + (qs + pad * 2) / 2, qy + qs + pad * 2 + labelH * 0.72);
    ctx.restore();
  }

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

function applyTextStyle(ctx: CanvasRenderingContext2D, style: string, ch: string, x: number, y: number, size: number, color: string, small?: boolean) {
  ctx.shadowBlur = 0; ctx.shadowOffsetX = 0; ctx.shadowOffsetY = 0;
  switch (style) {
    case "gold-foil": {
      const g = ctx.createLinearGradient(x, y - size, x, y);
      g.addColorStop(0, "#8a6420"); g.addColorStop(0.4, "#e8cf9e");
      g.addColorStop(0.55, "#fff3cf"); g.addColorStop(1, "#c9a35c");
      ctx.fillStyle = g; break;
    }
    case "rainbow": {
      const g = ctx.createLinearGradient(x, y, x + size * 6, y);
      ["#ef476f", "#f4a261", "#ffd166", "#8ecae6", "#b8f1cc"].forEach((c, i, a) => g.addColorStop(i / (a.length - 1), c));
      ctx.fillStyle = g; break;
    }
    case "neon":
      ctx.fillStyle = "#ffe9f4"; ctx.shadowColor = "#ff5fa2"; ctx.shadowBlur = size * 0.55; break;
    case "ice":
      ctx.fillStyle = "#eaf7ff"; ctx.shadowColor = "rgba(140,210,255,0.95)"; ctx.shadowBlur = size * 0.3; break;
    case "frosting":
      ctx.fillStyle = "#fff7fa"; ctx.lineWidth = size / 7; ctx.strokeStyle = "#c94f63";
      ctx.strokeText(ch, x, y); ctx.shadowColor = "rgba(201,79,99,0.5)"; ctx.shadowOffsetY = 3; break;
    case "retro":
      ctx.fillStyle = "#f7e3b0"; ctx.shadowColor = "#8e2438"; ctx.shadowOffsetX = size * 0.07; ctx.shadowOffsetY = size * 0.07; break;
    case "ink":
      ctx.fillStyle = "#2b2118"; ctx.shadowColor = "rgba(255,244,214,0.8)"; ctx.shadowBlur = size * 0.35; break;
    case "emboss":
      ctx.fillStyle = "#fdf8ec"; ctx.shadowColor = "rgba(0,0,0,0.65)"; ctx.shadowOffsetY = size * 0.09; ctx.shadowBlur = size * 0.18; break;
    default:
      ctx.fillStyle = small ? "#e8cf9e" : color;
      ctx.shadowColor = "rgba(0,0,0,0.55)"; ctx.shadowBlur = 14; ctx.shadowOffsetY = 3;
  }
}
