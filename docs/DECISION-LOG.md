# 決策紀錄

## 2026-12-21 全面重建（rebuild/habitat-v2）
- 使用者正式授權從零重構；舊 v0.9 原型移至 legacy/v0.9/ 保留，不刪 Git 歷史、不動 main 與正式部署。
- repo 內查無 MASTER SPEC / CARDS SPEC / TODO / HANDOVER / ASSET-MANIFEST / DECISION-LOG 原始文件，
  本次依使用者提供的產品構想說明重建，文件由本分支重新建立。
- 架構：Next.js 15 App Router + TypeScript + Anime.js 4 + Canvas 粒子 + Lucide icons，Vercel 部署。
  不用 Three.js：首發場景以高品質分層插畫 2.5D 互動即可，真 3D 需求出現再評估。
- 資料層：Neon PostgreSQL adapter（@neondatabase/serverless），DATABASE_URL 存在才啟用；
  伺服器只存禮物登記與雜湊，不存祝福內容與領取碼明碼。
- 禮物存取控制：AES-GCM 加密 payload（PBKDF2 領取碼衍生金鑰，120k iterations）放 URL fragment，
  領取碼另行傳送、不進 URL；雲端登記啟用後再加伺服器撤銷/領取驗證。
- 商業：聖誕四款免費首發走通完整路線；精品款不寫死價格，登記意願（真儲存），不假結帳。
- 美術：6 張原創 AI 插畫（見 ASSET-MANIFEST.md），WebP 入庫；禁止幾何 SVG 拼湊正式美術、emoji icon。
- 語系：主要 UI 五語系（繁中台灣用詞/簡中大陸用詞/英/日/韓），商品內容先繁中，逐步翻譯。
- /admin 本階段不做，不放假入口。
