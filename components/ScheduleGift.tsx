"use client";
import { useState } from "react";
import { CalendarClock, Mail } from "lucide-react";

// 排程寄送 + 已開啟 email 通知設定（建立禮物後）
export default function ScheduleGift({ giftId, link, senderName }: {
  giftId: string; link: string; senderName: string;
}) {
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const [mode, setMode] = useState<"now" | "schedule">("now");
  const [recipientEmail, setRecipientEmail] = useState("");
  const [senderEmail, setSenderEmail] = useState("");
  const [when, setWhen] = useState("");
  const [consent, setConsent] = useState(false);
  const [state, setState] = useState<"idle" | "sending" | "done" | "error" | "cancelled">("idle");
  const [scheduleId, setScheduleId] = useState<number | null>(null);
  const [cancelToken, setCancelToken] = useState("");

  const submit = async () => {
    setState("sending");
    try {
      const res = await fetch("/api/schedule-gift", {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({
          giftId, giftLink: link, recipientEmail, senderEmail, senderName,
          sendAt: new Date(when).toISOString(), consent,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.stored) {
        setScheduleId(data.id); setCancelToken(data.cancelToken); setState("done");
      } else setState("error");
    } catch { setState("error"); }
  };
  const cancel = async () => {
    const res = await fetch("/api/schedule-gift", {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ action: "cancel", id: scheduleId, cancelToken }),
    }).catch(() => null);
    const data = await res?.json().catch(() => ({}));
    if (data?.cancelled) setState("cancelled");
  };
  const setNotifyOnly = async () => {
    setState("sending");
    try {
      const res = await fetch("/api/gift-status", {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ action: "set-notify", giftId, email: senderEmail }),
      });
      setState(res.ok ? "done" : "error");
    } catch { setState("error"); }
  };

  return (
    <div className="schedule-box">
      <h4><CalendarClock size={17} /> 寄送方式</h4>
      <div className="preset-row">
        <button type="button" className={mode === "now" ? "chip active" : "chip"} onClick={() => setMode("now")}>立即自己傳</button>
        <button type="button" className={mode === "schedule" ? "chip active" : "chip"} onClick={() => setMode("schedule")}>排程 email 寄送</button>
      </div>
      {mode === "schedule" && state !== "done" && state !== "cancelled" && (
        <div className="schedule-form">
          <label>收件人 Email
            <input type="email" value={recipientEmail} onChange={(e) => setRecipientEmail(e.target.value)} placeholder="收件人的 Email" />
          </label>
          <label>寄送日期時間（你的時區：{tz}）
            <input type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} />
          </label>
          <label>你的 Email（選填：對方開啟時通知你）
            <input type="email" value={senderEmail} onChange={(e) => setSenderEmail(e.target.value)} placeholder="開啟通知寄到這裡" />
          </label>
          <label className="consent-row">
            <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
            <span>我同意由 SnowRealm Habitat（service@snowrealm.pet）在排程時間寄送禮物連結到收件人 Email。領取碼不會進信件，我會另外傳給收件人。</span>
          </label>
          <button type="button" className="btn gold" disabled={!consent || !recipientEmail || !when || state === "sending"} onClick={submit}>
            <Mail size={16} /> {state === "sending" ? "設定中…" : "設定排程寄送"}
          </button>
          {state === "error" && <p className="error">排程設定失敗（資料庫可能尚未啟用），請改用立即自己傳。</p>}
        </div>
      )}
      {mode === "now" && state !== "done" && (
        <div className="schedule-form">
          <label>你的 Email（選填：對方開啟時通知你）
            <span className="copy-row">
              <input type="email" value={senderEmail} onChange={(e) => setSenderEmail(e.target.value)} placeholder="開啟通知寄到這裡" />
              <button type="button" className="btn small" disabled={!senderEmail || state === "sending"} onClick={setNotifyOnly}>設定通知</button>
            </span>
          </label>
          {state === "error" && <p className="error">通知設定失敗，請稍後再試。</p>}
        </div>
      )}
      {state === "done" && (
        <p className="success" role="status">
          {mode === "schedule"
            ? `排程已設定：${new Date(when).toLocaleString("zh-TW")}（${tz}）寄到 ${recipientEmail}。記得另外把領取碼傳給收件人。`
            : "開啟通知已設定，對方首次開啟時會寄 email 通知你。"}
          {mode === "schedule" && scheduleId && (
            <button type="button" className="btn ghost small danger" onClick={cancel}>取消排程</button>
          )}
        </p>
      )}
      {state === "cancelled" && <p className="privacy-note" role="status">排程已取消，不會寄出。</p>}
    </div>
  );
}
