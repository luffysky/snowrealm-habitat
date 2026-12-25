"use client";
import { useEffect, useState } from "react";
import { Copy, Check, Gift, ShieldCheck, Send, CloudUpload, HardDrive, Link2, Music, VolumeX } from "lucide-react";
import type { Product } from "@/lib/products";
import { presetMessages } from "@/lib/products";
import Experience from "./Experience";
import RichEditor from "./RichEditor";
import MusicUpload from "./MusicUpload";
import Editor from "./Editor";
import { encryptGift, generateClaimCode, generateGiftId, hashClaimCode } from "@/lib/gift-crypto";
import { registerIntent, addSent } from "@/lib/store";
import { blessingCategories } from "@/lib/blessings";
import { musicTracks } from "@/lib/music";
import { useMusicBox } from "./ui";
import QrShare from "./QrShare";
import ScheduleGift from "./ScheduleGift";
import PaidFeatures from "./PaidFeatures";
import AiAssistant from "./AiAssistant";
import { shareGiftFlexToLine, liffEnabled } from "@/lib/liff";
import InteractionDesigner from "./InteractionDesigner";
import { normalizePlan } from "@/lib/interactions";
import {
  defaultDesign, CUSTOM_BG_PAYLOAD_LIMIT, type CardDesign,
} from "@/lib/design";
import { mediaGet, formatBytes } from "@/lib/media-library";
import { cloudStatus, uploadCloudGift, revokeCloudGift, type CloudStatus } from "@/lib/cloud-client";
import { defaultClaimMode, type ClaimMode } from "@/lib/claim-binding";
import { hasPaidEntitlement } from "@/lib/bind-token";
import OutpaintButton from "./OutpaintButton";
import { pricing } from "@/lib/pricing";

type Mode = "local" | "embed" | "cloud";

