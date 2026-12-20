# SnowRealm Habitat × Cards — 專案狀態

更新：2026-12-21（rebuild/habitat-v2 分支）

## 定位
- SnowRealm Habitat（萬物寄居所）：長期私人數位世界平台。
- SnowRealm Cards：電子賀卡商品入口。
- 核心概念：萬物皆可擁有自己的數位寄居所；送給重要的人，不只是一張賀卡，而是一個世界。

## 本階段已完成（聖誕首發路線）
- 品牌 Landing Page（Hero、概念、聖誕限定、Cards 三層體驗、私人寄居所、實體×數位、流程、隱私、FAQ、CTA、Footer）
- 商城 /shop、/cards、/collections/christmas、商品詳情 /product/[slug]
- 客製工作室 /studio/[slug]：收件人/寄件人/祝福/照片上傳、即時預覽、建立專屬禮物
- 三種體驗：精緻靜態賀卡＋PNG 下載；Anime.js 動態賀卡（信封/緞帶/飄雪/文字浮現/音樂）；沉浸式聖誕小屋（點燈、窗雪、三禮物盒、讀信、音樂、收藏）
- 私人禮物開啟 /gift/[id]：信封→領取碼→揭曉→收藏；祝福以領取碼 AES-GCM 加密放 URL fragment，領取碼不進 URL
- /habitat 我的寄居所、/collection 我的收藏、/account 本機檔案（雲端帳號建置中，誠實標示）
- 五語系 UI 切換：繁中/簡中/英/日/韓（導覽與主要 UI；商品內容目前繁中）
- 免費首發路線完整走通；精品款價格確認中，只登記意願不收費
- 客製編輯器：背景（插畫/本機圖片/本機影片，填滿/完整、縮放位置、模糊亮度圓角）、
  12 種可疊加粒子特效（密度/速度/大小）、16 款原創透明貼紙（拖曳縮放旋轉翻轉圖層）、
  文字（3 字體/顏色/描邊陰影/大小/對齊/位置）、隨機搭配、還原預設、草稿本機自動保存
- 本機媒體庫：IndexedDB 存圖片/影片 Blob（圖片上限 20MB、影片 80MB），縮圖/選用/刪除/清空/容量與配額顯示
- 動態匯出：PNG（720×960）、GIF（450×600、10fps、5 秒循環）、影片（720×960、30fps，MP4 優先/WebM 備援），
  含信封開啟段落與客製內容，瀏覽器端產生不上傳
- 贈送三模式：A 本機匯出、B 加密連結內嵌（小圖壓縮入加密 payload，影片只放封面幀，上限約 260KB）、
  C 加密雲端傳送（瀏覽器端加密、R2 只存密文、長期保留至寄件人撤銷刪密文、大小/數量上限與速率限制、刪除請求/檢舉入口；憑證未配置時停用，見 docs/CLOUD-SETUP.md）

## 資料與權限狀態（誠實標示）
- 禮物存取控制：加密 payload＋領取碼，現在即可用，錯碼無法揭曉。
- Neon PostgreSQL adapter 已實作（lib/db.ts、db/schema.sql、/api/gifts、/api/intent）：
  DATABASE_URL 設定後啟用雲端登記/領取驗證/撤銷/意願入庫；未設定時 API 回 cloud:false，UI 明示。
- 收藏與本機檔案目前存裝置 localStorage，雲端帳號同步未開放。

## 未完成 / 阻礙
- Neon 資料庫開通與 DATABASE_URL 設定；R2 token 已填入 Vercel（target 只有 production，preview 待補勾）；Neon DATABASE_URL 待設定，兩者齊備雲端模式才啟用
- 金流（付費商品價格未定，未接任何支付，不假結帳）
- 雲端帳號系統、跨裝置收藏同步、/admin 管理後台
- 實體商品（賀卡/QR 貼紙/AR 紅包）、AR、金錢贈送（法規與支付合作未確認）
- 情侶/家庭共同空間、空間擴建、多人經營、寵物系統
- 商品內容全語系翻譯（目前主要 UI 五語系）
- 正式網域切換（待使用者確認後才動 main 與正式部署）

## 舊版本
v0.9 原型保留於 legacy/v0.9/，Git 歷史完整保留，main 未動。

## 驗收紀錄（2026-12-21 本機 Firefox Playwright E2E）
- 桌機 8 頁＋手機 8 頁截圖自查，overflow 修正後全頁無水平溢出。
- 完整路線：媒體庫上傳圖片＋影片（重整還在）→ 草稿重整還在 → 影片背景播放 →
  疊 3 特效＋3 貼紙 → 匯出 PNG 720×960（485,640B）、GIF 360×480/8fps/5 秒
  （1,659,152B，GIF89a，40 幀）、WebM 720×960/30fps（2,284,583B）→
  模式 B 建禮物（領取碼不在連結）→ 錯碼拒絕 → 正確碼揭曉（貼紙一致）→
  收藏 → 寄居所可見 → 刪媒體釋放 → 動態卡開啟 → 小屋互動 3/3＋讀信。
- GIF 匯出曾因 gifenc ESM default interop 失敗，已修（named import）並實測下載。
- 雲端模式 C：本機無憑證，/api/cloud-gifts 回 configured:false，UI 誠實停用；
  mock 密文上傳→解密→撤銷刪密文由單元測試覆蓋。Vercel R2 env 目前只有
  production target，preview 需補勾 Preview；DATABASE_URL 未設定前雲端不啟用。
- 首頁對照舊版截圖：Hero 為真實微縮聖誕場景插畫＋飄雪，標題人工斷行
  「每一份回憶，/都值得擁有一個家。」無孤字，首屏底部有 4 款商品真圖＋免費狀態。

## 推送路線備註（2026-12-21）
- 本機 git push 無憑證、SSH egress 被擋、GitHub connector snapshot 只接受 UTF-8。
- 美術資產改以 assets-b64/*.b64 文字檔存放，scripts/decode-assets.mjs 於 prebuild/predev
  還原至 public/assets/（已驗證 md5 一致、乾淨建置通過）。日後能直接 push 二進位時，
  把 public/assets 入庫並移除 assets-b64 與解碼腳本。
