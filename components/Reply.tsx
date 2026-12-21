"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Heart, Trash2, Flag, Send } from "lucide-react";
import { encryptGift, decryptGift, hashClaimCode } from "@/lib/gift-crypto";
import { loadSent, removeSent, type SentGift } from "@/lib/store";
import { getProduct } from "@/lib/products";

const PRESET_REPLIES = [
  "謝謝你，我收到了，心裡暖暖的。",
  "這份心意我會好好收藏，聖誕快樂！",
  "打開的瞬間笑了出來，謝謝你想到我。",
  "收到！明年換我送你一份。",
];

/** 收件人回覆：內容以領取碼在瀏覽器端加密，伺服器只存密文，不是公開留言牆。 */
export function ReplyBox({ giftId, code, senderName, productSlug }: {
  giftId: string; code: string; senderName: string; productSlug: string;
}) {
  const [text, setText] = useState(PRESET_REPLIES[0]);
  const [state, setState] = useState<"" | "sending" | "done" | "error">("");
  const send = async () => {
    const msg = text.trim().slice(0, 200);
    if (!msg) return;
    setState("sending");
    try {
      const cipher = await encryptGift({ reply: msg, at: new Date().toISOString() }, code);
      const res = await fetch("/api/replies", {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({
          action: "create", giftId, cipher,
          claimCodeHash: await hashClaimCode(code, giftId),
        }),
      });
      const data = await res.json().catch(() => ({}));
      setState(data.created ? "done" : "error");
    } catch { setState("error"); }
  };
  if (state === "done") return (
    <div className="reply-box"><p className="success" role="status">
      回覆已加密送出，{senderName} 會在自己的寄居所看到。</p></div>
  );
  return (
    <div className="reply-box">
      <h3><Heart size={17} /> 回一句謝謝給 {senderName}</h3>
      <div className="preset-row">
        {PRESET_REPLIES.map((r) => (
          <button key={r} type="button" className={text === r ? "chip active" : "chip"} onClick={() => setText(r)}>
            {r.slice(0, 12)}…
          </button>
        ))}
      </div>
      <textarea value={text} onChange={(e) => setText(e.target.value)} maxLength={200} rows={3}
        aria-label="回覆內容" placeholder="寫一句你想回的話（200 字內）" />
      <div className="preset-row">
        <button type="button" className="btn gold" disabled={state === "sending" || !text.trim()} onClick={send}>
          <Send size={15} /> {state === "sending" ? "送出中…" : "加密送出回覆"}
        </button>
        <Link className="btn ghost" href={`/studio/${productSlug}`}>回送一張卡</Link>
      </div>
      <p className="privacy-note">回覆在你的裝置上以領取碼加密後才送出，伺服器只存密文；
        只有寄件人看得到，不是公開留言牆。</p>
      {state === "error" && <p className="error" role="alert">
        回覆送不出去（這份禮物可能未登記雲端或已撤銷）。你仍可回送一張卡表達心意。</p>}
    </div>
  );
}

interface ReplyRow { id: number; cipher: string; created_at: string; text?: string }

