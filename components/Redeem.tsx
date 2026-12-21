"use client";
import { useState } from "react";

export default function Redeem() {
  const [tab, setTab] = useState<"code" | "gumroad" | "etsy">("code");
  const [code, setCode] = useState("");
  const [email, setEmail] = useState("");
  const [msg, setMsg] = useState("");
  const submit = async () => {
    setMsg("兌換中…");
    const body = tab === "gumroad" ? { action: "gumroad", licenseKey: code }
      : tab === "etsy" ? { action: "etsy-order", orderId: code, email }
      : { code };
    const r = await fetch("/api/redeem", {
      method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body),
    });
    const d = await r.json().catch(() => ({}));
    if (d.ok && d.pending) { setMsg(d.message); return; }
    if (d.ok) {
      const list = JSON.parse(localStorage.getItem("habitat-entitlements") || "[]");
      list.push({ tier: d.tier, at: d.redeemedAt });
      localStorage.setItem("habitat-entitlements", JSON.stringify(list));
      if (d.tier === "pass") localStorage.setItem("habitat-pass-until", new Date(Date.now() + 30 * 86400000).toISOString());
      setMsg(`兌換成功：已解鎖 ${d.tier} 權益。`);
    } else setMsg(d.error || "兌換失敗");
  };
  return (
    <div className="studio-form">
      <div className="preset-row">
        <button className={tab === "code" ? "chip active" : "chip"} onClick={() => setTab("code")}>兌換碼</button>
        <button className={tab === "gumroad" ? "chip active" : "chip"} onClick={() => setTab("gumroad")}>Gumroad license key</button>
        <button className={tab === "etsy" ? "chip active" : "chip"} onClick={() => setTab("etsy")}>Etsy 訂單號</button>
      </div>
      <label>
        {tab === "code" ? "兌換碼" : tab === "gumroad" ? "Gumroad license key" : "Etsy 訂單號"}
        <input value={code} onChange={(e) => setCode(tab === "code" ? e.target.value.toUpperCase() : e.target.value)}
          placeholder={tab === "code" ? "INT-XXXX-XXXX-XXXX-000" : tab === "gumroad" ? "XXXXXXXX-XXXXXXXX-XXXXXXXX-XXXXXXXX" : "訂單編號"} />
      </label>
      {tab === "etsy" && (
        <label>購買 email<input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" /></label>
      )}
      <button className="btn gold" onClick={submit}>{tab === "etsy" ? "送出核對申請" : "兌換"}</button>
      {msg && <p role="status">{msg}</p>}
      <p className="privacy-note">
        {tab === "gumroad"
          ? "在 Gumroad 購買後收到的 license key 直接貼上驗證，一組只能兌換一次；退款或爭議訂單無法兌換。"
          : tab === "etsy"
          ? "填 Etsy 訂單號與購買 email 申請核對，核准後寄兌換碼到你的 email。"
          : "在 Etsy／Gumroad／Payhip 購買後會收到兌換碼，一組只能兌換一次。"}
      </p>
    </div>
  );
}