export default function Studio({ product }: { product: Product }) {
  const [recipient, setRecipient] = useState("");
  const [sender, setSender] = useState("");
  const [message, setMessage] = useState(presetMessages[0]);
  const [design, setDesign] = useState<CardDesign>(() => defaultDesign(product.motion?.effect));
  const [selectedSticker, setSelectedSticker] = useState<string | null>(null);
  const [mode, setMode] = useState<Mode>("embed");
  const [consent, setConsent] = useState(false);
  const [cloud, setCloud] = useState<CloudStatus>({ configured: false });
  const [created, setCreated] = useState<{
    link: string; code: string; giftId: string; ownerToken: string; cloud: boolean; mode: Mode; claimMode: ClaimMode;
  } | null>(null);
  const [claimMode, setClaimMode] = useState<ClaimMode>("shareable");
  const [claimModeTouched, setClaimModeTouched] = useState(false);
  const [busy, setBusy] = useState(false);
  const [blessingCat, setBlessingCat] = useState(blessingCategories[0].id);
  const musicPreview = useMusicBox(design.music);
  const [copied, setCopied] = useState("");
  const [error, setError] = useState("");
  const [revoked, setRevoked] = useState(false);
  const draftKey = `habitat-draft-${product.slug}`;

  // 草稿自動保存本機（媒體只存 ID，不重複存 Blob）
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(draftKey) || "null");
      if (saved) {
        setRecipient(saved.recipient ?? ""); setSender(saved.sender ?? "");
        setMessage(saved.message ?? presetMessages[0]);
        if (saved.design) setDesign(saved.design);
      }
    } catch { /* ignore */ }
    cloudStatus().then((s) => { setCloud(s); if (s.configured) setMode("cloud"); });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    const id = setTimeout(() => {
      try { localStorage.setItem(draftKey, JSON.stringify({ recipient, sender, message, design })); } catch { /* 容量滿時略過 */ }
    }, 400);
    return () => clearTimeout(id);
  }, [recipient, sender, message, design, draftKey]);

  useEffect(() => {
    if (claimModeTouched) return;
    setClaimMode(defaultClaimMode({
      kind: product.kind,
      hasInteractions: (design.interactions?.steps.length ?? 0) > 0,
      paymentEnabled: pricing.paymentEnabled,
      hasPaidEntitlement: hasPaidEntitlement(),
    }));
  }, [product.kind, design.interactions, claimModeTouched]);

  const data = {
    recipient: recipient.trim() || "重要的人",
    sender: sender.trim() || "你的名字",
    message: message.trim() || presetMessages[0],
    photo: null,
  };
  const hasLocalMedia = design.background.type !== "illustration";
  const embedBytes = (design.background.image?.length ?? 0) + (design.interactions?.steps.reduce((n, s) => n + (s.image?.startsWith("data:") ? s.image.length : 0), 0) ?? 0);
  const embedTooLarge = hasLocalMedia && embedBytes > CUSTOM_BG_PAYLOAD_LIMIT;

  const createGift = async () => {
    setError("");
    if (mode === "local") {
      setError("本機模式不建立連結：請用預覽下方匯出封面，自己用 LINE 等傳送。長祝福想讓收件人自己划完整內容，請改用模式 B/C 建立專屬連結或 QR。");
      return;
    }
    if (hasLocalMedia && !consent) {
      setError("這份禮物含你的本機媒體。請先勾選同意將壓縮後媒體放入加密禮物資料，收件人才能看到；不同意請改用本機匯出模式。");
      return;
    }
    if (mode === "embed" && embedTooLarge) {
      setError(`媒體壓縮後約 ${formatBytes(embedBytes * 0.75)}，超過連結內嵌上限（約 ${formatBytes(CUSTOM_BG_PAYLOAD_LIMIT * 0.75)}）。請降低畫質、改用封面幀，或改用本機匯出 / 加密雲端傳送。`);
      return;
    }
    setBusy(true);
    try {
      const giftId = generateGiftId();
      const code = generateClaimCode();
      const ownerToken = generateGiftId() + generateGiftId();
      const claimCodeHash = await hashClaimCode(code, giftId);

      if (mode === "cloud") {
        if (!cloud.configured) throw new Error("加密雲端傳送尚未啟用（R2/Neon 憑證未配置），請改用其他模式。");
        // 禮物包：JSON + 本機媒體原始檔（影片片段原檔），整包瀏覽器端加密後只上傳密文
        let mediaBase64: string | null = null;
        let mediaMime: string | null = null;
        if (design.background.mediaId) {
          const item = await mediaGet(design.background.mediaId);
          if (item) {
            const buf = new Uint8Array(await item.blob.arrayBuffer());
            mediaBase64 = btoa(String.fromCharCode(...buf.subarray(0, 0))) // placeholder replaced below
            mediaMime = item.mime;
            // 分段轉 base64 避免堆疊溢位
            let binary = "";
            for (let i = 0; i < buf.length; i += 32768) {
              binary += String.fromCharCode(...buf.subarray(i, i + 32768));
            }
            mediaBase64 = btoa(binary);
          }
        }
        const bundle = new TextEncoder().encode(JSON.stringify({
          productSlug: product.slug, ...data, design, mediaBase64, mediaMime,
          createdAt: new Date().toISOString(),
        }));
        await uploadCloudGift({
          giftId, productSlug: product.slug, code, ownerToken, claimCodeHash, bundle, claimMode,
          onProgress: (pct, eta) => setError(`加密密文上傳中 ${pct}%${eta !== null && eta > 2 ? `，預估還要 ${eta} 秒` : ""}…`),
        });
        setError("");
        const link = `${window.location.origin}/gift/${giftId}#cloud=1${design.unlockAt ? `&unlock=${encodeURIComponent(design.unlockAt)}` : ""}`;
        setCreated({ link, code, giftId, ownerToken, cloud: true, mode, claimMode });
        addSent({ giftId, code, ownerToken, productSlug: product.slug, recipient, sender, createdAt: new Date().toISOString(), claimMode });
      } else {
        // 模式 B：加密 payload 內嵌（影片只放封面幀，收件人看到封面＋特效貼紙文字）
        const embedDesign: CardDesign = design.background.type === "video"
          ? { ...design, background: { ...design.background, type: "custom", mediaId: null } }
          : design;
        const encrypted = await encryptGift(
          { productSlug: product.slug, ...data, design: embedDesign, createdAt: new Date().toISOString() }, code,
        );
        const link = `${window.location.origin}/gift/${giftId}#p=${encrypted}${design.unlockAt ? `&unlock=${encodeURIComponent(design.unlockAt)}` : ""}`;
        let cloudRegistered = false;
        try {
          const res = await fetch("/api/gifts", {
            method: "POST", headers: { "content-type": "application/json" },
            body: JSON.stringify({ action: "register", giftId, productSlug: product.slug, claimCodeHash, ownerToken, claimMode }),
          });
          cloudRegistered = Boolean((await res.json().catch(() => ({}))).stored);
        } catch { cloudRegistered = false; }
        setCreated({ link, code, giftId, ownerToken, cloud: cloudRegistered, mode, claimMode });
        addSent({ giftId, code, ownerToken, productSlug: product.slug, recipient, sender, createdAt: new Date().toISOString(), claimMode });
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "建立禮物時發生問題，請再試一次。");
    } finally { setBusy(false); }
  };

  const copy = async (text: string, label: string) => {
    await navigator.clipboard.writeText(text).catch(() => {});
    setCopied(label);
    setTimeout(() => setCopied(""), 2000);
  };

  const revoke = async () => {
    if (!created) return;
    if (created.mode === "cloud") {
      if (await revokeCloudGift(created.giftId, created.ownerToken)) setRevoked(true);
      else setError("撤銷失敗，請稍後再試。");
      return;
    }
    const res = await fetch("/api/gifts", {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ action: "revoke", giftId: created.giftId, ownerToken: created.ownerToken }),
    }).catch(() => null);
    const ok = res ? Boolean((await res.json().catch(() => ({}))).revoked) : false;
    if (ok) setRevoked(true);
    else setError("撤銷失敗：雲端登記未啟用時，連結無法由伺服器撤銷，請勿再傳送領取碼。");
  };

  if (product.access === "intent") return <IntentPanel product={product} />;

  return (
    <div className="studio-grid">
      <form className="studio-form" onSubmit={(e) => { e.preventDefault(); createGift(); }}>
        <h2>客製你的禮物</h2>
        <label>收件人名字
          <input value={recipient} onChange={(e) => setRecipient(e.target.value)} maxLength={40} placeholder="收件人的名字" required />
        </label>
        <label>寄件人名字
          <input value={sender} onChange={(e) => setSender(e.target.value)} maxLength={40} placeholder="你的名字" required />
        </label>
        <div className="rich-field"><span className="rich-label">祝福語（完整富文字：標題/字體/顏色/清單/連結）</span>
          <RichEditor value={message} rich={design.text.rich}
            onChange={(plain, rich) => { setMessage(plain); setDesign({ ...design, text: { ...design.text, rich } }); }} />
        </div>
        <div className="preset-row" role="tablist" aria-label="祝福分類">
          {blessingCategories.map((c) => (
            <button type="button" key={c.id} className={blessingCat === c.id ? "chip active" : "chip"}
              onClick={() => setBlessingCat(c.id)}>{c.name}</button>
          ))}
        </div>
        <div className="blessing-list">
          {blessingCategories.find((c) => c.id === blessingCat)?.messages.map((m) => (
            <button type="button" key={m} className={message === m ? "blessing-pick active" : "blessing-pick"}
              onClick={() => { setMessage(m); setDesign({ ...design, text: { ...design.text, rich: undefined } }); }}>{m}</button>
          ))}
        </div>
        <fieldset className="mode-box">
          <legend>音樂庫（收件人開啟後播放，匯出影片帶音樂軌）</legend>
          <div className="preset-row">
            <button type="button" className={design.music === "none" ? "chip active" : "chip"}
              onClick={() => { musicPreview.stop(); setDesign({ ...design, music: "none" }); }}>
              <VolumeX size={14} /> 靜音
            </button>
            {musicTracks.map((t) => (
              <button type="button" key={t.id} className={design.music === t.id ? "chip active" : "chip"}
                title={t.source}
                onClick={() => { musicPreview.stop(); setDesign({ ...design, music: t.id }); }}>{t.name}</button>
            ))}
            <button type="button" className="btn ghost small" disabled={design.music === "none"}
              onClick={musicPreview.toggle}>
              <Music size={14} /> {musicPreview.playing ? "停止試聽" : "試聽"}
            </button>
          </div>
          <MusicUpload selected={design.music}
            onSelect={(id) => setDesign({ ...design, music: id })} />
          <small className="privacy-note">
            {design.music === "none" ? "這份禮物不會播放音樂。"
              : design.music?.startsWith("upload:") ? "已選用你上傳的音樂（存本機，贈送時加密傳送）。"
              : `${musicTracks.find((t) => t.id === design.music)?.source ?? ""}，可隨賀卡免費贈送與匯出。`}
          </small>
        </fieldset>

        {product.kind === "world" && (<>
          <fieldset className="mode-box">
            <legend>沉浸式：你的照片／影片放哪裡</legend>
            <label className={(design.background.placement ?? "frame") === "frame" ? "mode-option active" : "mode-option"}>
              <input type="radio" name="placement" checked={(design.background.placement ?? "frame") === "frame"}
                onChange={() => setDesign({ ...design, background: { ...design.background, placement: "frame" } })} />
              <span><strong>放進場景相框</strong>
                <small>保留小屋場景與互動熱點，你的照片／影片掛在牆面金框裡（影片會播放）。先在下方背景分頁上傳照片或影片。</small></span>
            </label>
            <label className={design.background.placement === "background" ? "mode-option active" : "mode-option"}>
              <input type="radio" name="placement" checked={design.background.placement === "background"}
                onChange={() => setDesign({ ...design, background: { ...design.background, placement: "background" } })} />
              <span><strong>替換整個背景</strong>
                <small>你的照片／影片成為場景背景，互動熱點、特效、貼紙、文字保留。</small></span>
            </label>
          </fieldset>
          <fieldset className="mode-fieldset">
            <legend>360 全景模式（沉浸式）</legend>
            <p className="privacy-note">一般照片不要硬拉成全景，會變形：放進場景相框／窗景最自然，點開放大。只有 2:1 的 360 全景圖（寬是高的兩倍）才適合當整個場景。先在「背景」分頁上傳照片／影片。</p>
            <label className="check-row">
              <input type="checkbox" checked={Boolean(design.panorama?.enabled)}
                onChange={(e) => setDesign({ ...design, panorama: { enabled: e.target.checked, mode: design.panorama?.mode ?? "frame", placement: design.panorama?.placement ?? "wall", size: design.panorama?.size ?? 1 } })} />
              用 360 全景呈現（可拖曳看四周、可全螢幕）
            </label>
            {design.panorama?.enabled && (<>
              <div className="preset-row" role="radiogroup" aria-label="照片放法">
                {([["frame", "一般照片：放相框／窗景"], ["scene", "360 圖（2:1）：當整個場景"]] as const).map(([v, label]) => (
                  <button key={v} type="button" className={design.panorama!.mode === v ? "chip active" : "chip"}
                    onClick={() => setDesign({ ...design, panorama: { ...design.panorama!, mode: v } })}>{label}</button>
                ))}
              </div>
              {design.panorama.mode === "frame" && (<>
                <div className="preset-row" role="radiogroup" aria-label="相框位置">
                  {([["wall", "牆面畫框"], ["window", "窗景"], ["table", "桌上相框"]] as const).map(([v, label]) => (
                    <button key={v} type="button" className={design.panorama!.placement === v ? "chip active" : "chip"}
                      onClick={() => setDesign({ ...design, panorama: { ...design.panorama!, placement: v } })}>{label}</button>
                  ))}
                </div>
                <label>相框大小
                  <input type="range" min={0.6} max={1.6} step={0.1} value={design.panorama.size}
                    onChange={(e) => setDesign({ ...design, panorama: { ...design.panorama!, size: Number(e.target.value) } })} />
                </label>
              </>)}
              {design.panorama.mode === "scene" && <p className="privacy-note">上傳的圖若不是接近 2:1，系統會自動改放相框，避免變形。影片一律放相框播放。</p>}
              <OutpaintButton
                image={design.background.type !== "video" ? (design.background.image ?? null) : null}
                onDone={(dataUrl) => setDesign({ ...design, background: { ...design.background, type: "custom", image: dataUrl, mediaId: null }, panorama: { ...design.panorama!, mode: "scene" } })}
                onFail={() => setDesign({ ...design, panorama: { ...design.panorama!, mode: "frame" } })}
              />
            </>)}
          </fieldset>
        </>)}
        <Editor design={design} setDesign={setDesign}
          selectedSticker={selectedSticker} setSelectedSticker={setSelectedSticker} />

        <AiAssistant design={design} setDesign={setDesign} recipient={recipient} setMessage={setMessage} occasion={product.occasion} />
          <PaidFeatures design={design} setDesign={setDesign} recipient={recipient} />
          <InteractionDesigner
          plan={normalizePlan(design.interactions)}
          setPlan={(interactions) => setDesign({ ...design, interactions })}
          occasion={product.occasion === "過年限定" ? "new-year" : "christmas"} />

        <fieldset className="mode-box">
          <legend>領取方式（轉發防護）</legend>
          <label className={claimMode === "exclusive" ? "mode-option active" : "mode-option"}>
            <input type="radio" name="claimMode" checked={claimMode === "exclusive"}
              onChange={() => { setClaimMode("exclusive"); setClaimModeTouched(true); }} />
            <span><ShieldCheck size={16} /> <strong>專屬一人</strong>
              <small>付費卡預設。第一次解鎖的人綁定這份禮物，別人拿到連結加領取碼也開不了；
                你自己預覽不消耗綁定。對方換手機時，你可在「我送出的禮物」重置綁定。</small></span>
          </label>
          <label className={claimMode === "shareable" ? "mode-option active" : "mode-option"}>
            <input type="radio" name="claimMode" checked={claimMode === "shareable"}
              onChange={() => { setClaimMode("shareable"); setClaimModeTouched(true); }} />
            <span><Send size={16} /> <strong>可轉發分享</strong>
              <small>免費卡預設。拿到連結與領取碼的人都能開啟，適合廣傳祝福。
                {pricing.launchFree && !pricing.paymentEnabled
                  ? "目前聖誕首發免費體驗、尚未收費，所以預設可轉發；想專屬一人可手動切換，正式收費後付費卡自動預設專屬。"
                  : ""}</small></span>
          </label>
          <small className="privacy-note">老實說：截圖、錄影擋不住，任何數位卡都一樣；專屬綁定擋的是連結轉發。</small>
        </fieldset>

        <fieldset className="mode-box">
          <legend>贈送方式（媒體怎麼到收件人手上）</legend>
          <label className={mode === "local" ? "mode-option active" : "mode-option"}>
            <input type="radio" name="mode" checked={mode === "local"} onChange={() => setMode("local")} />
            <span><HardDrive size={16} /> <strong>A. 本機收藏 / 匯出</strong>
              <small>媒體只在本機。用預覽下方匯出 PNG/GIF/影片封面，自己用 LINE 等傳送；長祝福匯出只放前 3 行封面，完整內容要讓收件人自己划就用連結/QR（模式 B/C）。</small></span>
          </label>
          <label className={mode === "embed" ? "mode-option active" : "mode-option"}>
            <input type="radio" name="mode" checked={mode === "embed"} onChange={() => setMode("embed")} />
            <span><Link2 size={16} /> <strong>B. 加密連結內嵌</strong>
              <small>小圖片壓縮後放入加密禮物資料，收件人輸領取碼在本機解密。影片只放封面幀。
                {hasLocalMedia && `目前媒體約 ${formatBytes(embedBytes * 0.75)}，上限約 ${formatBytes(CUSTOM_BG_PAYLOAD_LIMIT * 0.75)}${embedTooLarge ? "（已超限）" : ""}，連結會變長。`}</small></span>
          </label>
          <label className={mode === "cloud" ? "mode-option active" : "mode-option"}>
            <input type="radio" name="mode" checked={mode === "cloud"} disabled={!cloud.configured}
              onChange={() => setMode("cloud")} />
            <span><CloudUpload size={16} /> <strong>C. 加密雲端傳送（推薦）</strong>
              <small>{cloud.configured
                ? `瀏覽器端先加密，只上傳密文，我們看不到明文。密文長期保留，直到你撤銷刪除為止。`
                : "加密雲端傳送尚未啟用（R2/Neon 憑證未配置），目前停用，不會假裝上傳成功。"}</small></span>
          </label>
          {hasLocalMedia && mode !== "local" && (
            <label className="check-row">
              <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
              我同意將壓縮後的本機媒體放入加密禮物資料傳給收件人（未同意則收件人看不到該媒體）
            </label>
          )}
        </fieldset>

        {error && <p className="error" role="alert">{error}</p>}
        <button className="btn gold big" type="submit" disabled={busy || mode === "local"}>
          <Gift size={18} /> {busy ? "建立中…" : mode === "local" ? "本機模式：請用預覽下方匯出" : "免費領取並建立專屬禮物"}
        </button>
        <p className="privacy-note">
          <ShieldCheck size={15} /> 草稿自動保存本機。祝福與媒體在瀏覽器端加密，領取碼不進網址，
          連結與領取碼請分開傳給收件人。
        </p>
        {created && (
          <div className="created-box" role="status">
            <h3>禮物建立好了</h3>
            <p className="privacy-note">長祝福不用擠進圖片：把連結或下方 QR 分享小卡傳給收件人，他點開後在卡片裡自己上下划看完整祝福（文字區 3 行捲動）。預覽下方再匯出 PNG/GIF 封面會自動附上 QR。</p>
            <label>專屬禮物連結
              <span className="copy-row">
                <input readOnly value={created.link} onFocus={(e) => e.target.select()} />
                <button type="button" className="btn small" onClick={() => copy(created.link, "link")}>
                  {copied === "link" ? <Check size={16} /> : <Copy size={16} />} 複製
                </button>
              </span>
            </label>
            <label>領取碼（另外傳給收件人，不要和連結放同一則訊息）
              <span className="copy-row">
                <input readOnly value={created.code} onFocus={(e) => e.target.select()} />
                <button type="button" className="btn small" onClick={() => copy(created.code, "code")}>
                  {copied === "code" ? <Check size={16} /> : <Copy size={16} />} 複製
                </button>
              </span>
            </label>
            <button type="button" className="btn ghost small" onClick={() =>
              copy(`我準備了一份聖誕禮物給你，打開連結後輸入領取碼就能開啟：\n${created.link}`, "share")}>
              <Send size={15} /> {copied === "share" ? "已複製分享文案" : "複製分享文案"}
            </button>
            {liffEnabled && (
              <button type="button" className="btn ghost small" onClick={async () => {
                const ok = await shareGiftFlexToLine({ link: created.link, recipient: recipient || "重要的人", productName: product.name, imageUrl: `${window.location.origin}${product.image}` });
                if (!ok) copy(created.link, "link");
              }}>用 LINE 傳給好友</button>
            )}
            <ScheduleGift giftId={created.giftId} link={created.link} senderName={sender} />
            <QrShare link={created.link} productName={product.name} recipient={recipient} image={product.image} theme={product.occasion === "過年限定" ? "new-year" : "christmas"} />
            <p className="privacy-note">
              {created.claimMode === "exclusive"
                ? "領取方式：專屬一人。第一次解鎖的收件人綁定，轉發給別人也開不了。"
                : "領取方式：可轉發分享。拿到連結與領取碼的人都能開啟。"}
            </p>
            <button type="button" className="btn ghost small" onClick={() =>
              copy(`${created.link}&owner=${created.ownerToken}`, "preview")}>
              {copied === "preview" ? "已複製預覽連結" : "複製寄件人預覽連結（不要傳給別人，預覽不消耗綁定）"}
            </button>
            <p className="privacy-note">
              {created.mode === "cloud"
                ? "加密雲端傳送：伺服器只存密文，長期保留直到你撤銷刪除。"
                : created.cloud
                  ? "雲端登記已啟用：領取與撤銷由伺服器驗證。"
                  : "雲端登記尚未啟用：禮物以加密連結＋領取碼運作，伺服器撤銷待資料庫開通後啟用。"}
            </p>
            {(created.cloud || created.mode === "cloud") && !revoked && (
              <button type="button" className="btn ghost small danger" onClick={revoke}>撤銷這份禮物</button>
            )}
            {revoked && <p className="error">這份禮物已撤銷{created.mode === "cloud" ? "，雲端密文已刪除" : ""}，收件人無法再開啟。</p>}
          </div>
        )}
      </form>
      <div className="studio-preview">
        <span className="eyebrow">即時預覽 · {product.kindLabel}（貼紙可直接拖曳）</span>
        <Experience product={product} data={data} design={design} autoOpen previewMode shareUrl={created?.link ?? null}
          interactiveStickers onSelectSticker={setSelectedSticker} selectedSticker={selectedSticker}
          onStickerMove={(uid, x, y) => setDesign({
            ...design,
            stickers: design.stickers.map((s) => (s.uid === uid ? { ...s, x, y } : s)),
          })} />
      </div>
    </div>
  );
}

export function IntentPanel({ product }: { product: Product }) {
  const [contact, setContact] = useState("");
  const [done, setDone] = useState<null | { cloud: boolean }>(null);
  return (
    <div className="intent-panel">
      <h2>{product.name}</h2>
      <p>聖誕首發免費體驗中。正式定價：動態卡 NT$49、互動卡 NT$99、沉浸世界 NT$199；收費待金流開通，目前完全免費，不會收費，也不會自動扣款。</p>
      {done ? (
        <p className="success" role="status">
          <Check size={17} /> 登記完成{done.cloud ? "，已存入雲端名單" : "（目前保存在這台裝置，雲端名單開通後同步）"}。開放時會通知你。
        </p>
      ) : (
        <form onSubmit={async (e) => { e.preventDefault(); setDone(await registerIntent(product.slug, contact.trim())); }}>
          <label>Email 或 LINE ID
            <input value={contact} onChange={(e) => setContact(e.target.value)} required maxLength={120} placeholder="留下聯絡方式" />
          </label>
          <button className="btn gold" type="submit">登記意願</button>
        </form>
      )}
    </div>
  );
}
