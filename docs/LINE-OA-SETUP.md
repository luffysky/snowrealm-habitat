# LINE OA + LIFF 設定步驟（使用者操作）

程式端已完成：LIFF 初始化、LINE 內分享（shareTargetPicker）、Messaging API webhook
（驗簽＋關鍵字自動回覆）、圖文選單圖。以下步驟需要你本人在 LINE 後台操作，
密鑰一律自己貼進 Vercel，不要貼聊天。

## 1. 建立 LINE 官方帳號（OA）
1. 到 LINE Official Account Manager（manager.line.biz）用 LINE 帳號登入，建立官方帳號
   名稱「SnowRealm 萬物寄居所」，專屬 ID 建議 `@snowrealm.habitat`（若被占用，改 `@snowrealm-habitat`）。
2. 頭像可用站上糯米貓圖；封面可用聖誕小屋圖。

## 2. 建立 Provider 與 Channel（LINE Developers）
1. 到 developers.line.biz/console 建立 Provider（例如 SnowRealm）。
2. 在 Provider 下建立 **Messaging API channel**，連結剛建立的 OA。
3. 在 channel 的 Messaging API 分頁：
   - Webhook URL 填 `https://habitat.snowrealm.pet/api/line/webhook`，開啟 Use webhook。
   - 關閉 OA 後台的自動回應訊息（避免與 webhook 重複），或保留歡迎訊息擇一。
4. 在 Basic settings 取得 **Channel secret**；在 Messaging API 分頁發行
   **Channel access token**（long-lived）。

## 3. 建立 LIFF App
1. 在同一個 Provider 下建立 **LINE Login channel**（LIFF 需要）。
2. LIFF 分頁新增 LIFF app：
   - Size：Full
   - Endpoint URL：`https://habitat.snowrealm.pet`
   - Scope：profile、openid（要綁會員才需要）、chat_message.write（shareTargetPicker 需要）
   - Bot link feature：連結 OA（On，aggressive 或 normal 擇一）
3. 取得 **LIFF ID**（格式 1234567890-AbCdEfGh）。

## 4. 環境變數（Vercel 專案 snowrealm-habitat，Production + Preview 都勾）
| 變數 | 值 |
|---|---|
| `NEXT_PUBLIC_LIFF_ID` | LIFF ID（公開值） |
| `LINE_CHANNEL_SECRET` | Messaging API channel secret（密鑰） |
| `LINE_CHANNEL_ACCESS_TOKEN` | Channel access token（密鑰） |

填完重新部署。未填之前：LIFF 功能誠實停用、webhook 回 503，不影響網站其他功能。

## 5. 圖文選單
1. OA Manager → 圖文選單 → 建立，版型選 2×2（2500×1686）。
2. 上傳 `public/line/rich-menu.jpg`（正式站 https://habitat.snowrealm.pet/line/rich-menu.jpg）。
3. 四格動作（連結）：
   - 左上 做一張卡 → LIFF 連結（全屏開啟工作室商城）
   - 右上 我的收藏 → LIFF 連結 `/collection`
   - 左下 寄居所 → LIFF 連結 `/habitat`
   - 右下 企業與客服 → LIFF 連結 `/business`（客服信箱 service@snowrealm.pet）

## 6. 歡迎訊息文案
OA Manager → 加入好友的歡迎訊息，建議文案：

> 歡迎來到 SnowRealm 萬物寄居所（@snowrealm.habitat）。
> 每一份回憶，都值得擁有一個家。
>
> 這裡的賀卡不是只會動：收件人要裝飾聖誕樹、堆雪人、玩小遊戲，完成才看到你的祝福。
> 點下方選單「做一張卡」開始，聖誕卡首發免費體驗：https://habitat.snowrealm.pet/collections/christmas

（webhook 的 follow 事件也會回覆類似訊息；兩邊擇一開啟，避免重複。）

## 7. 關鍵字自動回覆（webhook 已內建）
做卡／賀卡／聖誕／過年／紅包 → 商城連結；收藏／寄居所 → 收藏頁；
企業／整批／尾牙 → 企業版；價格 → 定價；客服 → 信箱。
