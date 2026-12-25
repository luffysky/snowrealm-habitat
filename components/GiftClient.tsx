"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Mail, Lock, ShieldCheck } from "lucide-react";
import { decryptGift, hashClaimCode, validateGiftPayload, type GiftPayload } from "@/lib/gift-crypto";
import { getProduct } from "@/lib/products";
import Experience from "./Experience";
import { ReplyBox } from "./Reply";
import { SnowCanvas } from "./ui";
import { downloadCloudGift, reportCloudGift } from "@/lib/cloud-client";
import { mediaPut } from "@/lib/media-library";
import { getBindToken } from "@/lib/bind-token";
import { benefitsAllowed, type ClaimDecision } from "@/lib/claim-binding";
import { loadSent } from "@/lib/store";

export default function GiftClient({ giftId }: { giftId: string }) {
  const [stage, setStage] = useState<"envelope" | "code" | "revealed" | "broken" | "claimed">("envelope");
  const [decision, setDecision] = useState<ClaimDecision>("shareable");
  const [code, setCode] = useState("");
  const [payload, setPayload] = useState<GiftPayload | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [encrypted, setEncrypted] = useState("");

  const [isCloud, setIsCloud] = useState(false);
  const [unlockAt, setUnlockAt] = useState<string | null>(null);
  const [serverNow, setServerNow] = useState<number | null>(null);
  useEffect(() => {
    const m = window.location.hash.match(/[#&]unlock=([^&]+)/);
    if (m) setUnlockAt(decodeURIComponent(m[1]));
    fetch("/api/time").then((r) => r.json()).then((d) => setServerNow(new Date(d.now).getTime())).catch(() => setServerNow(Date.now()));
    const t = setInterval(() => setServerNow((n) => (n ? n + 1000 : n)), 1000);
    return () => clearInterval(t);
  }, []);
  const locked = Boolean(unlockAt && serverNow && new Date(unlockAt).getTime() > serverNow);
  useEffect(() => {
    const hash = window.location.hash;
    const match = hash.match(/[#&]p=([^&]+)/);
    if (match) setEncrypted(decodeURIComponent(match[1]));
    else if (hash.includes("cloud=1")) setIsCloud(true);
    else setStage("broken");
  }, []);

  const unlock = async () => {
    setBusy(true); setError("");
    try {
      // 雲端登記啟用時先驗證未撤銷；未啟用時以解密本身為存取控制
      const ownerMatch = window.location.hash.match(/[#&]owner=([^&]+)/);
      const ownerToken = ownerMatch ? decodeURIComponent(ownerMatch[1])
        : loadSent().find((g) => g.giftId === giftId)?.ownerToken;
      const bindToken = getBindToken();
      try {
        const res = await fetch("/api/gifts", {
          method: "POST", headers: { "content-type": "application/json" },
          body: JSON.stringify({
            action: "claim", giftId, claimCodeHash: await hashClaimCode(code, giftId),
            bindToken, ownerToken,
          }),
        });
        const data = await res.json().catch(() => ({}));
        if (!isCloud && data.revoked) { setError("這份禮物已被寄件人撤銷，無法開啟。"); setBusy(false); return; }
        if (data.alreadyClaimed) { setStage("claimed"); setBusy(false); return; }
        if (data.decision) setDecision(data.decision);
      } catch { /* 離線時仍以解密驗證 */ }
      if (isCloud) {
        // 模式 C：下載密文 → 本機解密 → 媒體存入收件人本機媒體庫
        const plain = await downloadCloudGift(giftId, code, await hashClaimCode(code, giftId), { bindToken, ownerToken });
        const bundle = JSON.parse(new TextDecoder().decode(plain));
        if (bundle.mediaBase64 && bundle.design?.background) {
          const binary = atob(bundle.mediaBase64);
          const bytes = new Uint8Array(binary.length);
          for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
          const mediaId = Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
          await mediaPut({
            id: mediaId, name: "收到的禮物媒體",
            kind: bundle.mediaMime?.startsWith("video/") ? "video" : "image",
            mime: bundle.mediaMime ?? "application/octet-stream",
            size: bytes.length, createdAt: new Date().toISOString(),
            poster: bundle.design.background.image ?? null,
            blob: new Blob([bytes.buffer as ArrayBuffer], { type: bundle.mediaMime ?? undefined }),
          }).catch(() => {});
          bundle.design.background.mediaId = mediaId;
        }
        if (!validateGiftPayload(bundle)) throw new Error("invalid");
        setPayload(bundle);
        setStage("revealed");
        fetch("/api/gift-opened", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ giftId }) }).catch(() => {});
        return;
      }
      const data = await decryptGift(encrypted, code);
      if (!validateGiftPayload(data)) throw new Error("invalid");
      setPayload(data);
      setStage("revealed");
      fetch("/api/gift-opened", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ giftId }) }).catch(() => {});
    } catch (e) {
      if (e instanceof Error && e.message === "already-claimed") { setStage("claimed"); return; }
      setError(e instanceof Error && e.message === "revoked"
        ? "這份禮物已被寄件人撤銷，雲端密文已刪除，無法開啟。"
        : "領取碼不正確，或連結不完整。請確認寄件人給你的領取碼再試一次。");
    } finally { setBusy(false); }
  };

  if (stage === "claimed") {
    return (
      <div className="gift-shell">
        <SnowCanvas density={50} />
        <h1>這份禮物已被領取</h1>
        <p>這是一份專屬一人的禮物，已經被收件人領取綁定了，所以無法在這台裝置開啟。
          如果你就是收件人、只是換了手機或清過瀏覽器資料，請寄件人到「我送出的禮物」按「重置領取綁定」，
          或登入當初領取的帳號再試。</p>
        <Link className="btn" href="/collections/christmas">看看聖誕限定禮物</Link>
      </div>
    );
  }
  if (stage === "broken") {
    return (
      <div className="gift-shell">
        <h1>這個禮物連結不完整</h1>
        <p>連結可能在傳送時被截斷了。請向寄件人重新索取完整連結與領取碼。</p>
        <Link className="btn" href="/collections/christmas">看看聖誕限定禮物</Link>
      </div>
    );
  }

  if (stage === "revealed" && payload) {
    const product = getProduct(payload.productSlug);
    if (!product) return <div className="gift-shell"><h1>找不到這份禮物的商品</h1></div>;
    return (
      <div className="gift-revealed">
        <span className="eyebrow">SnowRealm Cards · 專屬禮物</span>
        <h1>{product.name}</h1>
        <Experience product={product} data={payload} giftId={giftId} autoOpen design={payload.design} shareUrl={typeof window !== "undefined" ? window.location.href : null} hideCollect={!benefitsAllowed(decision)} />
        {payload.design?.voiceDataUrl && (
          <div className="voice-box"><p>寄件人的語音留言</p><audio controls src={payload.design.voiceDataUrl} /></div>
        )}
        {(payload.design?.cocreation ?? []).length > 0 && (
          <section className="cocreation-wall">
            <h2>朋友們一起準備的祝福</h2>
            {(payload.design?.cocreation ?? []).map((c, i) => (
              <article key={i} className="feature-card">
                <p><strong>{c.name}</strong>：{c.text}</p>
                {c.photo && /* eslint-disable-next-line @next/next/no-img-element */ <img src={c.photo} alt="" className="cocreate-photo" />}
              </article>
            ))}
          </section>
        )}
        {payload.design?.decorPack && benefitsAllowed(decision) && <DecorGrant />}
        {decision === "owner-preview"
          ? <p className="notice">寄件人預覽模式：這次開啟不會消耗領取綁定，收件人仍可正常領取。收藏與獎勵權益只發給收件人。</p>
          : <ReplyBox giftId={giftId} code={code} senderName={payload.sender} productSlug={product.slug} />}
        <p className="gift-cta">喜歡這份心意嗎？你也可以為重要的人準備一份。</p>
        <Link className="btn gold" href={`/studio/${product.slug}`}>我也要送一份</Link>
      </div>
    );
  }

  if (locked && unlockAt && serverNow) {
    const diff = Math.max(0, new Date(unlockAt).getTime() - serverNow);
    const d = Math.floor(diff / 86400000), h = Math.floor(diff / 3600000) % 24,
      m2 = Math.floor(diff / 60000) % 60, s2 = Math.floor(diff / 1000) % 60;
    return (
      <div className="gift-shell">
        <SnowCanvas density={60} />
        <div className="countdown-box">
          <span className="eyebrow">SnowRealm Cards · 倒數開啟</span>
          <h1>這份禮物還在沉睡</h1>
          <p>解鎖時間：{new Date(unlockAt).toLocaleString("zh-TW")}（以伺服器時間為準）</p>
          <p className="countdown-num">{d} 天 {h} 時 {m2} 分 {s2} 秒</p>
          <p className="privacy-note">時間到會自動可以開啟，先把領取碼收好。</p>
        </div>
      </div>
    );
  }
  return (
    <div className="gift-shell">
      <SnowCanvas density={80} />
      <button className="envelope big" onClick={() => setStage("code")} aria-label="開啟信封">
        <span className="envelope-flap" />
        <span className="ribbon-v" /><span className="ribbon-h" />
        <span className="envelope-seal"><Mail size={24} /></span>
        <span className="envelope-text">你收到一份專屬禮物<small>點按信封，輸入領取碼開啟</small></span>
      </button>
      {stage === "code" && (
        <form className="claim-form" onSubmit={(e) => { e.preventDefault(); unlock(); }}>
          <label><Lock size={16} /> 領取碼
            <input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="例如 ABCD-2345" autoComplete="off" required />
          </label>
          {error && <p className="error" role="alert">{error}</p>}
          <button className="btn gold big" type="submit" disabled={busy}>{busy ? "開啟中…" : "開啟禮物"}</button>
          <p className="privacy-note"><ShieldCheck size={15} /> 領取碼只用來解密這份禮物，不會被儲存。
            雲端密文長期保留至寄件人撤銷刪除；若這份禮物涉及濫用，可提出刪除請求或檢舉。</p>
          <ReportBox giftId={giftId} />
        </form>
      )}
    </div>
  );
}

