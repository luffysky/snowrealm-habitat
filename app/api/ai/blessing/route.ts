import { NextRequest, NextResponse } from "next/server";
import { aiChat, aiConfigured } from "@/lib/ai";

// AI 祝福：關係/語氣/場合生成 3 句。AI 未設定用模板（誠實標示）。
const templates: Record<string, string[]> = {
  default: [
    "願這個冬天，有人陪你把日子過成節日。聖誕快樂。",
    "把祝福藏進小小的世界裡，等你慢慢打開。新年快樂。",
    "謝謝你一直在。願新的一年，福氣與你同行。",
  ],
};
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const relation = String(body?.relation ?? "朋友").slice(0, 20);
  const tone = String(body?.tone ?? "溫暖").slice(0, 20);
  const occasion = String(body?.occasion ?? "聖誕節").slice(0, 20);
  const recipient = String(body?.recipient ?? "").slice(0, 20);
  if (!aiConfigured()) {
    return NextResponse.json({ lines: templates.default, source: "template", note: "AI 尚未設定，先提供模板祝福。" });
  }
  const result = await aiChat(
    "你是祝福文案寫手。用繁體中文台灣用詞，寫 3 句不同祝福，每句一行，不要編號、不要引號、每句 40 字內。只輸出 3 行。",
    `關係：${relation}；語氣：${tone}；場合：${occasion}${recipient ? `；收件人：${recipient}` : ""}`,
  );
  if (!result) return NextResponse.json({ lines: templates.default, source: "template", note: "AI 暫時無回應，先提供模板祝福。" });
  const lines = result.text.split("\n").map((s) => s.trim()).filter(Boolean).slice(0, 3);
  return NextResponse.json({ lines: lines.length ? lines : templates.default, source: result.provider });
}
