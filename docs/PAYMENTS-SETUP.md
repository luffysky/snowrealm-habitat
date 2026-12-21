# 台灣金流設定（綠界 + 藍新 + LINE Pay）

程式已串好三家：訂單建立、付款跳轉、callback 驗簽、退款標記與收入沖銷、
發票欄位（個人/公司統編/捐贈/手機條碼載具）。憑證未設定時結帳頁誠實顯示
「尚未啟用」，不會假結帳。憑證不要貼到聊天，一律由本人貼入 Vercel：
專案 `snowrealm-habitat` → Settings → Environment Variables →
Production + Preview 都勾 → 存完重新部署。

## 綠界 ECPay（已有帳號）
1. 登入綠界廠商後台（vendor.ecpay.com.tw）。
2. 左側選單「系統開發管理」→「系統介接設定」。
3. 頁面上可看到三個值，逐一複製貼到 Vercel：
   - 商店代號 MerchantID → env `ECPAY_MERCHANT_ID`
   - 介接 HashKey → env `ECPAY_HASH_KEY`
   - 介接 HashIV → env `ECPAY_HASH_IV`
4. 同頁確認付款方式已開通（信用卡/ATM/超商代碼等，依申請項目）。
5. 電子發票：若要自動開立，另在綠界申請「電子發票」服務並完成字軌設定；
   結帳頁已收集發票類型/統編/手機條碼載具，存於訂單。

## 藍新 NewebPay（已有帳號）
1. 登入藍新金流商家後台（www.newebpay.com → 商家專區）。
2. 「商店管理」→ 選擇商店 →「商店資料」/「API 串接」頁。
3. 取得三個值，逐一複製貼到 Vercel：
   - 商店代號 MerchantID → env `NEWEBPAY_MERCHANT_ID`
   - HashKey → env `NEWEBPAY_HASH_KEY`
   - HashIV → env `NEWEBPAY_HASH_IV`
4. 確認商店已啟用且付款工具（信用卡/ATM/超商）已開通。

## LINE Pay（申請步驟）
1. 到 LINE Pay 商家申請頁（pay.line.me/tw → 商家專區 → 申請成為商家）。
   注意：LINE Pay 商家審核通常需要公司/商號登記資料與銀行帳戶，個人申請限制較多，
   先確認資格再送件。
2. 準備資料：營業登記、負責人身分證明、銀行存摺、網站網址
   （https://habitat.snowrealm.pet，需能看到商品與價格）。
3. 審核通過後進 LINE Pay 商家後台 →「管理付款連結/串接設定」取得：
   - Channel ID → env `LINEPAY_CHANNEL_ID`
   - Channel Secret → env `LINEPAY_CHANNEL_SECRET`
4. LIFF 內結帳會自動優先選 LINE Pay；一般瀏覽器也可選。

## 設定完成後驗證
1. Vercel env 貼完 → Deployments → 最新部署 Redeploy。
2. 開 https://habitat.snowrealm.pet/checkout，付款方式不再顯示「尚未啟用」。
3. 先跑一筆小額（動態卡 NT$49）真付款，確認：
   - 跳轉金流頁金額正確、付款成功導回結帳頁顯示完成。
   - 管理後台「外部收入」出現該筆入帳。
4. 退款測試：管理後台標記退款沖銷後，再到該金流商家後台完成實際退款。

## 流程說明
- 結帳頁 `/checkout` 三選一 → 建單（habitat_payment_orders）→ 跳轉金流。
- 綠界 ReturnURL / 藍新 NotifyURL / LINE Pay confirm 都在 server 驗簽章，
  驗過才標記 paid 並寫入外部收入。
- 退款 API 需商家權限開通後再接；目前後台標記 + 商家後台手動退款，不假裝已退。
