"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { Download, Share2, Palette, ChevronDown } from "lucide-react";
import {
  CARD_THEMES, QR_FG_COLORS, QR_BG_COLORS, QR_MODULE_STYLES, QR_FINDER_STYLES,
  QR_LOGO_OPTIONS, QR_FRAME_STYLES, defaultQrDesign, ensureQrContrast, luminance, type QrDesign,
} from "@/lib/qr-design";

/** 分享小卡＋QR 設計器：插畫主視覺、精品排版，QR 約佔卡寬三成。
 *  QR 只含禮物連結，不含領取碼——領取碼另行告知，不印在卡上。
 *  前景/背景對比不足時自動修正，確保任何設計都掃得出來。 */

const W = 1080;
const H = 1350;

function rr(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2));
}

function drawFinder(ctx: CanvasRenderingContext2D, x: number, y: number, cell: number, style: string, fg: string, bg: string) {
  const layers: [number, string][] = [[7, fg], [5, bg], [3, fg]];
  for (const [cells, color] of layers) {
    const s = cells * cell;
    const off = ((7 - cells) / 2) * cell;
    ctx.fillStyle = color;
    if (style === "circle") {
      ctx.beginPath();
      ctx.arc(x + 3.5 * cell, y + 3.5 * cell, s / 2, 0, Math.PI * 2);
      ctx.fill();
    } else {
      const radius = style === "rounded" ? s * 0.28 : 0;
      rr(ctx, x + off, y + off, s, s, radius);
      ctx.fill();
    }
  }
}

function drawQr(
  ctx: CanvasRenderingContext2D,
  matrix: { size: number; data: Uint8Array },
  x: number, y: number, size: number,
  design: QrDesign, fg: string, logoImg: HTMLImageElement | null,
) {
  const n = matrix.size;
  const quiet = 2; // 模組數，另加外框留白
  const cell = size / (n + quiet * 2);
  const ox = x + quiet * cell;
  const oy = y + quiet * cell;
  const inFinder = (mx: number, my: number) =>
    (mx < 7 && my < 7) || (mx >= n - 7 && my < 7) || (mx < 7 && my >= n - 7);

  ctx.fillStyle = fg;
  for (let my = 0; my < n; my++) {
    for (let mx = 0; mx < n; mx++) {
      if (!matrix.data[my * n + mx] || inFinder(mx, my)) continue;
      const px = ox + mx * cell;
      const py = oy + my * cell;
      if (design.moduleStyle === "dots") {
        ctx.beginPath();
        ctx.arc(px + cell / 2, py + cell / 2, cell * 0.44, 0, Math.PI * 2);
        ctx.fill();
      } else if (design.moduleStyle === "rounded") {
        rr(ctx, px + cell * 0.06, py + cell * 0.06, cell * 0.88, cell * 0.88, cell * 0.3);
        ctx.fill();
      } else {
        ctx.fillRect(px, py, cell + 0.6, cell + 0.6);
      }
    }
  }
  drawFinder(ctx, ox, oy, cell, design.finderStyle, fg, design.bg);
  drawFinder(ctx, ox + (n - 7) * cell, oy, cell, design.finderStyle, fg, design.bg);
  drawFinder(ctx, ox, oy + (n - 7) * cell, cell, design.finderStyle, fg, design.bg);

  if (logoImg && logoImg.naturalWidth) {
    // 中心 logo ≤ QR 寬 20%，容錯 H 保護，背板用 QR 背景色隔開模組
    const plate = size * 0.21;
    const px = x + (size - plate) / 2;
    const py = y + (size - plate) / 2;
    ctx.fillStyle = design.bg;
    rr(ctx, px, py, plate, plate, plate * 0.24);
    ctx.fill();
    const inner = plate * 0.8;
    const scale = Math.min(inner / logoImg.naturalWidth, inner / logoImg.naturalHeight);
    const dw = logoImg.naturalWidth * scale;
    const dh = logoImg.naturalHeight * scale;
    ctx.drawImage(logoImg, x + (size - dw) / 2, y + (size - dh) / 2, dw, dh);
  }
}

