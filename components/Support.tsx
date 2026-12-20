"use client";
import { useState } from "react";
import { Send } from "lucide-react";

export default function Support() {
  const [msgs, setMsgs] = useState<{ role: "me" | "ai"; text: string }[]>([
    { role: "ai", text: "你好，我是 SnowRealm 萬物寄居所客服助理。可以問我定價、贈送方式、隱私或企業版；答不了會轉真人。" },
  ]);
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);
  const ask = async () => {
    if (!q.trim()) return;
    setMsgs((m) => [...m, { role: "me", text: q }]);
    setQ(""); setBusy(true);
    const res = await fetch("/api/ai/support", {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ question: q }),
    }).catch(() => null);
    const data = await res?.json().catch(() => ({}));
    setMsgs((m) => [...m, { role: "ai", text: data.answer ?? "暫時無法回覆，請寄 service@snowrealm.pet。" }]);
    setBusy(false);
  };
  return (
    <div className="page narrow">
      <span className="eyebrow">SnowRealm Support</span>
      <h1>客服</h1>
      <div className="support-chat">
        {msgs.map((m, i) => <div key={i} className={`support-msg${m.role === "me" ? " me" : ""}`}>{m.text}</div>)}
        <span className="copy-row">
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="輸入你的問題"
            onKeyDown={(e) => { if (e.key === "Enter") ask(); }} />
          <button type="button" className="btn gold" disabled={busy} onClick={ask}><Send size={16} /> 送出</button>
        </span>
        <p className="privacy-note">AI 客服只依站上事實回答，不編造價格與承諾；對話不用于訓練。真人客服：service@snowrealm.pet。</p>
      </div>
    </div>
  );
}
