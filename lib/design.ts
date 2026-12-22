import { fontById } from "./fonts";
// 客製設計資料：背景 / 特效 / 貼紙 / 文字。同一份參數驅動預覽、收件人畫面、PNG、GIF、影片匯出。
import type { InteractionPlan } from "./interactions";
export type EffectId =
  | "snow" | "blizzard" | "stars" | "gold-dust" | "confetti" | "hearts"
  | "bubbles" | "fireflies" | "sakura" | "aurora" | "bokeh" | "fireworks"
  | "meteor" | "big-snow" | "stardust" | "fairy-lights" | "leaves" | "rain"
  | "notes" | "crystal";

export interface EffectSetting { id: EffectId; density: number; speed: number; size: number }
export interface StickerItem {
  uid: string; type: string; x: number; y: number; // x,y 為 0-100 百分比（中心點）
  scale: number; rotation: number; flip: boolean;
}
import type { RichDoc } from "./rich-text";
export interface CardDesign {
  background: {
    type: "illustration" | "custom" | "video";
    image?: string | null; // custom 時為壓縮後 dataURL；video 時為封面幀 dataURL
    mediaId?: string | null; // 本機媒體庫 ID（影片 Blob 存 IndexedDB，不進 payload）
    videoStart?: number; videoDuration?: number; muted?: boolean;
    fit: "cover" | "contain";
    placement?: "frame" | "background"; // 沉浸式/360：相框牆面 or 替換背景
    scale: number; x: number; y: number; // x,y -50..50
    blur: number; brightness: number; radius: number;
  };
  effects: EffectSetting[];
  stickers: StickerItem[];
  music?: string; // 音樂庫 track id，"none"=靜音
  interactions?: InteractionPlan; // 買家編排的互動環節（收件人完成才揭曉）
  voiceDataUrl?: string | null; // 語音留言（付費功能，首發免費體驗）
  unlockAt?: string | null; // 倒數開啟解鎖時間 ISO（付費功能）
  cocreation?: { name: string; text: string; photo?: string | null }[]; // 多人共創留言（付費功能）
  decorPack?: boolean; // 專屬空間裝飾包（沉浸版附，付費功能）
  panorama?: { enabled: boolean; mode: "frame" | "scene"; placement: "wall" | "window" | "table"; size: number }; // 360：一般照片進相框，2:1 才當場景
  text: {
    font: string; // fontCatalog id（lib/fonts.ts）
    color: string; stroke: boolean; shadow: boolean;
    size: number; align: "left" | "center" | "right";
    x: number; y: number; // 百分比，文字區塊中心
    style?: string; // 特效文字樣式 id（textStyleCatalog）
    anim?: string; // 文字動畫 id（textAnimCatalog）
    animSpeed?: number; // 動畫速度 10-100
    replayAt?: number; // 預覽重播時間戳
    rich?: RichDoc; // Tiptap 富文字祝福（舊純文字無此欄位，相容）
  };
}

export const effectCatalog: { id: EffectId; name: string }[] = [
  { id: "snow", name: "飄雪" }, { id: "blizzard", name: "暴風雪" },
  { id: "stars", name: "星光閃爍" }, { id: "gold-dust", name: "金色塵光" },
  { id: "confetti", name: "彩色紙花" }, { id: "hearts", name: "愛心飄浮" },
  { id: "bubbles", name: "泡泡" }, { id: "fireflies", name: "螢火蟲" },
  { id: "sakura", name: "櫻花瓣" }, { id: "aurora", name: "極光" },
  { id: "bokeh", name: "散景燈光" }, { id: "fireworks", name: "煙火" },
  { id: "meteor", name: "流星" }, { id: "big-snow", name: "大片雪花" },
  { id: "stardust", name: "星塵漩渦" }, { id: "fairy-lights", name: "彩燈閃爍" },
  { id: "leaves", name: "落葉" }, { id: "rain", name: "雨絲" },
  { id: "notes", name: "音符飄浮" }, { id: "crystal", name: "雪花結晶" },
];

export const textStyleCatalog: { id: string; name: string }[] = [
  { id: "classic", name: "經典" }, { id: "gold-foil", name: "金箔漸層" },
  { id: "neon", name: "霓虹發光" }, { id: "ice", name: "冰晶" },
  { id: "frosting", name: "糖霜描邊" }, { id: "retro", name: "復古海報" },
  { id: "ink", name: "手寫墨跡" }, { id: "rainbow", name: "彩虹漸層" },
  { id: "emboss", name: "陰影立體" },
];

export const textAnimCatalog: { id: string; name: string }[] = [
  { id: "none", name: "無動畫" }, { id: "typewriter", name: "打字機" },
  { id: "fade-chars", name: "逐字浮現" }, { id: "wave", name: "波浪" },
  { id: "twinkle", name: "閃爍" },
];

