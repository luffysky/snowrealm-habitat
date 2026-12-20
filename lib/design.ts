// 客製設計資料：背景 / 特效 / 貼紙 / 文字。同一份參數驅動預覽、收件人畫面、PNG、GIF、影片匯出。
export type EffectId =
  | "snow" | "blizzard" | "stars" | "gold-dust" | "confetti" | "hearts"
  | "bubbles" | "fireflies" | "sakura" | "aurora" | "bokeh" | "fireworks";

export interface EffectSetting { id: EffectId; density: number; speed: number; size: number }
export interface StickerItem {
  uid: string; type: string; x: number; y: number; // x,y 為 0-100 百分比（中心點）
  scale: number; rotation: number; flip: boolean;
}
export interface CardDesign {
  background: {
    type: "illustration" | "custom" | "video";
    image?: string | null; // custom 時為壓縮後 dataURL；video 時為封面幀 dataURL
    mediaId?: string | null; // 本機媒體庫 ID（影片 Blob 存 IndexedDB，不進 payload）
    videoStart?: number; videoDuration?: number; muted?: boolean;
    fit: "cover" | "contain";
    scale: number; x: number; y: number; // x,y -50..50
    blur: number; brightness: number; radius: number;
  };
  effects: EffectSetting[];
  stickers: StickerItem[];
  text: {
    font: "serif" | "sans" | "hand";
    color: string; stroke: boolean; shadow: boolean;
    size: number; align: "left" | "center" | "right";
    x: number; y: number; // 百分比，文字區塊中心
  };
}

export const effectCatalog: { id: EffectId; name: string }[] = [
  { id: "snow", name: "飄雪" }, { id: "blizzard", name: "暴風雪" },
  { id: "stars", name: "星光閃爍" }, { id: "gold-dust", name: "金色塵光" },
  { id: "confetti", name: "彩色紙花" }, { id: "hearts", name: "愛心飄浮" },
  { id: "bubbles", name: "泡泡" }, { id: "fireflies", name: "螢火蟲" },
  { id: "sakura", name: "櫻花瓣" }, { id: "aurora", name: "極光" },
  { id: "bokeh", name: "散景燈光" }, { id: "fireworks", name: "煙火" },
];

export const stickerCatalog: { type: string; name: string }[] = [
  { type: "tree", name: "聖誕樹" }, { type: "gift", name: "禮物盒" },
  { type: "reindeer", name: "馴鹿" }, { type: "snowman", name: "雪人" },
  { type: "stocking", name: "聖誕襪" }, { type: "bell", name: "鈴鐺" },
  { type: "star", name: "星星" }, { type: "wreath", name: "花圈" },
  { type: "ribbon", name: "緞帶" }, { type: "nuomi-cat", name: "糯米貓" },
  { type: "sushi", name: "壽司" }, { type: "candle", name: "蠟燭" },
  { type: "candy-cane", name: "拐杖糖" }, { type: "snowflake", name: "雪花" },
  { type: "heart", name: "愛心" }, { type: "moon", name: "月亮" },
];
export const stickerSrc = (type: string) => `/assets/stickers/${type}.png`;

export const defaultDesign = (): CardDesign => ({
  background: { type: "illustration", image: null, fit: "cover", scale: 1, x: 0, y: 0, blur: 0, brightness: 1, radius: 22 },
  effects: [{ id: "snow", density: 50, speed: 50, size: 50 }],
  stickers: [],
  text: { font: "serif", color: "#fdf8ec", stroke: false, shadow: true, size: 100, align: "center", x: 50, y: 82 },
});

export const fontStack = (font: CardDesign["text"]["font"]) =>
  font === "serif"
    ? "'Noto Serif TC','Songti TC',Georgia,serif"
    : font === "hand"
      ? "'DFKai-SB','KaiTi','Noto Serif TC',serif"
      : "'Noto Sans TC','PingFang TC',system-ui,sans-serif";

/** 自訂背景放進加密 payload 的大小上限（dataURL 字元數，約 260KB 圖片） */
export const CUSTOM_BG_PAYLOAD_LIMIT = 350000;

export function randomDesign(): CardDesign {
  const pick = <T,>(arr: T[]) => arr[Math.floor(Math.random() * arr.length)];
  const effects = [...effectCatalog].sort(() => Math.random() - 0.5).slice(0, 2)
    .map((e) => ({ id: e.id, density: 35 + Math.round(Math.random() * 45), speed: 35 + Math.round(Math.random() * 40), size: 40 + Math.round(Math.random() * 40) }));
  const stickers = [...stickerCatalog].sort(() => Math.random() - 0.5).slice(0, 3)
    .map((s, i) => ({
      uid: Math.random().toString(36).slice(2, 9), type: s.type,
      x: 18 + i * 30 + Math.random() * 8, y: 14 + Math.random() * 16,
      scale: 0.9 + Math.random() * 0.5, rotation: Math.round(Math.random() * 24 - 12), flip: false,
    }));
  return {
    ...defaultDesign(), effects, stickers,
    text: { ...defaultDesign().text, font: pick(["serif", "sans", "hand"] as const), color: pick(["#fdf8ec", "#e8cf9e", "#ffffff", "#ffd9dc"]) },
  };
}
