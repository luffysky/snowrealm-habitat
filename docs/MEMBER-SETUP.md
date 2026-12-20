# 會員系統啟用步驟（需要使用者本人操作的部分）

程式已完成：Better Auth（Email 魔法連結 + Passkey + Google OAuth）、
同意紀錄、資料匯出、刪除帳號、session 管理、法規四頁。
未配置下列環境變數前，會員系統誠實顯示「尚未啟用」，訪客功能不受影響。

## 1. 資料庫：Vercel 專案內建 Neon（使用者指定）
1. Vercel 後台 → 專案 `snowrealm-habitat` → Storage → Create Database → Neon（Postgres）
2. 連接到專案，環境全選（Production / Preview / Development），
   Vercel 會自動注入 `DATABASE_URL` 到全部環境。不要另開外部 Neon 帳號。
3. 本機拉取環境變數後執行一次 migration（建立 Better Auth 表）：
   `npx @better-auth/cli migrate`
   自有表（同意/同步/稽核/刪除請求）會在首次使用時自動建立，或執行 db/schema.sql。

## 2. 必要環境變數（Vercel → Settings → Environment Variables）
- `BETTER_AUTH_SECRET`：隨機長字串（`openssl rand -base64 32`），三個環境都設
- `BETTER_AUTH_URL`：正式網址，如 https://<正式網域>（Preview 可先用 preview 網址）

## 3. Email 魔法連結寄信（Resend，使用者指定）
1. Resend 網域 snowrealm.pet 已 Verified（2026-12-21）
2. API Key（名 snowrealm-habitat）由使用者貼入 Vercel 環境變數 `RESEND_API_KEY`（三個環境）
3. 寄件人預設 `SnowRealm Habitat <service@snowrealm.pet>`，可用 `RESEND_FROM` 覆寫
未設定時魔法連結停用，Passkey/Google 不受影響。

## 4. Google OAuth（已建立，2026-12-21）
- Google Cloud 專案：SnowRealm Habitat；Better Auth callback 路徑即
  `/api/auth/callback/google`，已設 redirect URI：
  `https://snowrealm-habitat.vercel.app/api/auth/callback/google` 與 localhost:3000 同路徑
- 把 Client ID / Secret 設為 Vercel 環境變數 `GOOGLE_CLIENT_ID`、`GOOGLE_CLIENT_SECRET`
- 注意：OAuth consent screen 目前是測試狀態，只有測試使用者能登入；
  正式開放前須在 Google Cloud 發布 consent screen，或先加入測試使用者名單

## 安全設計
- 不存密碼；魔法連結 10 分鐘一次性；登入 rate limit；session httpOnly cookie、30 天過期、可撤銷
- 禮物領取碼加密與帳號解耦：帳號被盜不能解開禮物
- 收藏同步只存使用者端加密內容；稽核 log 不含明文
- 刪除帳號：清帳號/session/passkey/同意/同步/稽核，並對雲端密文發刪除請求
