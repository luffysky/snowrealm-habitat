"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Mail, KeyRound, LogOut, Download, Trash2, Check } from "lucide-react";
import { authClient, useSession, signOut } from "@/lib/auth-client";
import { LegalModal } from "./LegalModal";
import type { LegalDocKey } from "./Legal";
import { friendlyDevice } from "@/lib/device-name";

type Status = { configured: boolean; magicLink: boolean; passkey: boolean; google: boolean; testMode: boolean; user: { email: string; name?: string } | null };
function useStatus() {
  const [status, setStatus] = useState<Status | null>(null);
  useEffect(() => { fetch("/api/member").then((r) => r.json()).then(setStatus).catch(() => setStatus(null)); }, []);
  return status;
}

export function LoginClient() {
  const status = useStatus();
  const { data: session, isPending: sessionPending } = useSession();
  const [email, setEmail] = useState("");
  const [agree, setAgree] = useState(false);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [legalDoc, setLegalDoc] = useState<LegalDocKey | null>(null);
  const [standalone, setStandalone] = useState(false);
  useEffect(() => {
    setStandalone(window.matchMedia("(display-mode: standalone)").matches);
  }, []);
  const loggedInEmail = session?.user?.email ?? status?.user?.email ?? "";
  useEffect(() => {
    if (!loggedInEmail) return;
    const t = setTimeout(() => { location.replace("/account"); }, 900);
    return () => clearTimeout(t);
  }, [loggedInEmail]);

  async function magic(e: React.FormEvent) {
    e.preventDefault();
    if (!agree) { setMsg("請先勾選同意隱私政策與服務條款。"); return; }
    setBusy(true); setMsg("");
    localStorage.setItem("habitat-consent-pending", "1");
    const { error } = await authClient.signIn.magicLink({ email, callbackURL: "/account" });
    setBusy(false);
    setMsg(error ? `寄送失敗：${error.message ?? "請稍後再試"}` : "登入連結已寄出，10 分鐘內有效，請查看信箱。");
  }
  async function passkey() {
    if (!agree) { setMsg("請先勾選同意隱私政策與服務條款。"); return; }
    localStorage.setItem("habitat-consent-pending", "1");
    const { error } = await authClient.signIn.passkey();
    if (error) setMsg(`Passkey 登入失敗：${error.message ?? "此裝置可能尚未註冊 Passkey"}`);
    else location.href = "/account";
  }
  async function google() {
    if (!agree) { setMsg("請先勾選同意隱私政策與服務條款。"); return; }
    localStorage.setItem("habitat-consent-pending", "1");
    await authClient.signIn.social({
      provider: "google",
      callbackURL: `/account?intent=${standalone ? "pwa" : "web"}`,
    });
  }

  return (
    <div className="page narrow login-page">
      <div className="login-head">
        <span className="eyebrow">SnowRealm Habitat</span>
        <h1>會員登入</h1>
        <p className="lede">不註冊也能做卡送卡。登入後可跨裝置收藏與同步；禮物仍以領取碼加密，帳號被盜也解不開你的禮物。</p>
      </div>
      <section className="login-card">
        {loggedInEmail ? (
          <>
            <p className="success" role="status">
              <Check size={16} /> 已登入：{session?.user?.name || loggedInEmail}
              <br /><small>{loggedInEmail}，正在前往會員中心…</small>
            </p>
            <div className="login-alt">
              <Link className="btn gold" href="/account">進會員中心</Link>
              <button className="btn ghost" onClick={async () => { await signOut(); location.reload(); }}>
                <LogOut size={16} /> 登出換帳號
              </button>
            </div>
          </>
        ) : sessionPending && !status ? <p>檢查登入狀態中…</p> : (<>
        {status && !status.configured && (
          <p className="notice" role="status">會員系統尚未啟用（資料庫尚未配置），目前無法登入；訪客功能完全不受影響。</p>
        )}
        {status?.testMode && <p className="notice">測試模式：魔法連結不會真的寄信。</p>}
        <p className="privacy-note">
          {standalone
            ? "你正在 App（PWA）內登入：選完 Google 帳號會回到這個 App 完成，不用切回瀏覽器。"
            : "你正在瀏覽器登入：選完 Google 帳號會回到這個瀏覽器分頁完成。若中途被自動打開 App，請回來這個分頁，登入狀態以這裡為準。"}
        </p>
        <form className="login-form" onSubmit={magic}>
          <label className="login-field">
            <span><Mail size={16} /> Email</span>
            <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" disabled={!status?.magicLink} autoComplete="email" />
          </label>
          <label className="login-agree">
            <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} />
            <span>我已閱讀並同意<button type="button" className="legal-inline-link" onClick={(e) => { e.preventDefault(); setLegalDoc("privacy"); }}>隱私政策</button>與<button type="button" className="legal-inline-link" onClick={(e) => { e.preventDefault(); setLegalDoc("terms"); }}>服務條款</button>（未滿 13 歲需家長同意）</span>
          </label>
          <button className="btn gold login-submit" type="submit" disabled={busy || !status?.magicLink}>{busy ? "寄送中…" : "寄登入連結到信箱"}</button>
        </form>
        <div className="login-divider"><span>或用其他方式登入</span></div>
        <div className="login-alt">
          <button className="btn ghost" onClick={passkey} disabled={!status?.passkey}><KeyRound size={16} /> Passkey 登入</button>
          <button className="btn ghost" onClick={google} disabled={!status?.google}>Google 登入{status && !status.google ? "（尚未啟用）" : ""}</button>
        </div>
        {msg && <p className="success" role="status">{msg}</p>}
        <p className="legal-extra-links">
          <button type="button" className="legal-inline-link" onClick={() => setLegalDoc("cookies")}>Cookie 說明</button>
          <button type="button" className="legal-inline-link" onClick={() => setLegalDoc("copyright")}>版權與檢舉</button>
        </p>
        </>)}
      </section>
      <LegalModal doc={legalDoc} onSelect={setLegalDoc} onClose={() => setLegalDoc(null)} />
    </div>
  );
}

