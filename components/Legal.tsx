import Link from "next/link";

export function LegalShell({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="page narrow legal">
      <span className="eyebrow">SnowRealm Habitat</span>
      <h1>{title}</h1>
      <p className="lede">版本 2026-12-21.v1 · SnowRealm 造界所</p>
      {children}
      <nav className="legal-links">
        <Link href="/privacy">隱私政策</Link>
        <Link href="/terms">服務條款</Link>
        <Link href="/cookies">Cookie 說明</Link>
        <Link href="/copyright">版權與檢舉</Link>
      </nav>
    </div>
  );
}

export function PrivacyBody() {
  return (<>
      <p>本政策依台灣個人資料保護法第 8 條告知義務，逐項說明如下。訪客不註冊也能做卡送卡；只有使用會員功能時才蒐集下列資料。</p>
      <h2>一、蒐集者</h2>
      <p>SnowRealm 造界所（SnowRealm Habitat 萬物寄居所營運者）。聯絡方式見版權與檢舉頁的客服信箱。</p>
      <h2>二、蒐集目的</h2>
      <p>會員登入與身分驗證、跨裝置收藏同步、禮物贈送與領取、購買紀錄（付費功能尚未上線）、客服與安全防護（防濫用、速率限制）。</p>
      <h2>三、個人資料類別</h2>
      <p>Email、顯示暱稱、登入方式（魔法連結／Passkey／Google）識別資訊、登入 session 與裝置資訊（瀏覽器字串、IP 用於安全防護）、同意紀錄（政策版本與時間）。我們不蒐集密碼（本服務不設密碼）。你上傳的圖片與影片預設只存在你的裝置本機；選擇雲端贈送時，上傳的是你裝置上加密後的密文，我們無法讀取內容。禮物祝福以領取碼加密，與會員帳號解耦。</p>
      <h2>四、利用期間、地區、對象及方式</h2>
      <p>期間：帳號存續期間，刪除帳號後即刪除（法令要求保存者除外）。地區：資料存放於境外雲端服務——資料庫 Neon（經 Vercel 整合）、網站託管 Vercel、加密禮物密文 Cloudflare R2 亞太地區。對象：僅上述受託處理的雲端服務商，不出售、不提供予廣告商。方式：以加密傳輸與存取控制保護，僅供本政策所列目的利用。</p>
      <h2>五、你的權利</h2>
      <p>依個資法第 3 條，你得查詢、閱覽、請求複製、補充更正、請求停止蒐集處理利用及刪除你的個人資料。會員中心提供資料匯出（JSON）與刪除帳號功能；其他請求可透過客服信箱提出，我們會在合理期間內處理。</p>
      <h2>六、不提供的影響</h2>
      <p>不提供 Email 等會員資料，僅無法使用登入、跨裝置同步與購買紀錄功能；訪客做卡、送卡、領取禮物不受影響。</p>
      <h2>排程寄送與已開啟通知</h2>
      <p>寄件人選擇排程寄送時，我們保存收件人 Email、寄送時間與禮物連結，於排程時間以 service@snowrealm.pet 寄出通知信（經 Resend 寄送）；領取碼不會出現在信件中。寄件人可隨時取消排程。收件人首次以正確領取碼開啟禮物時，我們只記錄開啟事件時間，供寄件人在「我送出的禮物」查看，並在寄件人設定通知 Email 時寄送開啟通知。我們不追蹤收件人裝置指紋、不記錄收件人 IP 於開啟事件、不做跨站追蹤。</p>
      <h2>AI 功能與隱私</h2>
      <p>AI 祝福、AI 設計助手與 AI 客服只處理你主動輸入的需求與問題，禮物祝福明文、領取碼與上傳媒體不會送進 AI。AI 由第三方模型 API（智譜／Gemini／Groq 備援鏈）處理，客服對話不用于訓練；答不了的問題會轉真人並記錄待回覆內容供客服處理。</p>
      <h2>安全措施</h2>
      <p>登入連結短效一次性、session 以 httpOnly cookie 保存、登入請求速率限制、稽核紀錄不含祝福或媒體明文。發生資料外洩時，我們會依個資法規定查明並通知受影響使用者。</p>
      <h2>政策變更</h2>
      <p>政策改版時會更新版本號並於網站公告；重大變更會在你下次登入時請你重新確認同意。</p>
      <h2>AI 擴圖（fal.ai）</h2>
      <p>當你在工作室主動勾選同意並使用「AI 擴圖成 360 全景」時，你選的照片會送到第三方 AI 服務 fal.ai（FLUX 模型）處理擴圖，結果回傳到你的瀏覽器。我們不保存你的原圖與擴圖結果；fal.ai 依其隱私政策處理。未勾選同意不會上傳任何照片。禮物明文與領取碼永遠不送任何 AI 服務。</p>
    </>
  );
}

