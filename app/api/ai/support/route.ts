import { NextRequest, NextResponse } from "next/server";
import { aiChat, aiConfigured, SUPPORT_KNOWLEDGE } from "@/lib/ai";
import { getDb, ensureSchema } from "@/lib/db";

// 網站 AI 客服：知識庫回答，不亂編；答不了轉真人並記錄待回覆。
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const question = String(body?.question ?? "").slice(0, 500);
  if (!question) return NextResponse.json({ error: "bad_request" }, { status: 400 });
  if (!aiConfigured()) {
    return NextResponse.json({
      answer: "AI 客服尚未設定。常見問題：定價靜態免費、動態 NT$49、互動 NT$99、沉浸 NT$199，聖誕首發免費體驗。其他問題請寄 service@snowrealm.pet，我們人工回覆。",
      source: "fallback",
    });
  }
  const result = await aiChat(SUPPORT_KNOWLEDGE, question);
  if (!result) {
    return NextResponse.json({ answer: "AI 暫時無回應，請寄 service@snowrealm.pet，我們人工回覆。", source: "fallback" });
  }
  const handoff = result.text.includes("[轉真人]");
  if (handoff) {
    try {
      const sql = getDb();
      if (sql) {
        await ensureSchema();
        await sql`CREATE TABLE IF NOT EXISTS habitat_support_queue (
          id BIGSERIAL PRIMARY KEY, question TEXT NOT NULL, channel TEXT NOT NULL DEFAULT 'web',
          created_at TIMESTAMPTZ NOT NULL DEFAULT now())`;
        await sql`INSERT INTO habitat_support_queue (question, channel) VALUES (${question}, 'web')`;
      }
    } catch { /* 記錄失敗不影響回覆 */ }
  }
  return NextResponse.json({ answer: result.text.replace("[轉真人]", "").trim(), source: result.provider, handoff });
}
