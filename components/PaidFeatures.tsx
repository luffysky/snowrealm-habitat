"use client";
import { useEffect, useRef, useState } from "react";
import { Mic, Square, Trash2, Users, Timer, Sofa, RefreshCw, Check } from "lucide-react";
import type { CardDesign } from "@/lib/design";
import { encryptGift, decryptGift, generateGiftId, hashClaimCode } from "@/lib/gift-crypto";
import { compressImage } from "@/lib/media-library";

// 付費功能四樣（聖誕首發免費體驗）：語音留言 / 多人共創 / 倒數開啟 / 空間裝飾
export const PaidBadge = () => <span className="paid-badge">付費功能・聖誕首發免費體驗</span>;

export default function PaidFeatures({ design, setDesign, recipient }: {
  design: CardDesign; setDesign: (d: CardDesign) => void; recipient: string;
}) {
  return (
    <section className="paid-features">
      <h3>進階功能 <PaidBadge /></h3>
      <VoiceRecorder design={design} setDesign={setDesign} />
      <CocreatePanel design={design} setDesign={setDesign} recipient={recipient} />
      <CountdownSetter design={design} setDesign={setDesign} />
      <label className="consent-row">
        <input type="checkbox" checked={Boolean(design.decorPack)}
          onChange={(e) => setDesign({ ...design, decorPack: e.target.checked })} />
        <span><Sofa size={15} /> 附專屬空間裝飾包（家具／寵物／季節裝飾，收件人收藏進寄居所後可自由擺放）</span>
      </label>
    </section>
  );
}

function VoiceRecorder({ design, setDesign }: { design: CardDesign; setDesign: (d: CardDesign) => void }) {
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [error, setError] = useState("");
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const stop = () => {
    recorderRef.current?.stop();
    if (timerRef.current) clearInterval(timerRef.current);
    setRecording(false);
  };
  const start = async () => {
    setError("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mime = MediaRecorder.isTypeSupported("audio/webm;codecs=opus") ? "audio/webm;codecs=opus" : "";
      const rec = new MediaRecorder(stream, mime ? { mimeType: mime, audioBitsPerSecond: 32000 } : undefined);
      chunksRef.current = [];
      rec.ondataavailable = (e) => chunksRef.current.push(e.data);
      rec.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunksRef.current, { type: rec.mimeType || "audio/webm" });
        const reader = new FileReader();
        reader.onload = () => setDesign({ ...design, voiceDataUrl: String(reader.result) });
        reader.readAsDataURL(blob);
      };
      recorderRef.current = rec;
      rec.start();
      setRecording(true); setSeconds(0);
      timerRef.current = setInterval(() => {
        setSeconds((s) => { if (s >= 59) stop(); return s + 1; });
      }, 1000);
    } catch {
      setError("麥克風權限被拒絕，無法錄音。請在瀏覽器設定允許麥克風後再試，或略過語音留言。");
    }
  };
  return (
    <div className="paid-block">
      <h4><Mic size={16} /> 語音留言（最長 60 秒）</h4>
      {design.voiceDataUrl ? (
        <div className="preset-row">
          <audio controls src={design.voiceDataUrl} />
          <button type="button" className="btn ghost small" onClick={start}>重錄</button>
          <button type="button" className="btn ghost small danger"
            onClick={() => setDesign({ ...design, voiceDataUrl: null })}><Trash2 size={14} /> 刪除</button>
        </div>
      ) : (
        <button type="button" className="btn ghost" onClick={recording ? stop : start}>
          {recording ? <><Square size={15} /> 停止錄音（{seconds}s / 60s）</> : <><Mic size={15} /> 開始錄音</>}
        </button>
      )}
      <p className="privacy-note">錄音只存在你的裝置，建立禮物時加密傳送，收件人揭曉後播放；匯出影片會帶上語音軌。</p>
      {error && <p className="error" role="alert">{error}</p>}
    </div>
  );
}

