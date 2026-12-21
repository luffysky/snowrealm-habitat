import { cleanEnv, cleanEnvText } from "@/lib/env";
// AI 備援鏈：智譜 → Gemini → Groq。env 未設定誠實停用（回 null，呼叫端用模板/關鍵字）。
// 隱私：禮物明文不進 AI，只送使用者同意的輸入；客服對話不訓練（各家 API 條款為準）。
interface Provider { name: string; key?: string; call: (key: string, system: string, user: string) => Promise<string | null> }

const providers: Provider[] = [
  {
    name: "zhipu", key: cleanEnv("ZHIPU_API_KEY"),
    call: async (key, system, user) => {
      const res = await fetch("https://open.bigmodel.cn/api/paas/v4/chat/completions", {
        method: "POST", headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
        body: JSON.stringify({ model: cleanEnv("ZHIPU_MODEL") ?? "glm-4-flash", messages: [{ role: "system", content: system }, { role: "user", content: user }] }),
      });
      if (!res.ok) return null;
      const d = await res.json();
      return d.choices?.[0]?.message?.content ?? null;
    },
  },
  {
    name: "gemini", key: cleanEnv("GEMINI_API_KEY"),
    call: async (key, system, user) => {
      const model = cleanEnv("GEMINI_MODEL") ?? "gemini-2.0-flash";
      const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${key}`, {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ systemInstruction: { parts: [{ text: system }] }, contents: [{ parts: [{ text: user }] }] }),
      });
      if (!res.ok) return null;
      const d = await res.json();
      return d.candidates?.[0]?.content?.parts?.map((p: any) => p.text).join("") ?? null;
    },
  },
  {
    name: "groq", key: cleanEnv("GROQ_API_KEY"),
    call: async (key, system, user) => {
      const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
        method: "POST", headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
        body: JSON.stringify({ model: cleanEnv("GROQ_MODEL") ?? "llama-3.3-70b-versatile", messages: [{ role: "system", content: system }, { role: "user", content: user }] }),
      });
      if (!res.ok) return null;
      const d = await res.json();
      return d.choices?.[0]?.message?.content ?? null;
    },
  },
];

export const aiConfigured = () => providers.some((p) => p.key);

export async function aiChat(system: string, user: string): Promise<{ text: string; provider: string } | null> {
  for (const p of providers) {
    if (!p.key) continue;
    try {
      const text = await Promise.race([
        p.call(p.key, system, user),
        new Promise<null>((r) => setTimeout(() => r(null), 20000)),
      ]);
      if (text) return { text: text.trim(), provider: p.name };
    } catch { /* 試下一家 */ }
  }
  return null;
}

export const SUPPORT_KNOWLEDGE = `你是 SnowRealm 萬物寄居所的客服助理。只依下列事實回答，不要編造價格、承諾或功能：
- 產品：互動電子賀卡與沉浸禮物世界。收件人完成互動環節（裝飾聖誕樹、堆雪人、刮刮卡、問答、小遊戲等14種）才揭曉祝福。
- 定價：靜態免費、動態卡 NT$49、互動卡 NT$99、沉浸世界 NT$199、企業客製 NT$4,800 起。聖誕首發免費體驗，收費待金流開通，目前不收費。
- 贈送：專屬連結＋領取碼分開傳；領取碼不進網址與信件。支援排程 email 寄送、倒數開啟、已開啟通知。
- 隱私：祝福與媒體瀏覽器端加密，伺服器只存密文；本機媒體不上傳；只記錄開啟事件不追蹤裝置。
- 企業版：整批賀卡、品牌客製、名單匯入、開啟報表，詢價人工回覆。
- AR 紅包是無真錢原型，不保管資金。
- 客服信箱 service@snowrealm.pet。
答不了或涉及退款、帳號、個資請求時，請使用者寄信客服，並在回覆最後加上「[轉真人]」。回答簡短、繁體中文、台灣用詞。`;
