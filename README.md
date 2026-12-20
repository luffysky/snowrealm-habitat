# SnowRealm Habitat × SnowRealm Cards

萬物寄居所：讓每一份心意，都有可以永久珍藏的位置。
送給重要的人，不只是一張賀卡，而是一個世界。

## 開發
```bash
npm install
npm run dev     # 本機開發
npm test        # 禮物加密/權限單元測試
npm run build   # production build
```

## 環境變數
- `DATABASE_URL`（選填）：Neon PostgreSQL 連線字串。設定後啟用禮物雲端登記/領取驗證/撤銷與意願入庫；
  未設定時禮物以加密連結＋領取碼運作，API 誠實回報 `cloud:false`。不要把 secret commit 進 repo。

## 結構
- `app/` 路由：Landing、shop、cards、collections/christmas、product、studio、experience、gift、habitat、collection、account、api
- `components/` 體驗引擎（靜態/動態/沉浸世界）、工作室、禮物開啟、個人空間
- `lib/` 商品資料、五語系、禮物加密、Neon adapter、本機收藏
- `public/assets/` 原創插畫（見 docs/ASSET-MANIFEST.md）
- `legacy/v0.9/` 舊原型保留
- 狀態與未完成清單見 PROJECT-STATUS.md，決策見 docs/DECISION-LOG.md