/** 官方背景素材庫（商品插畫＋場景圖） */
export const officialBackgrounds: { name: string; src: string }[] = [
  { name: "聖誕小屋", src: "/assets/hero.webp" },
  { name: "糯米貓", src: "/assets/card-nuomi-cat.webp" },
  { name: "壽司派對", src: "/assets/card-sushi.webp" },
  { name: "雪夜情書", src: "/assets/card-snow-night.webp" },
  { name: "馴鹿雪橇", src: "/assets/card-reindeer-sleigh.webp" },
  { name: "雪人村莊", src: "/assets/card-snowman-village.webp" },
  { name: "薑餅屋", src: "/assets/card-gingerbread-house.webp" },
  { name: "聖誕工坊", src: "/assets/card-santa-workshop.webp" },
  { name: "企鵝冰湖", src: "/assets/card-penguin-lake.webp" },
  { name: "貓頭鷹冬夜", src: "/assets/card-owl-night.webp" },
  { name: "狐狸雪原", src: "/assets/card-fox-snowfield.webp" },
  { name: "胡桃鉗劇場", src: "/assets/card-nutcracker.webp" },
  { name: "冬日市集", src: "/assets/card-winter-market.webp" },
  { name: "極光小屋", src: "/assets/card-aurora-cabin.webp" },
  { name: "小屋世界", src: "/assets/cabin-world.webp" },
  { name: "冬日房間", src: "/assets/habitat-room.webp" },
  { name: "紅包世界", src: "/assets/card-red-envelope-world.webp" },
  { name: "舞獅迎春", src: "/assets/card-lion-dance.webp" },
  { name: "燈籠夜市", src: "/assets/card-lantern-market.webp" },
  { name: "年夜飯", src: "/assets/card-reunion-dinner.webp" },
  { name: "羊年吉祥物", src: "/assets/card-lamb-mascot.webp" },
  { name: "煙火跨年", src: "/assets/card-newyear-fireworks.webp" },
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
  { type: "sleigh", name: "雪橇" }, { type: "gingerbread-man", name: "薑餅人" },
  { type: "hot-cocoa", name: "熱可可" }, { type: "knit-hat", name: "毛線帽" },
  { type: "mittens", name: "手套" }, { type: "scarf", name: "圍巾" },
  { type: "antlers", name: "麋鹿角" }, { type: "pudding", name: "聖誕布丁" },
  { type: "bell-garland", name: "鈴鐺串" }, { type: "pinecone", name: "松果" },
  { type: "holly", name: "冬青" }, { type: "gift-sack", name: "禮物袋" },
  { type: "snow-globe", name: "雪球" }, { type: "string-lights", name: "燈串" },
  { type: "star-wand", name: "星星棒" }, { type: "candy-wreath", name: "拐杖糖圈" },
  { type: "fu", name: "福字" }, { type: "lantern", name: "燈籠" },
  { type: "red-envelope", name: "紅包" }, { type: "firecrackers", name: "鞭炮" },
  { type: "ingot", name: "元寶" }, { type: "oranges", name: "橘子" },
  { type: "nian-gao", name: "年糕" }, { type: "lion-head", name: "舞獅頭" },
  { type: "couplets", name: "春聯" }, { type: "plum-blossom", name: "梅花" },
  { type: "auspicious-cloud", name: "祥雲" }, { type: "lamb", name: "羊吉祥物" },
];
export const stickerSrc = (type: string) => `/assets/stickers/${type}.png`;

export const defaultDesign = (effectId?: string): CardDesign => ({
  background: { type: "illustration", image: null, fit: "cover", scale: 1, x: 0, y: 0, blur: 0, brightness: 1, radius: 22 },
  effects: [{ id: (effectCatalog.some((e) => e.id === effectId) ? effectId : "snow") as EffectId, density: 50, speed: 50, size: 50 }],
  stickers: [],
  music: "music-box",
  text: { font: "serif", color: "#fdf8ec", stroke: false, shadow: true, size: 100, align: "center", x: 50, y: 82, style: "classic", anim: "none", animSpeed: 50 },
});

export const fontStack = (font: string) => {
  const f = fontById(font);
  if (!f || f.id === "serif") return "'Noto Serif TC','Songti TC',Georgia,serif";
  if (f.id === "sans") return "'Noto Sans TC','PingFang TC',system-ui,sans-serif";
  if (f.id === "hand") return "'DFKai-SB','KaiTi','Noto Serif TC',serif";
  return `'${f.family}','Noto Serif TC','Noto Sans TC',serif`;
};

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
    text: { ...defaultDesign().text, font: pick(["serif", "sans", "chenyu", "iansui", "wenkai"] as const), color: pick(["#fdf8ec", "#e8cf9e", "#ffffff", "#ffd9dc"]) },
  };
}