function CocreatePanel({ design, setDesign, recipient }: {
  design: CardDesign; setDesign: (d: CardDesign) => void; recipient: string;
}) {
  const [invite, setInvite] = useState<{ id: string; key: string; ownerToken: string } | null>(null);
  const [items, setItems] = useState<{ id: number; name: string; text: string; photo?: string | null }[]>([]);
  const [note, setNote] = useState("");
  const makeInvite = () => {
    const inv = { id: generateGiftId(), key: generateGiftId() + generateGiftId(), ownerToken: generateGiftId() + generateGiftId() };
    setInvite(inv);
    localStorage.setItem(`habitat-cocreate-${inv.id}`, JSON.stringify(inv));
  };
  const link = invite ? `${window.location.origin}/cocreate/${invite.id}#k=${invite.key}&o=${invite.ownerToken}&to=${encodeURIComponent(recipient || "重要的人")}` : "";
  const refresh = async () => {
    if (!invite) return;
    const res = await fetch("/api/cocreate", {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ action: "list", inviteId: invite.id, ownerToken: invite.ownerToken }),
    }).catch(() => null);
    const data = await res?.json().catch(() => ({}));
    if (!data.items) { setNote("共創服務尚未啟用（資料庫未配置）。"); return; }
    const decoded = [];
    for (const it of data.items) {
      try {
        const plain = await decryptGift(it.cipher, invite.key) as any;
        decoded.push({ id: it.id, name: plain.name, text: plain.text, photo: plain.photo ?? null });
      } catch { /* 解密失敗略過 */ }
    }
    setItems(decoded);
    setNote(decoded.length ? `收到 ${decoded.length} 則共創留言，勾選後加入禮物。` : "還沒有朋友留言，把邀請連結傳給他們吧。");
  };
  const remove = async (id: number) => {
    if (!invite) return;
    await fetch("/api/cocreate", {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ action: "delete", inviteId: invite.id, ownerToken: invite.ownerToken, id }),
    }).catch(() => {});
    setItems(items.filter((i) => i.id !== id));
  };
  const approveAll = () => {
    setDesign({ ...design, cocreation: items.map(({ name, text, photo }) => ({ name, text, photo })) });
    setNote(`已把 ${items.length} 則留言加入禮物，收件人開啟時會看到全部。`);
  };
  return (
    <div className="paid-block">
      <h4><Users size={16} /> 多人共創</h4>
      <p className="privacy-note">產生邀請連結，朋友免註冊留言／貼照片（各自加密提交），你審核後加入禮物。已加入 {(design.cocreation ?? []).length} 則。</p>
      {!invite ? (
        <button type="button" className="btn ghost" onClick={makeInvite}>產生共創邀請連結</button>
      ) : (
        <>
          <span className="copy-row">
            <input readOnly value={link} onFocus={(e) => e.target.select()} />
            <button type="button" className="btn small" onClick={() => navigator.clipboard.writeText(link).catch(() => {})}>複製</button>
          </span>
          <div className="preset-row">
            <button type="button" className="btn ghost small" onClick={refresh}><RefreshCw size={14} /> 查看朋友留言</button>
            {items.length > 0 && <button type="button" className="btn gold small" onClick={approveAll}><Check size={14} /> 全部加入禮物</button>}
          </div>
          {items.map((i) => (
            <div key={i.id} className="reply-row">
              <p><strong>{i.name}</strong>：{i.text}</p>
              {i.photo && /* eslint-disable-next-line @next/next/no-img-element */ <img src={i.photo} alt="" className="cocreate-photo" />}
              <button type="button" className="btn ghost small danger" onClick={() => remove(i.id)}><Trash2 size={13} /> 刪除／檢舉</button>
            </div>
          ))}
        </>
      )}
      {note && <p className="privacy-note" role="status">{note}</p>}
    </div>
  );
}

function CountdownSetter({ design, setDesign }: { design: CardDesign; setDesign: (d: CardDesign) => void }) {
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const value = design.unlockAt ? design.unlockAt.slice(0, 16) : "";
  return (
    <div className="paid-block">
      <h4><Timer size={16} /> 倒數開啟</h4>
      <label>解鎖時間（你的時區：{tz}；留空 = 立即可開）
        <input type="datetime-local" value={value}
          onChange={(e) => setDesign({ ...design, unlockAt: e.target.value ? new Date(e.target.value).toISOString() : null })} />
      </label>
      <p className="privacy-note">時間到之前收件人只看到倒數畫面；以伺服器時間為準，改手機時鐘也打不開。可搭配排程寄送。</p>
    </div>
  );
}