export function MemberAccount() {
  const status = useStatus();
  const { data: session } = useSession();
  const [name, setName] = useState("");
  const [msg, setMsg] = useState("");
  const [sessions, setSessions] = useState<any[]>([]);
  const [consents, setConsents] = useState<any[]>([]);
  const user = session?.user ?? status?.user;

  useEffect(() => { if (user?.name) setName(user.name); }, [user?.name]);
  useEffect(() => {
    if (!user) return;
    if (localStorage.getItem("habitat-consent-pending")) {
      fetch("/api/member/consent", { method: "POST", headers: { "content-type": "application/json" }, body: "{}" })
        .then(() => localStorage.removeItem("habitat-consent-pending"));
    }
    authClient.listSessions().then(({ data }) => setSessions(data ?? [])).catch(() => {});
    fetch("/api/member/consent").then((r) => r.json()).then((d) => setConsents(d.consents ?? [])).catch(() => {});
  }, [user?.email]);

  if (status && !status.configured)
    return (<div className="page narrow"><h1>會員中心</h1>
      <p className="notice">會員系統尚未啟用（資料庫尚未配置）。你的收藏仍保存在這台裝置，訪客功能不受影響。</p>
      <Link className="btn" href="/collection">我的收藏</Link></div>);
  if (!user)
    return (<div className="page narrow"><h1>會員中心</h1>
      <p className="lede">登入後可跨裝置收藏與同步。不登入也能照常做卡送卡。</p>
      <Link className="btn gold" href="/login">登入 / 註冊</Link></div>);

  async function saveName(e: React.FormEvent) {
    e.preventDefault();
    const r = await fetch("/api/member", { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ name }) });
    setMsg(r.ok ? "暱稱已更新。" : "更新失敗，請稍後再試。");
  }
  async function addPasskey() {
    const { error } = await authClient.passkey.addPasskey();
    setMsg(error ? `新增 Passkey 失敗：${error.message ?? ""}` : "Passkey 已新增，之後可用指紋／臉部登入。");
  }
  async function del() {
    if (!confirm("確定刪除帳號？帳號、同步資料與雲端密文將一併刪除且無法復原。")) return;
    const r = await fetch("/api/member", { method: "DELETE" });
    if (r.ok) { await signOut().catch(() => {}); location.href = "/"; }
    else setMsg("刪除失敗，請稍後再試或聯絡客服。");
  }

  return (
    <div className="page narrow">
      <span className="eyebrow">Account</span>
      <h1>會員中心</h1>
      <p className="lede">{user.email}</p>
      <form className="studio-form" onSubmit={saveName}>
        <label>顯示暱稱<input value={name} onChange={(e) => setName(e.target.value)} maxLength={40} /></label>
        <button className="btn gold" type="submit"><Check size={16} /> 儲存暱稱</button>
      </form>
      {msg && <p className="member-msg" role="status"><Check size={17} /> {msg}</p>}
      <div className="product-actions">
        <button className="btn" onClick={addPasskey}><KeyRound size={16} /> 新增 Passkey</button>
        <a className="btn" href="/api/member?export=1"><Download size={16} /> 匯出我的資料</a>
        <button className="btn ghost" onClick={async () => { await signOut(); location.href = "/"; }}><LogOut size={16} /> 登出</button>
      </div>
      <h2>登入裝置</h2>
      {sessions.length === 0 ? <p>目前裝置登入中。</p> : (
        <ul className="session-list">{sessions.map((s) => (
          <li key={s.id}><span>{friendlyDevice(s.userAgent)} · 到期 {new Date(s.expiresAt).toLocaleDateString("zh-TW")}</span>
            <button className="btn small ghost" onClick={async () => { await authClient.revokeSession({ token: s.token }); setSessions(sessions.filter((x) => x.id !== s.id)); }}>撤銷</button></li>
        ))}</ul>
      )}
      <h2>同意紀錄</h2>
      {consents.length === 0 ? <p>尚無紀錄。</p> : (
        <ul>{consents.map((c, i) => <li key={i}>政策版本 {c.policyVersion} · {new Date(c.agreedAt).toLocaleString("zh-TW")}</li>)}</ul>
      )}
      <h2>購買紀錄</h2>
      <p>付費功能尚未上線，之後購買紀錄會顯示在這裡。</p>
      <button className="btn danger" onClick={del}><Trash2 size={16} /> 刪除帳號</button>
    </div>
  );
}