export default function QrShare({ link, productName, recipient, image, theme = "christmas" }: {
  link: string; productName: string; recipient?: string; image?: string;
  theme?: "christmas" | "new-year";
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imgCache = useRef(new Map<string, Promise<HTMLImageElement | null>>());
  const [canShare, setCanShare] = useState(false);
  const [open, setOpen] = useState(false);
  const [design, setDesign] = useState<QrDesign>(() => defaultQrDesign(theme));
  const [contrastNote, setContrastNote] = useState<string | null>(null);

  useEffect(() => {
    setCanShare(typeof navigator !== "undefined" && "share" in navigator);
    try {
      const saved = localStorage.getItem("habitat-qr-design");
      if (saved) setDesign({ ...defaultQrDesign(theme), ...JSON.parse(saved) });
    } catch { /* 忽略損壞的本機設定 */ }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const update = useCallback((patch: Partial<QrDesign>) => {
    setDesign((d) => {
      const next = { ...d, ...patch };
      try { localStorage.setItem("habitat-qr-design", JSON.stringify(next)); } catch { /* 本機儲存不可用 */ }
      return next;
    });
  }, []);

  const loadImg = useCallback((src?: string) => {
    if (!src) return Promise.resolve(null);
    let p = imgCache.current.get(src);
    if (!p) {
      p = new Promise<HTMLImageElement | null>((resolve) => {
        const img = new Image();
        img.crossOrigin = "anonymous";
        img.onload = () => resolve(img);
        img.onerror = () => resolve(null);
        img.src = src;
      });
      imgCache.current.set(src, p);
    }
    return p;
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const QRCode = (await import("qrcode" as any)).default;
      const matrix = QRCode.create(link, { errorCorrectionLevel: "H" }).modules;
      const logoSrc = QR_LOGO_OPTIONS.find((o) => o.id === design.logo)?.src;
      const [heroImg, logoImg] = await Promise.all([loadImg(image), loadImg(logoSrc)]);
      if (cancelled || !canvasRef.current) return;

      const t = CARD_THEMES[design.theme] || CARD_THEMES.christmas;
      const { fg, adjusted, ratio } = ensureQrContrast(design.fg, design.bg);
      setContrastNote(adjusted
        ? `這個配色對比不足，已自動${design.bg === "#fffaf0" || design.bg === "#ffffff" || design.bg === "#f3e6c8" ? "加深" : "提亮"}前景色確保掃得出來（對比 ${ratio.toFixed(1)}）。`
        : null);

      const c = canvasRef.current;
      c.width = W; c.height = H;
      const ctx = c.getContext("2d")!;

      // 卡面底與雙線金框
      ctx.fillStyle = t.bg;
      ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = t.gold; ctx.lineWidth = 3;
      rr(ctx, 28, 28, W - 56, H - 56, 36); ctx.stroke();
      ctx.globalAlpha = 0.45; ctx.lineWidth = 1.2;
      rr(ctx, 42, 42, W - 84, H - 84, 28); ctx.stroke();
      ctx.globalAlpha = 1;

      // 插畫主視覺
      if (heroImg?.naturalWidth) {
        ctx.save();
        rr(ctx, 64, 64, W - 128, 492, 32); ctx.clip();
        const scale = Math.max((W - 128) / heroImg.naturalWidth, 492 / heroImg.naturalHeight);
        const dw = heroImg.naturalWidth * scale;
        const dh = heroImg.naturalHeight * scale;
        ctx.drawImage(heroImg, 64 + (W - 128 - dw) / 2, 64 + (492 - dh) / 2, dw, dh);
        ctx.restore();
        ctx.strokeStyle = t.gold; ctx.lineWidth = 2;
        rr(ctx, 64, 64, W - 128, 492, 32); ctx.stroke();
      }

      ctx.textAlign = "center";
      try { (ctx as unknown as { letterSpacing: string }).letterSpacing = "7px"; } catch { /* 不支援字距的瀏覽器 */ }
      ctx.fillStyle = t.accent;
      ctx.font = "600 27px 'Noto Sans TC', sans-serif";
      ctx.fillText("SNOWREALM HABITAT · 萬物寄居所", W / 2, 640);
      try { (ctx as unknown as { letterSpacing: string }).letterSpacing = "0px"; } catch { /* 同上 */ }

      const title = recipient ? `給 ${recipient} 的專屬禮物` : "你的專屬禮物";
      let titleSize = 58;
      ctx.font = `700 ${titleSize}px 'Noto Serif TC', serif`;
      while (ctx.measureText(title).width > W - 180 && titleSize > 34) {
        titleSize -= 4;
        ctx.font = `700 ${titleSize}px 'Noto Serif TC', serif`;
      }
      ctx.fillStyle = t.ink;
      ctx.fillText(title, W / 2, 716);
      ctx.font = "34px 'Noto Sans TC', sans-serif";
      ctx.fillStyle = t.accent;
      ctx.fillText(productName, W / 2, 770);

      // 菱形分隔飾線
      ctx.strokeStyle = t.gold; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(330, 812); ctx.lineTo(498, 812); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(582, 812); ctx.lineTo(750, 812); ctx.stroke();
      ctx.save();
      ctx.translate(W / 2, 812); ctx.rotate(Math.PI / 4);
      ctx.fillStyle = t.gold; ctx.fillRect(-9, -9, 18, 18);
      ctx.restore();

      // QR 區：約佔卡寬三成，左圖右文
      const qrSize = Math.round(W * design.sizePct / 100);
      const pad = design.frame === "card" ? 20 : 16;
      const plateSize = qrSize + pad * 2;
      const plateX = 92;
      const plateY = Math.max(836, Math.min(836 + (422 - plateSize) / 2, 1268 - plateSize));

      ctx.save();
      if (design.frame === "card") {
        ctx.shadowColor = "rgba(36,48,40,0.22)";
        ctx.shadowBlur = 28;
        ctx.shadowOffsetY = 10;
      }
      ctx.fillStyle = design.bg;
      rr(ctx, plateX, plateY, plateSize, plateSize, design.frame === "card" ? 30 : 14);
      ctx.fill();
      ctx.restore();
      if (design.frame === "thin") {
        ctx.strokeStyle = t.ink; ctx.globalAlpha = 0.35; ctx.lineWidth = 2;
        rr(ctx, plateX, plateY, plateSize, plateSize, 14); ctx.stroke();
        ctx.globalAlpha = 1;
      } else if (design.frame === "gold") {
        ctx.strokeStyle = t.gold; ctx.lineWidth = 5;
        rr(ctx, plateX, plateY, plateSize, plateSize, 18); ctx.stroke();
        ctx.lineWidth = 1.5;
        rr(ctx, plateX + 10, plateY + 10, plateSize - 20, plateSize - 20, 12); ctx.stroke();
      } else if (design.frame === "card") {
        ctx.strokeStyle = t.gold; ctx.lineWidth = 1.6;
        rr(ctx, plateX, plateY, plateSize, plateSize, 30); ctx.stroke();
      }
      if (luminance(design.bg) < 0.18) {
        // 深色 QR 背板：奶油描邊界定靜區，避免與深色卡面黏在一起掃不到
        ctx.strokeStyle = "#faf5ea"; ctx.lineWidth = 6;
        rr(ctx, plateX - 3, plateY - 3, plateSize + 6, plateSize + 6, design.frame === "card" ? 33 : 17);
        ctx.stroke();
      }
      drawQr(ctx, matrix, plateX + pad, plateY + pad, qrSize, design, fg, logoImg);

      const tx = plateX + plateSize + 52;
      const midY = plateY + plateSize / 2;
      ctx.textAlign = "left";
      ctx.fillStyle = t.ink;
      ctx.font = "700 47px 'Noto Serif TC', serif";
      ctx.fillText("掃碼開啟", tx, midY - 78);
      ctx.fillText("你的專屬禮物", tx, midY - 16);
      ctx.font = "29px 'Noto Sans TC', sans-serif";
      ctx.fillStyle = t.muted;
      ctx.fillText("領取碼由寄件人另外傳給你", tx, midY + 44);
      ctx.fillText("不在這張卡上", tx, midY + 88);
      ctx.font = "600 27px 'Noto Sans TC', sans-serif";
      ctx.fillStyle = t.accent;
      ctx.fillText("habitat.snowrealm.pet", tx, midY + 140);

      ctx.textAlign = "center";
      ctx.font = "28px 'Noto Serif TC', serif";
      ctx.fillStyle = t.muted;
      ctx.fillText("每一份回憶，都值得擁有一個家。", W / 2, 1290);
    })().catch(() => {});
    return () => { cancelled = true; };
  }, [link, productName, recipient, image, design, loadImg]);

  const download = () => {
    const c = canvasRef.current;
    if (!c) return;
    const a = document.createElement("a");
    a.download = "snowrealm-share-card.png";
    a.href = c.toDataURL("image/png");
    a.click();
  };

  const share = async () => {
    const c = canvasRef.current;
    if (!c) return;
    try {
      const blob = await new Promise<Blob | null>((r) => c.toBlob(r, "image/png"));
      if (blob && navigator.canShare?.({ files: [new File([blob], "snowrealm-share-card.png", { type: "image/png" })] })) {
        await navigator.share({
          files: [new File([blob], "snowrealm-share-card.png", { type: "image/png" })],
          title: "SnowRealm Habitat 專屬禮物",
          text: "掃描小卡上的 QR，開啟你的專屬禮物（領取碼另外傳給你）。",
        });
      } else {
        await navigator.share({ title: "SnowRealm Habitat 專屬禮物", url: link });
      }
    } catch { /* 使用者取消分享 */ }
  };

  const swatches = (options: typeof QR_FG_COLORS, value: string, key: "fg" | "bg") => (
    <div className="qr-swatches">
      {options.map((o) => (
        <button key={o.id} type="button" title={o.name} aria-label={o.name}
          className={`qr-swatch${value === o.value ? " active" : ""}`}
          style={{ background: o.value }} onClick={() => update({ [key]: o.value })} />
      ))}
    </div>
  );

  const chips = (options: { id: string; name: string }[], value: string, key: keyof QrDesign) => (
    <div className="preset-row">
      {options.map((o) => (
        <button key={o.id} type="button"
          className={`chip${value === o.id ? " active" : ""}`}
          onClick={() => update({ [key]: o.id })}>{o.name}</button>
      ))}
    </div>
  );

  return (
    <div className="qr-share">
      <canvas ref={canvasRef} style={{ width: "min(340px,86vw)", height: "auto", borderRadius: 14 }} aria-label="分享小卡預覽" />
      <div className="preset-row">
        <button type="button" className="btn ghost small" onClick={download}>
          <Download size={15} /> 下載分享小卡 PNG
        </button>
        {canShare && (
          <button type="button" className="btn ghost small" onClick={share}>
            <Share2 size={15} /> 系統分享
          </button>
        )}
        <button type="button" className="btn ghost small" onClick={() => setOpen((v) => !v)} aria-expanded={open}>
          <Palette size={15} /> 設計小卡與 QR <ChevronDown size={15} style={{ transform: open ? "rotate(180deg)" : undefined }} />
        </button>
      </div>

      {open && (
        <div className="qr-designer">
          <label className="qr-field"><span>小卡主題</span>
            <div className="preset-row">
              {Object.entries(CARD_THEMES).map(([id, t]) => (
                <button key={id} type="button"
                  className={`chip${design.theme === id ? " active" : ""}`}
                  onClick={() => update({ theme: id, fg: t.qrFg, bg: t.qrBg })}>{t.name}</button>
              ))}
            </div>
          </label>
          <label className="qr-field"><span>QR 大小（佔卡寬 {design.sizePct}%）</span>
            <input type="range" min={24} max={36} step={1} value={design.sizePct}
              onChange={(e) => update({ sizePct: Number(e.target.value) })} />
          </label>
          <div className="qr-field"><span>QR 前景色</span>{swatches(QR_FG_COLORS, design.fg, "fg")}</div>
          <div className="qr-field"><span>QR 背景色</span>{swatches(QR_BG_COLORS, design.bg, "bg")}</div>
          {contrastNote && <p className="privacy-note">{contrastNote}</p>}
          <div className="qr-field"><span>模組樣式</span>{chips(QR_MODULE_STYLES, design.moduleStyle, "moduleStyle")}</div>
          <div className="qr-field"><span>定位角樣式</span>{chips(QR_FINDER_STYLES, design.finderStyle, "finderStyle")}</div>
          <div className="qr-field"><span>中心 logo</span>{chips(QR_LOGO_OPTIONS, design.logo, "logo")}</div>
          <div className="qr-field"><span>QR 外框</span>{chips(QR_FRAME_STYLES, design.frame, "frame")}</div>
        </div>
      )}

      <p className="privacy-note">小卡適合 LINE／IG 分享與列印。QR 只含禮物連結，不含領取碼明文；
        領取碼請分開傳，不要印在同一張卡上。</p>
    </div>
  );
}