export function TermsBody() {
  return (<>
      <h2>服務內容</h2>
      <p>SnowRealm Habitat 提供電子賀卡、互動禮物世界與私人收藏空間。訪客可免費使用基礎功能；註冊會員可使用跨裝置同步等功能。</p>
      <h2>年齡限制</h2>
      <p>未滿 13 歲者須經家長或監護人同意後使用；未成年使用者進行付費行為前，應取得法定代理人同意。</p>
      <h2>付費功能</h2>
      <p>正式定價為：靜態賀卡免費、動態卡 NT$49、互動卡 NT$99、沉浸世界 NT$199、企業客製 NT$4,800 起。聖誕首發免費體驗，收費功能待金流開通後啟用；目前不收費、不成立買賣契約。付費功能上線時，將另行公告付款方式、退費規則與消費者保護法相關權益。</p>
      <h2>使用者行為</h2>
      <p>不得上傳違法、侵權、騷擾或惡意內容；不得濫用上傳與贈送功能（如大量垃圾禮物）。違反者我們得限制功能、刪除內容密文或終止帳號。</p>
      <h2>帳號與刪除</h2>
      <p>你可隨時在會員中心匯出資料並刪除帳號。刪除後帳號、同步資料與雲端密文將一併刪除且無法復原；已送出且由收件人收藏的禮物，依收件人收藏為準。</p>
      <h2>服務變更與中斷</h2>
      <p>我們得調整或停止部分功能，重大變更會事先公告。本服務以現況提供，不保證永不中斷。</p>
    </>
  );
}

export function CookiesBody() {
  return (<>
      <h2>我們使用的 Cookie</h2>
      <ul>
        <li><strong>登入 session cookie</strong>（必要）：維持會員登入狀態，httpOnly，登出或過期即失效。</li>
        <li><strong>語言偏好</strong>（必要）：記住你選擇的介面語言，存於本機。</li>
        <li><strong>本機收藏與草稿</strong>：存在你的裝置瀏覽器儲存空間，不是追蹤 cookie，清除網站資料即刪除。</li>
      </ul>
      <h2>我們不做的事</h2>
      <p>本站不放第三方廣告追蹤 cookie，不使用跨站追蹤。若未來導入流量分析，將採隱私友善方式，並在取得你的同意後才載入分析工具；你拒絕不影響任何功能使用。</p>
      <h2>管理方式</h2>
      <p>你可透過瀏覽器設定封鎖或刪除 cookie；封鎖必要 cookie 將無法維持登入狀態。</p>
    </>
  );
}

export function CopyrightPageBody() {
  return (<>
      <h2>我們的素材</h2>
      <p>本站插畫、貼紙、音樂與介面設計為 SnowRealm 造界所原創或經授權使用。購買或免費領取的賀卡與禮物世界，授權你個人贈送與收藏使用；不得將素材抽出用於販售商品、轉售或宣稱自有。</p>
      <h2>你上傳的內容</h2>
      <p>你保證上傳的圖片、影片與文字有合法使用權。你保留完整權利，僅授權我們在提供服務必要範圍內使用（加密傳送、顯示予收件人、匯出檔案）；我們不主張擁有你的內容，也不會拿去做其他用途。你做的賀卡祝福文字歸你所有。</p>
      <h2>侵權通知與下架</h2>
      <p>若你認為本站內容侵害你的權利，請寄信至客服信箱 service@snowrealm.pet，附上權利證明與涉案連結。我們查證後將下架或刪除相關內容（含雲端密文刪除），並通知上傳者；上傳者得提出說明申復。重複侵權者將終止帳號。</p>
      <h2>字體授權與出處</h2>
      <p>編輯器提供的字體皆採 SIL Open Font License 1.1（OFL）授權，可免費商用；字體檔案本身不得單獨販售。逐款出處：辰宇落雁體（Chenyu-otf，github.com/Chenyu-otf/chenyuluoyan_thin）、芫荽 Iansui（But Ko，Google Fonts）、清松手寫體（游清松，Max 補字版，github.com/max32002/JasonHandWritingFonts）、悠哉字體 Yozai（LXGW，github.com/lxgw/yozai-font）、隨峰體Plus（阿坤／cjkFonts，cjkfonts.io）、內海字體 NaikaiFont（Max，github.com/max32002/naikaifont）、霞鶩文楷 TC（LXGW，Google Fonts）、思源黑體／思源宋體（Adobe／Google，OFL）。本站對部分字體做子集化與分片載入（僅裁切字元集，不改字形與名稱），授權條款全文見 scripts.sil.org/OFL。</p>
      <h2>商標</h2>
      <p>SnowRealm、造界所、SnowRealm Habitat、SnowRealm Cards 為本品牌識別，未經同意不得冒用。</p>
    </>
  );
}

export type LegalDocKey = "privacy" | "terms" | "cookies" | "copyright";
export const LEGAL_DOCS: Record<LegalDocKey, { title: string; Body: () => React.ReactNode }> = {
  privacy: { title: "隱私政策", Body: PrivacyBody },
  terms: { title: "服務條款", Body: TermsBody },
  cookies: { title: "Cookie 說明", Body: CookiesBody },
  copyright: { title: "版權與檢舉", Body: CopyrightPageBody },
};

export function Privacy() { return <LegalShell title="隱私政策"><PrivacyBody /></LegalShell>; }
export function Terms() { return <LegalShell title="服務條款"><TermsBody /></LegalShell>; }
export function Cookies() { return <LegalShell title="Cookie 說明"><CookiesBody /></LegalShell>; }
export function CopyrightPage() { return <LegalShell title="版權與檢舉"><CopyrightPageBody /></LegalShell>; }
