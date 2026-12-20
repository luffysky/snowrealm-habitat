import { NextRequest, NextResponse } from "next/server";
import { aiChat, aiConfigured } from "@/lib/ai";
import { products } from "@/lib/products";

// AI 設計助手：一句需求 → 推薦商品+特效+貼紙+環節（JSON）。未設定用規則推薦。
const EFFECTS = ["snow", "stars", "gold-dust", "confetti", "hearts", "aurora", "bokeh", "fireworks", "sakura", "fireflies"];
const STICKERS = ["tree", "gift", "nuomi-cat", "star", "bell", "heart", "lantern", "fu", "lamb", "ingot", "snowman", "candle"];
const STEPS = ["decorate", "snowman", "light-up", "gift-box", "scratch", "find-hidden", "quiz", "catch-gifts", "memory-match"];

function ruleBased(need: string) {
  const isNewYear = /過年|春節|紅包|長輩|爸媽|爺爺|奶奶/.test(need);
  const isLover = /女友|男友|老婆|老公|情人|喜歡/.test(need);
  const product = isNewYear ? "red-envelope-world" : isLover ? "snow-night-letter" : "christmas-cabin-world";
  return {
    productSlug: product,
    effects: isNewYear ? ["fireworks", "gold-dust"] : isLover ? ["stars", "hearts"] : ["snow", "gold-dust"],
    stickers: isNewYear ? ["lantern", "fu", "lamb"] : ["tree", "gift", "nuomi-cat"],
    steps: isNewYear ? ["scratch", "light-up", "gift-box"] : ["decorate", "snowman", "gift-box"],
    reason: isNewYear ? "過年氛圍：紅包世界＋煙火金塵＋刮刮卡開運。" : isLover ? "浪漫氛圍：雪夜情書＋星光愛心。" : "聖誕旗艦：小屋世界＋裝飾樹與堆雪人。",
    source: "rule",
  };
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const need = String(body?.need ?? "").slice(0, 200);
  if (!need) return NextResponse.json({ error: "bad_request" }, { status: 400 });
  if (!aiConfigured()) return NextResponse.json({ ...ruleBased(need), note: "AI 尚未設定，先用規則推薦。" });
  const slugs = products.map((p) => p.slug).join(",");
  const result = await aiChat(
    `你是賀卡設計助手。只輸出 JSON，不要其他文字。格式：{"productSlug":"...","effects":["..."],"stickers":["..."],"steps":["..."],"reason":"一句話理由"}。productSlug 只能從 ${slugs} 選；effects 從 ${EFFECTS.join(",")} 選 2 個；stickers 從 ${STICKERS.join(",")} 選 3 個；steps 從 ${STEPS.join(",")} 選 3 個。`,
    need,
  );
  if (!result) return NextResponse.json({ ...ruleBased(need), note: "AI 暫時無回應，先用規則推薦。" });
  try {
    const json = JSON.parse(result.text.replace(/```json|```/g, "").trim());
    const valid = {
      productSlug: products.some((p) => p.slug === json.productSlug) ? json.productSlug : "christmas-cabin-world",
      effects: (json.effects ?? []).filter((e: string) => EFFECTS.includes(e)).slice(0, 2),
      stickers: (json.stickers ?? []).filter((s: string) => STICKERS.includes(s)).slice(0, 3),
      steps: (json.steps ?? []).filter((s: string) => STEPS.includes(s)).slice(0, 3),
      reason: String(json.reason ?? "").slice(0, 120),
      source: result.provider,
    };
    if (!valid.effects.length || !valid.steps.length) throw new Error("invalid");
    return NextResponse.json(valid);
  } catch {
    return NextResponse.json({ ...ruleBased(need), note: "AI 回覆格式異常，先用規則推薦。" });
  }
}
