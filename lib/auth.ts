import { cleanEnv, cleanEnvText } from "@/lib/env";
import { betterAuth } from "better-auth";
import { magicLink } from "better-auth/plugins";
import { passkey } from "@better-auth/passkey";
import { memoryAdapter } from "better-auth/adapters/memory";
import { Pool } from "pg";
import { writeFileSync } from "node:fs";

// 會員系統（Better Auth）：Email 魔法連結 + Passkey + Google OAuth。
// 不自己存密碼；session 為 httpOnly cookie。
// DATABASE_URL 由 Vercel 專案 snowrealm-habitat 的 Storage/Neon 整合注入全部環境，
// 不另開外部 Neon 帳號。未配置時 authConfigured=false，UI 誠實顯示未啟用。
// AUTH_TEST_MODE=1 時用記憶體 adapter + 本機擷取魔法連結，僅供本機 E2E 測試替身。

export const authTestMode = cleanEnv("AUTH_TEST_MODE") === "1";
export const smtpConfigured = Boolean(cleanEnv("RESEND_API_KEY")); // 寄信服務：Resend
export const googleConfigured = Boolean(cleanEnv("GOOGLE_CLIENT_ID") && cleanEnv("GOOGLE_CLIENT_SECRET"));
export const authConfigured = authTestMode || Boolean(cleanEnv("DATABASE_URL") && cleanEnv("BETTER_AUTH_SECRET"));

const baseURL = cleanEnv("BETTER_AUTH_URL") || "http://localhost:3000";
const rpID = (() => { try { return new URL(baseURL).hostname; } catch { return "localhost"; } })();

async function sendMagicLinkEmail(email: string, url: string) {
  if (authTestMode) {
    // 測試替身：把連結寫到本機檔案供 E2E 讀取，正式環境永遠不走這條。
    writeFileSync("/tmp/habitat-magic-link.txt", url);
    return;
  }
  if (!smtpConfigured) throw new Error("RESEND_API_KEY not configured");
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${cleanEnv("RESEND_API_KEY")}`, "content-type": "application/json" },
    body: JSON.stringify({
      from: cleanEnvText("RESEND_FROM") || "SnowRealm Habitat <service@snowrealm.pet>",
      to: [email],
      subject: "SnowRealm Habitat 登入連結（10 分鐘內有效）",
      text: `點此登入 SnowRealm Habitat 萬物寄居所：\n${url}\n\n連結 10 分鐘內有效且只能用一次。若不是你本人操作，請忽略這封信。`,
    }),
  });
  if (!res.ok) throw new Error(`Resend send failed: ${res.status}`);
}

const memoryDb: Record<string, unknown[]> = { user: [], session: [], account: [], verification: [], passkey: [] };

export const auth = betterAuth({
  appName: "SnowRealm Habitat",
  baseURL,
  secret: cleanEnv("BETTER_AUTH_SECRET") || (authTestMode ? "test-mode-secret-not-for-production" : undefined),
  database: authTestMode
    ? memoryAdapter(memoryDb)
    : new Pool({ connectionString: cleanEnv("DATABASE_URL") || "postgres://invalid" }),
  emailAndPassword: { enabled: false }, // 不存密碼
  // 明確信任正式網域與 vercel.app，callback 一律回同一環境完成登入
  trustedOrigins: ["https://habitat.snowrealm.pet", "https://snowrealm-habitat.vercel.app"],
  advanced: {
    // cookie 跨子網域共享（habitat 與其他 snowrealm.pet 子站同一 session），
    // SameSite=Lax 讓 Google OAuth 頂層導回時帶得回 cookie
    crossSubDomainCookies: { enabled: true, domain: ".snowrealm.pet" },
    defaultCookieAttributes: { sameSite: "lax", secure: true, httpOnly: true },
  },
  socialProviders: googleConfigured
    ? { google: {
        clientId: cleanEnv("GOOGLE_CLIENT_ID")!, clientSecret: cleanEnv("GOOGLE_CLIENT_SECRET")!,
        // 每次明確選帳號，避免用到瀏覽器預設的另一個 Google 帳號
        prompt: "select_account",
      } }
    : {},
  session: {
    expiresIn: 60 * 60 * 24 * 30, // 30 天
    updateAge: 60 * 60 * 24,
    cookieCache: { enabled: false },
  },
  rateLimit: { enabled: true, window: 60, max: 30 },
  user: {
    deleteUser: { enabled: true },
  },
  plugins: [
    magicLink({
      expiresIn: 60 * 10, // 10 分鐘短效、一次性（Better Auth 原子消費 token）
      rateLimit: { window: 60, max: 5 },
      sendMagicLink: async ({ email, url }) => { await sendMagicLinkEmail(email, url); },
    }),
    passkey({ rpID, rpName: "SnowRealm Habitat" }),
  ],
});

// 首次 auth 請求時自動建表（等同 `better-auth migrate`），免手動跑 CLI。
// 已建表時 getMigrations 回空計畫，重跑無副作用；失敗不快取，下次請求重試。
let migrationPromise: Promise<void> | null = null;
export function ensureAuthTables(): Promise<void> {
  if (authTestMode || !authConfigured) return Promise.resolve();
  migrationPromise ??= (async () => {
    const { getMigrations } = await import("better-auth/db/migration");
    const { runMigrations } = await getMigrations(auth.options);
    await runMigrations();
  })().catch((err) => {
    migrationPromise = null;
    throw err;
  });
  return migrationPromise;
}
