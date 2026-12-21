import { cleanEnv, cleanEnvText } from "@/lib/env";
// LINE OA 推播（Messaging API）：env 未設定誠實停用。推播克制：只推開啟/回覆事件。
export async function linePush(userId: string, text: string): Promise<boolean> {
  const token = cleanEnv("LINE_CHANNEL_ACCESS_TOKEN");
  if (!token || !userId) return false;
  try {
    const res = await fetch("https://api.line.me/v2/bot/message/push", {
      method: "POST",
      headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
      body: JSON.stringify({ to: userId, messages: [{ type: "text", text }] }),
    });
    return res.ok;
  } catch { return false; }
}
