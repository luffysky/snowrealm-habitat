"use client";
import { useEffect, useState } from "react";
import { Users, Send } from "lucide-react";
import { encryptGift, hashClaimCode } from "@/lib/gift-crypto";
import { compressImage } from "@/lib/media-library";

// 多人共創邀請頁：朋友免註冊留言/貼照片，加密提交，寄件人審核。
export default function CocreateClient({ inviteId }: { inviteId: string }) {
  const [key, setKey] = useState("");
  const [ownerToken, setOwnerToken] = useState("");
  const [to, setTo] = useState("重要的人");
  const [name, setName] = useState("");
  const [text, setText] = useState("");
  const [photo, setPhoto] = useState<string | null>(null);
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">("idle");
  useEffect(() => {
    const hash = new URLSearchParams(window.location.hash.slice(1));
    setKey(hash.get("k") ?? "");
    setOwnerToken(hash.get("o") ?? "");
    setTo(hash.get("to") ?? "重要的人");
  }, []);
  const submit = async () => {
    setState("sending");
    try {
      const cipher = await encryptGift({ name: name.trim(), text: text.trim(), photo } as any, key);
      const res = await fetch("/api/cocreate", {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({
          action: "submit", inviteId, cipher,
          ownerTokenHash: await hashClaimCode(ownerToken, inviteId).catch(() => ""),
        }),
      });
      const data = await res.json().catch(() => ({}));
      setState(res.ok && data.stored ? "done" : "error");
    } catch { setState("error"); }
  };
  if (!key) return <div className="page narrow"><h1>邀請連結不完整</h1><p>請向寄件人重新索取完整共創邀請連結。</p></div>;
  return (
    <div className="page narrow">
      <span className="eyebrow">SnowRealm Cards · 多人共創</span>
      <h1><Users size={26} /> 一起為{to}準備祝福</h1>
      <p className="lede">免註冊，寫下你的留言，寄件人審核後會加入禮物，{to}開啟時一起看到。</p>
      {state === "done" ? (
        <p className="notice ok">留言已加密送出，謝謝你一起參與。</p>
      ) : (
        <form className="business-form" onSubmit={(e) => { e.preventDefault(); submit(); }}>
          <label>你的名字<input required value={name} onChange={(e) => setName(e.target.value)} maxLength={40} /></label>
          <label>留言<textarea required rows={4} value={text} onChange={(e) => setText(e.target.value)} maxLength={500} /></label>
          <label>照片（選填）
            <input type="file" accept="image/*" onChange={async (e) => {
              const f = e.target.files?.[0];
              if (f) setPhoto(await compressImage(f).then((r) => r.dataUrl).catch(() => null));
            }} />
          </label>
          {photo && /* eslint-disable-next-line @next/next/no-img-element */ <img src={photo} alt="" className="cocreate-photo" />}
          <button type="submit" className="btn gold big" disabled={state === "sending"}>
            <Send size={16} /> {state === "sending" ? "送出中…" : "加密送出留言"}
          </button>
          {state === "error" && <p className="error">送出失敗（服務未啟用或太頻繁），請稍後再試。</p>}
        </form>
      )}
      <p className="privacy-note">留言在你的裝置上加密後才送出，伺服器只存密文；寄件人可審核刪除不當內容。</p>
    </div>
  );
}
