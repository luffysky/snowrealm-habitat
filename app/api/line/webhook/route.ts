import { cleanEnv, cleanEnvText } from "@/lib/env";
import { NextRequest, NextResponse } from "next/server";
import { createHmac, timingSafeEqual } from "node:crypto";
import { aiChat, aiConfigured, SUPPORT_KNOWLEDGE } from "@/lib/ai";
import { getDb, ensureSchema } from "@/lib/db";

// LINE Messaging API webhook 骨架：env 未設定時誠實停用（回 503，不假裝）。
// LINE_CHANNEL_SECRET 驗簽；LINE_CHANNEL_ACCESS_TOKEN 回覆訊息。
const SITE = "https://habitat.snowrealm.pet";

function replyFor(text: string): string | null {
  const t = text.trim();
  if (/做卡|賀卡|禮物|聖誕|過年|紅包/.test(t)) {
    return `來做一張會互動的賀卡吧：裝飾聖誕樹、堆雪人、刮刮卡，收件人玩完才看到祝福。\n${SITE}/shop`;
  }
  if (/收藏|寄居所/.test(t)) return `你的收藏與寄居所在這裡：\n${SITE}/collection`;
  if (/企業|公司|整批|尾牙/.test(t)) return `企業整批賀卡 NT$4,800 起，品牌客製＋名單匯入＋開啟報表：\n${SITE}/business`;
  if (/客服|問題|幫助|help/i.test(t)) return `客服信箱 service@snowrealm.pet，或直接在這裡留言，我們人工回覆。`;
  if (/價格|多少錢|費用/.test(t)) return `靜態免費、動態卡 NT$49、互動卡 NT$99、沉浸世界 NT$199。聖誕首發免費體驗，收費待金流開通。\n${SITE}/shop`;
  return null;
}

export async function POST(req: NextRequest) {
  const secret = cleanEnv("LINE_CHANNEL_SECRET");
  const token = cleanEnv("LINE_CHANNEL_ACCESS_TOKEN");
  if (!secret || !token) {
    return NextResponse.json({ error: "line_not_configured" }, { status: 503 });
  }
  const raw = await req.text();
  const signature = req.headers.get("x-line-signature") ?? "";
  const expected = createHmac("sha256", secret).update(raw).digest("base64");
  const a = Buffer.from(signature), b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) {
    return NextResponse.json({ error: "bad_signature" }, { status: 401 });
  }
  const body = JSON.parse(raw || "{}");
  for (const event of body.events ?? []) {
    let text: string | null = null;
    if (event.type === "follow") {
      text = `歡迎來到 SnowRealm 萬物寄居所（@snowrealm.habitat）。\n每一份回憶，都值得擁有一個家。\n\n免費聖誕卡入口：${SITE}/collections/christmas\n企業整批：${SITE}/business`;
    } else if (event.type === "message" && event.message?.type === "text") {
      text = replyFor(event.message.text);
      if (!text && aiConfigured()) {
        const ai = await aiChat(SUPPORT_KNOWLEDGE, String(event.message.text).slice(0, 500));
        if (ai) {
          text = ai.text.replace("[轉真人]", "").trim();
          if (ai.text.includes("[轉真人]")) {
            try {
              const sql = getDb();
              if (sql) {
                await ensureSchema();
                await sql`CREATE TABLE IF NOT EXISTS habitat_support_queue (
                  id BIGSERIAL PRIMARY KEY, question TEXT NOT NULL, channel TEXT NOT NULL DEFAULT 'web',
                  created_at TIMESTAMPTZ NOT NULL DEFAULT now())`;
                await sql`INSERT INTO habitat_support_queue (question, channel)
                  VALUES (${String(event.message.text).slice(0, 500)}, 'line')`;
              }
            } catch { /* ignore */ }
          }
        }
      }
      if (!text) text = "收到你的訊息。做卡：https://habitat.snowrealm.pet/shop ；客服信箱 service@snowrealm.pet，我們人工回覆。";
    }
    if (text && event.replyToken) {
      await fetch("https://api.line.me/v2/bot/message/reply", {
        method: "POST",
        headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
        body: JSON.stringify({ replyToken: event.replyToken, messages: [{ type: "text", text }] }),
      }).catch(() => {});
    }
  }
  return NextResponse.json({ ok: true });
}
