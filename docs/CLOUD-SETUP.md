# 加密雲端傳送（模式 C）設定

已完成（2026-12-20）：Cloudflare 私有 R2 bucket `snowrealm-habitat-gifts`（APAC、Standard、未開公開存取），
密文長期保留至寄件人撤銷/刪除，不自動到期刪除（原 30 天 lifecycle 規則已移除並驗證）。
物件 key 為 `gifts/<giftId>.bin`，只存瀏覽器端 AES-GCM 加密的密文，伺服器看不到明文。

## 尚缺：R2 S3 API token（需帳號持有人在 dashboard 建立）
Cloudflare API 無建 token 端點，請依下列步驟建立，不要把密鑰貼到 chat 或 commit 進 repo：

1. 登入 Cloudflare Dashboard → 左側 **R2** → **Manage API tokens**（管理 API 權杖）。
2. **Create API token** → 權限選 **Object Read & Write**。
3. 範圍限定 bucket：**Apply to specific buckets only** → 選 `snowrealm-habitat-gifts`。
4. 建立後複製 **Access Key ID** 與 **Secret Access Key**（只顯示一次）。

## Vercel 環境變數
Vercel 專案 `snowrealm-habitat` → Settings → Environment Variables，新增（Production + Preview）：
- `R2_ACCOUNT_ID` = Cloudflare account id
- `R2_BUCKET` = `snowrealm-habitat-gifts`（可省略，程式預設此值）
- `R2_ACCESS_KEY_ID` = 上一步的 Access Key ID
- `R2_SECRET_ACCESS_KEY` = 上一步的 Secret Access Key
- `DATABASE_URL` = Neon PostgreSQL 連線字串（禮物 metadata/狀態/到期）

設定後重新部署，`/api/cloud-gifts` GET 回 `configured:true`，Studio 的加密雲端傳送模式自動啟用並成為預設。
憑證未配置時 UI 誠實停用雲端模式，保留本機匯出與加密連結內嵌模式。

## 參數
- 密文不自動刪除；`HABITAT_CLOUD_MAX_GIFTS_PER_DAY`（預設 50）：數量上限參數。
- `HABITAT_CLOUD_MAX_BYTES`（預設 25MB）：單份密文上限。