/** 寄件人：在收藏/寄居所看自己送出的禮物與收到的加密回覆（本機以領取碼解密）。 */
export function SentGifts() {
  const [sent, setSent] = useState<SentGift[]>([]);
  const [replies, setReplies] = useState<Record<string, ReplyRow[]>>({});
  const [note, setNote] = useState("");
  const [opened, setOpened] = useState<Record<string, string | null>>({});
  useEffect(() => {
    const list = loadSent();
    setSent(list);
    if (list.length) {
      fetch("/api/gift-status", {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ giftIds: list.map((g) => g.giftId) }),
      }).then((r) => r.json()).then((d) => setOpened(d.statuses ?? {})).catch(() => {});
    }
  }, []);

  const loadReplies = async (g: SentGift) => {
    setNote("");
    try {
      const res = await fetch("/api/replies", {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ action: "list", giftId: g.giftId, ownerToken: g.ownerToken }),
      });
      const data = await res.json().catch(() => ({}));
      if (!data.replies) { setNote("回覆服務尚未啟用或這份禮物未登記雲端。"); return; }
      const rows: ReplyRow[] = [];
      for (const r of data.replies as ReplyRow[]) {
        try {
          const plain = await decryptGift(r.cipher, g.code) as { reply?: string };
          rows.push({ ...r, text: plain.reply ?? "（無法讀取）" });
        } catch { rows.push({ ...r, text: "（解密失敗）" }); }
      }
      setReplies((prev) => ({ ...prev, [g.giftId]: rows }));
      if (!rows.length) setNote("還沒有收到回覆。");
    } catch { setNote("讀取回覆失敗，請稍後再試。"); }
  };

  const resetBinding = async (g: SentGift) => {
    setNote("");
    const res = await fetch("/api/gifts", {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ action: "reset-binding", giftId: g.giftId, ownerToken: g.ownerToken }),
    }).catch(() => null);
    const ok = res ? Boolean((await res.json().catch(() => ({}))).reset) : false;
    setNote(ok
      ? `已重置「給 ${g.recipient}」的領取綁定：下一個用領取碼解鎖的人會重新綁定。`
      : "重置失敗：這份禮物可能未登記雲端或已撤銷。");
  };

  const act = async (g: SentGift, replyId: number, action: "delete" | "report") => {
    await fetch("/api/replies", {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ action, giftId: g.giftId, ownerToken: g.ownerToken, replyId, reason: "寄件人檢舉不當回覆" }),
    }).catch(() => {});
    setReplies((prev) => ({ ...prev, [g.giftId]: (prev[g.giftId] ?? []).filter((r) => r.id !== replyId) }));
  };

  if (!sent.length) return null;
  return (
    <section className="section">
      <h2>我送出的禮物</h2>
      <p className="privacy-note">收件人的回覆以領取碼加密，只有你這台裝置能解密閱讀。已開啟狀態只記錄首次開啟時間，不追蹤收件人裝置。</p>
      {note && <p className="privacy-note" role="status">{note}</p>}
      <div className="sent-list">
        {sent.map((g) => (
          <article key={g.giftId} className="feature-card">
            <h3>{getProduct(g.productSlug)?.name ?? g.productSlug} · 給 {g.recipient}</h3>
            <small>{new Date(g.createdAt).toLocaleString("zh-TW")}
              {g.claimMode === "exclusive" ? " · 專屬一人" : g.claimMode === "shareable" ? " · 可轉發" : ""}</small>
            <p>{opened[g.giftId]
              ? <span className="opened-badge">已開啟 · {new Date(opened[g.giftId] as string).toLocaleString("zh-TW")}</span>
              : <span className="unopened-badge">尚未開啟</span>}</p>
            <div className="preset-row">
              <button type="button" className="btn ghost small" onClick={() => loadReplies(g)}>查看回覆</button>
              {g.claimMode === "exclusive" && (
                <button type="button" className="btn ghost small" onClick={() => resetBinding(g)}>
                  重置領取綁定（對方換手機時）
                </button>
              )}
              <button type="button" className="btn ghost small danger"
                onClick={() => setSent(removeSent(g.giftId))}>移除紀錄</button>
            </div>
            {(replies[g.giftId] ?? []).map((r) => (
              <div key={r.id} className="reply-row">
                <p>{r.text}</p>
                <small>{new Date(r.created_at).toLocaleString("zh-TW")}</small>
                <span className="preset-row">
                  <button type="button" className="btn ghost small" onClick={() => act(g, r.id, "delete")}>
                    <Trash2 size={13} /> 刪除
                  </button>
                  <button type="button" className="btn ghost small danger" onClick={() => act(g, r.id, "report")}>
                    <Flag size={13} /> 檢舉並刪除
                  </button>
                </span>
              </div>
            ))}
          </article>
        ))}
      </div>
    </section>
  );
}
