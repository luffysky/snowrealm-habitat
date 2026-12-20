"use client";
import { createContext, useContext, useEffect, useState, ReactNode } from "react";

export type Lang = "zh-TW" | "zh-CN" | "en" | "ja" | "ko";
export const langLabels: Record<Lang, string> = {
  "zh-TW": "繁體中文", "zh-CN": "简体中文", en: "English", ja: "日本語", ko: "한국어",
};

const dict = {
  "zh-TW": { business: "企業版", shop: "商城", cards: "電子賀卡", christmas: "聖誕限定", newYear: "過年限定", exploreNewYear: "探索過年限定・羊年", habitat: "我的寄居所", collection: "我的收藏", account: "會員中心", login: "登入 / 註冊", heroTag: "萬物寄居所", heroTitle: "每一份回憶，都值得擁有一個家。", heroSub: "送給重要的人，不只是一張賀卡，而是一個世界。", startGift: "開始送禮", explore: "探索聖誕限定", freeLaunch: "聖誕首發・免費領取", make: "客製這份禮物", preview: "體驗預覽", collect: "收藏進寄居所", collected: "已收藏", openGift: "開啟禮物", claimCode: "領取碼", myHabitat: "我的萬物寄居所" },
  "zh-CN": { business: "企业版", shop: "商城", cards: "电子贺卡", christmas: "圣诞限定", newYear: "春节限定", exploreNewYear: "探索春节限定・羊年", habitat: "我的寄居所", collection: "我的收藏", account: "会员中心", login: "登录 / 注册", heroTag: "万物寄居所", heroTitle: "每一份回忆，都值得拥有一个家。", heroSub: "送给重要的人，不只是一张贺卡，而是一个世界。", startGift: "开始送礼", explore: "探索圣诞限定", freeLaunch: "圣诞首发・免费领取", make: "定制这份礼物", preview: "体验预览", collect: "收藏进寄居所", collected: "已收藏", openGift: "开启礼物", claimCode: "领取码", myHabitat: "我的万物寄居所" },
  en: { business: "Business", shop: "Shop", cards: "Cards", christmas: "Christmas", newYear: "Lunar New Year", exploreNewYear: "Explore Lunar New Year", habitat: "My Habitat", collection: "Collection", account: "Account", login: "Log in / Sign up", heroTag: "SnowRealm Habitat", heroTitle: "Every memory deserves a home.", heroSub: "Give someone you love not just a card, but a world.", startGift: "Send a gift", explore: "Explore Christmas", freeLaunch: "Christmas launch · Free", make: "Personalize this gift", preview: "Preview experience", collect: "Collect to Habitat", collected: "Collected", openGift: "Open gift", claimCode: "Claim code", myHabitat: "My Habitat" },
  ja: { business: "法人向け", shop: "ショップ", cards: "カード", christmas: "クリスマス限定", newYear: "春節限定", exploreNewYear: "春節限定を見る", habitat: "マイハビタット", collection: "コレクション", account: "アカウント", login: "ログイン / 登録", heroTag: "万物の寄居所", heroTitle: "すべての思い出に、帰る場所を。", heroSub: "大切な人へ、カードではなく世界を贈ろう。", startGift: "ギフトを作る", explore: "クリスマス限定を見る", freeLaunch: "クリスマス発売・無料", make: "このギフトをカスタマイズ", preview: "体験プレビュー", collect: "ハビタットに収蔵", collected: "収蔵済み", openGift: "ギフトを開く", claimCode: "受け取りコード", myHabitat: "マイハビタット" },
  ko: { business: "기업용", shop: "상점", cards: "카드", christmas: "크리스마스 한정", newYear: "설날 한정", exploreNewYear: "설날 한정 보기", habitat: "나의 서식지", collection: "내 컬렉션", account: "계정", login: "로그인 / 가입", heroTag: "만물 서식지", heroTitle: "모든 추억에는 집이 필요합니다.", heroSub: "소중한 사람에게 카드가 아닌 세계를 선물하세요.", startGift: "선물 만들기", explore: "크리스마스 한정 보기", freeLaunch: "크리스마스 출시・무료", make: "이 선물 맞춤 제작", preview: "체험 미리보기", collect: "서식지에 보관", collected: "보관됨", openGift: "선물 열기", claimCode: "수령 코드", myHabitat: "나의 만물 서식지" },
} as const;

export type DictKey = keyof (typeof dict)["zh-TW"];
const Ctx = createContext<{ lang: Lang; setLang: (l: Lang) => void; t: (k: DictKey) => string }>({
  lang: "zh-TW", setLang: () => {}, t: (k) => dict["zh-TW"][k],
});

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>("zh-TW");
  useEffect(() => {
    const saved = localStorage.getItem("habitat-lang") as Lang | null;
    if (saved && saved in dict) setLangState(saved);
  }, []);
  const setLang = (l: Lang) => { setLangState(l); localStorage.setItem("habitat-lang", l); document.documentElement.lang = l; };
  return <Ctx.Provider value={{ lang, setLang, t: (k) => dict[lang][k] }}>{children}</Ctx.Provider>;
}
export const useLang = () => useContext(Ctx);
