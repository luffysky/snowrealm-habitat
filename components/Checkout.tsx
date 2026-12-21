"use client";
import { useEffect, useState } from "react";

type Provider = { id: string; label: string; enabled: boolean };
const TIERS = [
  ["dynamic", "動態賀卡 NT$49"], ["interactive", "互動賀卡 NT$99"],
  ["world", "沉浸式世界 NT$199"], ["pass", "月卡通行證 NT$299"],
] as const;

export default function Checkout() {
  const [providers, setProviders] = useState<Provider[]>([]);
  const [tier, setTier] = useState("interactive");
  const [provider, setProvider] = useState("ecpay");
  const [email, setEmail] = useState("");
  const [invoiceType, setInvoiceType] = useState("personal");
  const [taxId, setTaxId] = useState("");
  const [carrier, setCarrier] = useState("");
  const [msg, setMsg] = useState("");
  const inLine = typeof navigator !== "undefined" && /Line\//i.test(navigator.userAgent);

  useEffect(() => {
    fetch("/api/payments").then((r) => r.json()).then((d) => {
      setProviders(d.providers ?? []);
      // LIFF / LINE 內優先 LINE Pay
      if (inLine) setProvider("linepay");
    }).catch(() => {});
    const q = new URLSearchParams(location.search);
    if (q.get("done")) setMsg(`付款完成，訂單 ${q.get("done")}，權益已開通（登入後於會員中心查看）。`);
    if (q.get("cancel")) setMsg("已取消付款，沒有收取任何費用。");
    if (q.get("error")) setMsg("付款未完成，沒有收取任何費用，可重新嘗試。");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const pay = async () => {
    setMsg("建立訂單中…");
    const r = await fetch("/api/payments", {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ provider, tier, email, invoiceType, taxId, carrier }),
    });
    const d = await r.json().catch(() => ({}));
    if (!d.ok) { setMsg(d.message || d.error || "付款尚未啟用"); return; }
    if (d.redirectUrl) { location.href = d.redirectUrl; return; }
    if (d.form) {
      const form = document.createElement("form");
      form.method = "POST"; form.action = d.form.action;
      for (const [k, v] of Object.entries(d.form.fields)) {
        const input = document.createElement("input");
        input.type = "hidden"; input.name = k; input.value = String(v);
        form.appendChild(input);
      }
      document.body.appendChild(form); form.submit();
    }
  };

  return (
    <div className="page narrow">
      <span className="eyebrow">Checkout</span>
      <h1>結帳</h1>
      <p className="lede">聖誕首發免費體驗中；金流憑證設定完成後才會正式收費，未啟用的付款方式會誠實標示。</p>
      <section className="login-card">
        <div className="studio-form">
          <label>方案
            <select value={tier} onChange={(e) => setTier(e.target.value)}>
              {TIERS.map(([k, label]) => <option key={k} value={k}>{label}</option>)}
            </select></label>
          <label>付款方式{inLine ? "（LINE 內優先 LINE Pay）" : ""}
            <select value={provider} onChange={(e) => setProvider(e.target.value)}>
              {providers.map((p) => (
                <option key={p.id} value={p.id} disabled={!p.enabled}>
                  {p.label}{p.enabled ? "" : "（尚未啟用）"}
                </option>))}
            </select></label>
          <label>Email（寄發票與權益通知）
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" /></label>
          <label>發票
            <select value={invoiceType} onChange={(e) => setInvoiceType(e.target.value)}>
              <option value="personal">個人（二聯式）</option>
              <option value="company">公司（三聯式，填統編）</option>
              <option value="donate">捐贈</option>
            </select></label>
          {invoiceType === "company" && (
            <label>統一編號<input value={taxId} onChange={(e) => setTaxId(e.target.value)} maxLength={8} /></label>)}
          <label>手機條碼載具（選填）
            <input value={carrier} onChange={(e) => setCarrier(e.target.value)} placeholder="/ABC1234" /></label>
          <button className="btn gold" onClick={pay}>前往付款</button>
          {msg && <p role="status">{msg}</p>}
        </div>
      </section>
    </div>
  );
}
