export type ExperienceKind = "static" | "dynamic" | "world";

export interface Product {
  slug: string;
  name: string;
  series: string;
  kind: ExperienceKind;
  kindLabel: string;
  image: string;
  tagline: string;
  description: string;
  features: string[];
  /** free = 聖誕首發免費領取；intent = 精品款，價格確認中，登記意願 */
  access: "free" | "intent";
  occasion: string;
}

export const products: Product[] = [
  {
    slug: "nuomi-cat-christmas",
    name: "糯米貓的聖誕禮物",
    series: "SnowRealm Cards",
    kind: "static",
    kindLabel: "精緻靜態賀卡",
    image: "/assets/card-nuomi-cat.webp",
    tagline: "圓滾滾的糯米，抱著禮物等你回家。",
    description:
      "原創插畫靜態賀卡。填上收件人與祝福，即時預覽，下載高清 PNG 傳給重要的人，也可以建立專屬禮物連結，用領取碼私人開啟。",
    features: ["原創插畫卡面", "收件人與祝福客製", "高清 PNG 下載", "專屬禮物連結＋領取碼"],
    access: "free",
    occasion: "聖誕限定",
  },
  {
    slug: "sushi-christmas",
    name: "壽司聖誕派對",
    series: "SnowRealm Cards",
    kind: "static",
    kindLabel: "精緻靜態賀卡",
    image: "/assets/card-sushi.webp",
    tagline: "鮭魚與玉子燒一起過聖誕，熱鬧又療癒。",
    description:
      "壽司角色們圍著小聖誕樹的原創插畫賀卡。適合傳給朋友、同事與家人，客製祝福後下載或以私人連結贈送。",
    features: ["原創插畫卡面", "收件人與祝福客製", "高清 PNG 下載", "專屬禮物連結＋領取碼"],
    access: "free",
    occasion: "聖誕限定",
  },
  {
    slug: "snow-night-letter",
    name: "雪夜情書",
    series: "SnowRealm Cards",
    kind: "dynamic",
    kindLabel: "動態互動賀卡",
    image: "/assets/card-snow-night.webp",
    tagline: "拆開緞帶，雪落下來，話慢慢浮現。",
    description:
      "Anime.js 動態賀卡：信封開啟、緞帶拆解、卡片展開、Canvas 飄雪、文字逐句浮現，附原創音樂開關。為情侶與遠方的人而作。",
    features: ["信封與緞帶動畫", "飄雪粒子效果", "文字逐句浮現", "原創音樂開關", "專屬禮物連結＋領取碼"],
    access: "free",
    occasion: "聖誕限定",
  },
  {
    slug: "christmas-cabin-world",
    name: "聖誕夜的小屋",
    series: "SnowRealm Habitat",
    kind: "world",
    kindLabel: "沉浸式互動世界",
    image: "/assets/cabin-world.webp",
    tagline: "不只是一張卡，是一間可以走進去的小屋。",
    description:
      "完整的聖誕沉浸場景：點亮聖誕樹、看窗外雪景、打開藏著祝福的禮物盒、閱讀寄件人的信。收下後收藏進自己的萬物寄居所，節日過後也能再回來。",
    features: ["可互動聖誕場景", "點亮聖誕樹", "禮物盒藏祝福", "專屬信件", "收藏進萬物寄居所"],
    access: "free",
    occasion: "聖誕限定",
  },
  {
    slug: "habitat-room-deluxe",
    name: "寄居所・冬日房間",
    series: "SnowRealm Habitat",
    kind: "world",
    kindLabel: "私人空間升級",
    image: "/assets/habitat-room.webp",
    tagline: "把收到的每一份心意，陳列在自己的房間裡。",
    description:
      "精品私人空間：收藏架、照片牆與窗邊的貓。首發價格確認中，先登記意願，開放時優先通知；登記不會收費。",
    features: ["私人收藏房間", "照片與回憶牆", "節慶場景變化", "優先開放通知"],
    access: "intent",
    occasion: "即將開放",
  },
];

export const getProduct = (slug: string) => products.find((p) => p.slug === slug);

export const presetMessages = [
  "聖誕快樂。今年謝謝你一直在，明年也請多多指教。",
  "天氣冷了，記得把自己照顧好。這份祝福先寄放在這裡，想我的時候就打開。",
  "願你的聖誕有熱可可、有笑聲，還有想見的人都在身邊。",
  "不只聖誕快樂，是每一天都快樂。這是我今年最想送你的話。",
];
