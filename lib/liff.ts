"use client";
import { cleanEnv, cleanEnvText } from "@/lib/env";
// LINE LIFF 整合：NEXT_PUBLIC_LIFF_ID 未設定時誠實停用，非 LINE 環境不壞。
export const liffId = cleanEnv("NEXT_PUBLIC_LIFF_ID") ?? "";
export const liffEnabled = Boolean(liffId);

let initPromise: Promise<any | null> | null = null;
export async function initLiff(): Promise<any | null> {
  if (!liffEnabled || typeof window === "undefined") return null;
  if (!initPromise) {
    initPromise = (async () => {
      try {
        const liff = (await import("@line/liff")).default;
        await liff.init({ liffId });
        return liff;
      } catch { return null; }
    })();
  }
  return initPromise;
}

export async function isInLine(): Promise<boolean> {
  const liff = await initLiff();
  return Boolean(liff?.isInClient?.());
}

/** LINE 內分享給好友（shareTargetPicker）；非 LINE 或未啟用回 false */
export async function shareToLineFriends(text: string): Promise<boolean> {
  const liff = await initLiff();
  if (!liff?.isInClient?.() || !liff.isApiAvailable?.("shareTargetPicker")) return false;
  try {
    const result = await liff.shareTargetPicker([{ type: "text", text }]);
    return Boolean(result);
  } catch { return false; }
}

/** LINE 登入取得 profile（可選綁會員）；未登入時導向 LINE 登入 */
export async function getLineProfile(): Promise<{ userId: string; displayName: string; pictureUrl?: string } | null> {
  const liff = await initLiff();
  if (!liff) return null;
  try {
    if (!liff.isLoggedIn()) { liff.login(); return null; }
    const profile = await liff.getProfile();
    return { userId: profile.userId, displayName: profile.displayName, pictureUrl: profile.pictureUrl };
  } catch { return null; }
}

/** LIFF 分享 Flex 卡片訊息（插畫/給誰/開啟按鈕；領取碼不進卡） */
export async function shareGiftFlexToLine(opts: {
  link: string; recipient: string; productName: string; imageUrl: string;
}): Promise<boolean> {
  const liff = await initLiff();
  if (!liff?.isInClient?.() || !liff.isApiAvailable?.("shareTargetPicker")) return false;
  try {
    const result = await liff.shareTargetPicker([{
      type: "flex",
      altText: `你收到一份專屬禮物：${opts.productName}`,
      contents: {
        type: "bubble",
        hero: { type: "image", url: opts.imageUrl, size: "full", aspectRatio: "4:3", aspectMode: "cover" },
        body: {
          type: "box", layout: "vertical", spacing: "sm",
          contents: [
            { type: "text", text: "SnowRealm 萬物寄居所", size: "xs", color: "#8a6420" },
            { type: "text", text: `給 ${opts.recipient} 的禮物`, weight: "bold", size: "xl", color: "#24443a" },
            { type: "text", text: `${opts.productName}・完成互動環節，揭曉祝福。開啟需要領取碼，寄件人會另外傳給你。`, wrap: true, size: "sm", color: "#46524a" },
          ],
        },
        footer: {
          type: "box", layout: "vertical",
          contents: [{
            type: "button", style: "primary", color: "#24443a",
            action: { type: "uri", label: "開啟禮物", uri: opts.link },
          }],
        },
      },
    }]);
    return Boolean(result);
  } catch { return false; }
}