function ReportBox({ giftId }: { giftId: string }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [sent, setSent] = useState(false);
  if (sent) return <p className="success" role="status">已收到你的刪除請求／檢舉，我們會查核處理。</p>;
  if (!open) return (
    <button type="button" className="btn ghost small" onClick={() => setOpen(true)}>
      提出刪除請求 / 檢舉濫用
    </button>
  );
  return (
    <div className="report-box">
      <label>說明（不要填領取碼）
        <textarea value={reason} onChange={(e) => setReason(e.target.value)} maxLength={500} rows={3}
          placeholder="例如：這份禮物不是我同意接收的，請刪除。" />
      </label>
      <button type="button" className="btn small" disabled={!reason.trim()}
        onClick={async () => { if (await reportCloudGift(giftId, reason.trim())) setSent(true); }}>
        送出請求
      </button>
    </div>
  );
}

function DecorGrant() {
  useEffect(() => {
    try {
      const owned = JSON.parse(localStorage.getItem("habitat-decor-owned") || "[]");
      const pack = ["tree", "gift", "nuomi-cat", "candle", "lantern", "lamb", "fu", "ingot"];
      localStorage.setItem("habitat-decor-owned", JSON.stringify([...new Set([...owned, ...pack])]));
    } catch { /* ignore */ }
  }, []);
  return <p className="notice ok">已獲得專屬空間裝飾包（家具／寵物／季節裝飾），到「我的寄居所」自由擺放。</p>;
}
