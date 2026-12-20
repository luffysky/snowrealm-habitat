// 分享小卡 QR 設計：純邏輯（色票、主題、對比度檢查與自動修正）。
// QR 必須保持可掃描：前景/背景對比不足時自動加深或提亮前景，
// 而不是讓使用者做出掃不出來的漂亮廢卡。

export const QR_FG_COLORS = [
  { id: "forest", name: "森林綠", value: "#24443a" },
  { id: "wine", name: "酒紅", value: "#7a2233" },
  { id: "ink", name: "墨黑", value: "#1d1d1b" },
  { id: "deep-gold", name: "深金", value: "#7d5f24" },
  { id: "champagne", name: "香檳金", value: "#c9a35c" },
  { id: "cream", name: "奶油白", value: "#faf5ea" },
];

export const QR_BG_COLORS = [
  { id: "cream", name: "奶油", value: "#fffaf0" },
  { id: "white", name: "純白", value: "#ffffff" },
  { id: "pale-gold", name: "淺金", value: "#f3e6c8" },
  { id: "forest", name: "森林", value: "#24443a" },
  { id: "wine", name: "酒紅", value: "#5e1a28" },
  { id: "ink", name: "墨黑", value: "#1d1d1b" },
];

export const CARD_THEMES = {
  christmas: {
    name: "聖誕", bg: "#faf5ea", ink: "#24443a", accent: "#7a2233",
    gold: "#c9a35c", muted: "#7a6a4a", qrFg: "#24443a", qrBg: "#fffaf0",
  },
  "new-year": {
    name: "過年", bg: "#fdf3e3", ink: "#5e1a28", accent: "#8e2438",
    gold: "#c9a35c", muted: "#8a6a4a", qrFg: "#7a2233", qrBg: "#fffaf0",
  },
  cream: {
    name: "奶油簡約", bg: "#fbf8f1", ink: "#33302a", accent: "#7d5f24",
    gold: "#c9a35c", muted: "#8a8272", qrFg: "#1d1d1b", qrBg: "#ffffff",
  },
  forest: {
    name: "森林深色", bg: "#1e3a30", ink: "#faf5ea", accent: "#e8cf9a",
    gold: "#c9a35c", muted: "#b9c4b4", qrFg: "#faf5ea", qrBg: "#24443a",
  },
};

export const QR_MODULE_STYLES = [
  { id: "square", name: "方點" },
  { id: "rounded", name: "圓角" },
  { id: "dots", name: "圓點" },
];

export const QR_FINDER_STYLES = [
  { id: "square", name: "經典方角" },
  { id: "rounded", name: "圓角" },
  { id: "circle", name: "圓環" },
];

export const QR_LOGO_OPTIONS = [
  { id: "none", name: "無" },
  { id: "tree", name: "樹標記", src: "/assets/stickers/tree.png" },
  { id: "nuomi", name: "糯米貓", src: "/assets/stickers/nuomi-cat.png" },
];

export const QR_FRAME_STYLES = [
  { id: "none", name: "無框" },
  { id: "thin", name: "細線" },
  { id: "gold", name: "金框" },
  { id: "card", name: "圓角卡片" },
];

export function defaultQrDesign(theme = "christmas") {
  const t = CARD_THEMES[theme] || CARD_THEMES.christmas;
  return {
    theme: CARD_THEMES[theme] ? theme : "christmas",
    sizePct: 31, // QR 寬佔卡寬百分比（28-35 協調，滑桿 24-40）
    fg: t.qrFg,
    bg: t.qrBg,
    moduleStyle: "rounded",
    finderStyle: "rounded",
    logo: "tree",
    frame: "card",
  };
}

function hexToRgb(hex) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex || "");
  if (!m) return { r: 0, g: 0, b: 0 };
  const n = parseInt(m[1], 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

function rgbToHex({ r, g, b }) {
  const c = (v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0");
  return `#${c(r)}${c(g)}${c(b)}`;
}

/** WCAG 相對亮度 */
export function luminance(hex) {
  const { r, g, b } = hexToRgb(hex);
  const f = (v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}

export function contrastRatio(a, b) {
  const la = luminance(a);
  const lb = luminance(b);
  const [hi, lo] = la >= lb ? [la, lb] : [lb, la];
  return (hi + 0.05) / (lo + 0.05);
}

/** QR 掃描需要的最低對比（經驗值，含樣式化模組的墨量損失）。 */
export const QR_MIN_CONTRAST = 4.5;

/**
 * 確保前景色對背景有足夠對比：不足時往黑或白方向逐步調整前景，
 * 回傳 { fg, adjusted, ratio }。方向依背景亮度決定（淺底加深、深底提亮）。
 */
export function ensureQrContrast(fg, bg) {
  let ratio = contrastRatio(fg, bg);
  if (ratio >= QR_MIN_CONTRAST) return { fg, adjusted: false, ratio };
  const darken = luminance(bg) > 0.18;
  let rgb = hexToRgb(fg);
  for (let i = 0; i < 40 && ratio < QR_MIN_CONTRAST; i++) {
    rgb = darken
      ? { r: rgb.r * 0.88, g: rgb.g * 0.88, b: rgb.b * 0.88 }
      : {
          r: rgb.r + (255 - rgb.r) * 0.14,
          g: rgb.g + (255 - rgb.g) * 0.14,
          b: rgb.b + (255 - rgb.b) * 0.14,
        };
    ratio = contrastRatio(rgbToHex(rgb), bg);
  }
  return { fg: rgbToHex(rgb), adjusted: true, ratio };
}
