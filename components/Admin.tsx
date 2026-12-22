"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { STAGE_LABELS, INQUIRY_STAGES } from "@/lib/admin-roles";
import { CHANNELS, CHANNEL_LABELS, CURRENCIES, csvToEntries } from "@/lib/revenue";

type Any = Record<string, any>;
// 兌換碼伺服器只存 hash，明文只在產生當下回傳一次；暫存本機瀏覽器避免重新整理就遺失整批。
const PENDING_CODES_KEY = "habitat-admin-pending-codes-v1";
type PendingCodes = { codes: string[]; tier: string; batch: string; generatedAt: string };
function loadPendingCodes(): PendingCodes | null {
  try {
    const raw = localStorage.getItem(PENDING_CODES_KEY);
    if (!raw) return null;
    const d = JSON.parse(raw);
    if (!Array.isArray(d?.codes) || !d.codes.length ||
      !d.codes.every((c: unknown) => typeof c === "string" && c.length > 0)) return null;
    return { codes: d.codes, tier: String(d.tier ?? ""), batch: String(d.batch ?? ""),
      generatedAt: String(d.generatedAt ?? "") };
  } catch { return null; }
}
function savePendingCodes(p: PendingCodes): boolean {
  try { localStorage.setItem(PENDING_CODES_KEY, JSON.stringify(p)); return true; }
  catch { return false; }
}
function clearPendingCodes() {
  try { localStorage.removeItem(PENDING_CODES_KEY); } catch { /* 忽略，畫面仍清除 */ }
}
const TABS = [
  ["dashboard", "儀表板"], ["crm", "CRM 客戶"], ["inquiries", "企業管道"],
  ["users", "使用者"], ["orders", "訂單／兌換"], ["revenue", "外部收入"],
  ["erp", "ERP 商品庫存"],
  ["reports", "檢舉處理"], ["audit", "稽核紀錄"],
] as const;

export default function Admin() {
  const [tab, setTab] = useState<string>("dashboard");
  const [data, setData] = useState<Any | null>(null);
  const [err, setErr] = useState("");
  const [msg, setMsg] = useState("");
  const [codes, setCodes] = useState<string[]>([]);
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [copied, setCopied] = useState<string>("");
  const [codesMeta, setCodesMeta] = useState<{ tier: string; batch: string; generatedAt: string }>(
    { tier: "", batch: "", generatedAt: "" });
  const [codesSaved, setCodesSaved] = useState(false);
  const [csv, setCsv] = useState<Any | null>(null);
  const [csvChannel, setCsvChannel] = useState("etsy");
  const [csvCurrency, setCsvCurrency] = useState("USD");

  const load = useCallback(async (view: string) => {
    setErr("");
    const r = await fetch(`/api/admin?view=${view}`);
    const d = await r.json().catch(() => ({}));
    if (!d.ok) { setData(null); setErr(d.error ?? "error"); return; }
    setData(d);
  }, []);
  useEffect(() => { load(tab); }, [tab, load]);
  useEffect(() => {
    const p = loadPendingCodes();
    if (!p) return;
    setCodes(p.codes); setSelected(new Set(p.codes.map((_, i) => i)));
    setCodesMeta({ tier: p.tier, batch: p.batch, generatedAt: p.generatedAt });
    setCodesSaved(true);
  }, []);

  const act = async (body: Any) => {
    setMsg("");
    const r = await fetch("/api/admin", {
      method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body),
    });
    const d = await r.json().catch(() => ({}));
    if (!d.ok) { setMsg(`操作失敗：${d.error ?? r.status}`); return d; }
    setMsg("已完成。");
    if (d.codes) {
      const meta = { tier: String(body.tier ?? ""), batch: String(body.batch ?? ""),
        generatedAt: new Date().toISOString() };
      setCodes(d.codes); setCopied(""); setSelected(new Set(d.codes.map((_: string, i: number) => i)));
      setCodesMeta(meta);
      setCodesSaved(savePendingCodes({ codes: d.codes, ...meta }));
    }
    load(tab);
    return d;
  };

  const copyText = async (text: string, mark: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.appendChild(ta); ta.select();
      document.execCommand("copy"); ta.remove();
    }
    setCopied(mark);
    setTimeout(() => setCopied((c) => (c === mark ? "" : c)), 2000);
  };
  const selectedCodes = codes.filter((_, i) => selected.has(i));
  const downloadCodes = (kind: "txt" | "csv" | "json") => {
    const list = selectedCodes; if (!list.length) return;
    const stamp = new Date().toISOString().slice(0, 16).replace(/[-:T]/g, "");
    const q = (v: string) => `"${v.replaceAll('"', '""')}"`;
    const body = kind === "txt" ? list.join("\n") + "\n"
      : kind === "csv"
        ? "code,tier,batch,generated_at\n" + list.map((c) =>
          [q(c), q(codesMeta.tier), q(codesMeta.batch), q(codesMeta.generatedAt)].join(",")).join("\n") + "\n"
        : JSON.stringify(list.map((code) => ({ code, tier: codesMeta.tier,
          batch: codesMeta.batch, generated_at: codesMeta.generatedAt })), null, 2) + "\n";
    const url = URL.createObjectURL(new Blob([body],
      { type: kind === "txt" ? "text/plain;charset=utf-8"
        : kind === "csv" ? "text/csv;charset=utf-8" : "application/json;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url; a.download = `redeem-codes-${stamp}.${kind}`; a.click();
    URL.revokeObjectURL(url);
  };

  if (err === "admin_not_configured") return (
    <div className="page narrow"><h1>管理後台</h1>
      <p className="notice">管理後台尚未啟用：請在 Vercel 環境變數設定 ADMIN_EMAILS（管理員 email，逗號分隔），
        可選 SUPPORT_EMAILS（客服）、READONLY_EMAILS（唯讀），重新部署後以該帳號登入即可使用。</p>
      <Link className="btn" href="/login">前往登入</Link></div>);
  if (err === "login_required") return (
    <div className="page narrow"><h1>管理後台</h1><p className="notice">請先登入管理員帳號。</p>
      <Link className="btn gold" href="/login">登入</Link></div>);
  if (err === "forbidden") return (
    <div className="page narrow"><h1>管理後台</h1>
      <p className="notice">此帳號不在管理員白名單內（403）。</p></div>);

  const role = data?.role ?? "";
  const canWrite = role === "admin" || role === "support";
  const isAdmin = role === "admin";

  return (
    <div className="page wide">
      <span className="eyebrow">Admin · CRM + ERP</span>
      <h1>管理後台</h1>
      <p className="lede">{data?.email ?? ""} · 角色：
        {role === "admin" ? "管理員" : role === "support" ? "客服" : role === "readonly" ? "唯讀" : "—"}
        。隱私紅線：後台只看聚合與營運資料，看不到禮物明文與領取碼。</p>
      <div className="admin-tabs">
        {TABS.map(([k, label]) => (
          <button key={k} className={tab === k ? "chip active" : "chip"} onClick={() => setTab(k)}>{label}</button>
        ))}
      </div>
      {msg && <p className="member-msg" role="status">{msg}</p>}
      {err && <p className="error">{err}</p>}
      {!data && !err && <p>載入中…</p>}

      {tab === "dashboard" && data?.stats && (
        <>
          <div className="admin-grid">
            {[["使用者", data.stats.users], ["禮物總數", data.stats.gifts], ["已領取", data.stats.claimed],
              ["專屬一人禮物", data.stats.exclusive], ["回覆", data.stats.replies],
              ["企業詢價", data.stats.inquiries], ["待處理檢舉", data.stats.reports],
              ["意願登記", data.stats.intents], ["排程待寄", data.stats.scheduled],
              ["兌換碼已兌換", `${data.stats.redeemUsed}/${data.stats.redeemTotal}`],
              ["營收 NT$", data.revenue]].map(([k, v]) => (
              <div className="admin-stat" key={String(k)}><span>{k}</span><strong>{String(v)}</strong></div>
            ))}
          </div>
          {data.note && <p className="notice">{data.note}</p>}
          <h2>企業管道階段</h2>
          <p>{(data.stages ?? []).map((s: Any) => `${STAGE_LABELS[s.stage] ?? s.stage}：${s.n}`).join(" · ") || "尚無詢價"}</p>
          <h2>盲盒獎池庫存</h2>
          <p>{(data.blind ?? []).map((b: Any) => `${b.rarity}：${b.stock}/${b.total}`).join(" · ")}</p>
        </>
      )}

      {tab === "crm" && data?.customers && (
        <>
          <p className="privacy-note">客戶來自分群：會員／企業詢價／意願登記。標籤與分群可編輯；
            寄信範本{data.emailConfigured ? "已啟用（Resend）" : "未啟用（RESEND_API_KEY 未設定）"}。</p>
          <div className="admin-scroll"><table className="admin-table"><thead>
            <tr><th>客戶</th><th>來源</th><th>標籤／分群</th><th>操作</th></tr></thead>
            <tbody>{data.customers.map((c: Any) => (
              <tr key={c.email}><td>{c.name}<br /><small>{c.email}</small></td><td>{c.source}</td>
                <td>{c.tags || "—"}{c.segment ? ` · ${c.segment}` : ""}</td>
                <td>{canWrite && <>
                  <button className="btn small ghost" onClick={() => {
                    const tags = prompt("標籤（逗號分隔）", c.tags ?? ""); if (tags === null) return;
                    const segment = prompt("分群", c.segment ?? "") ?? "";
                    act({ action: "crm-tags", email: c.email, tags, segment, note: c.note ?? "" });
                  }}>標籤</button>{" "}
                  <button className="btn small ghost" onClick={() => {
                    const note = prompt("跟進紀錄"); if (!note) return;
                    const remind = prompt("提醒日期（YYYY-MM-DD，可留空）") ?? "";
                    act({ action: "followup-add", email: c.email, note, remindAt: remind || null });
                  }}>跟進</button>{" "}
                  <button className="btn small ghost" disabled={!data.emailConfigured}
                    onClick={() => act({ action: "email-send", to: c.email, template: "followup" })}>寄跟進信</button>
                </>}</td></tr>
            ))}</tbody></table></div>
          <h2>待跟進提醒</h2>
          {(data.followups ?? []).length === 0 ? <p>沒有待跟進事項。</p> : (
            <ul>{data.followups.map((f: Any) => (
              <li key={f.id}>{f.email}：{f.note}
                {f.remind_at ? `（提醒 ${new Date(f.remind_at).toLocaleDateString("zh-TW")}）` : ""}
                {canWrite && <button className="btn small ghost" onClick={() => act({ action: "followup-done", id: f.id })}>完成</button>}
              </li>))}</ul>)}
        </>
      )}

      {tab === "inquiries" && data?.inquiries && (
        <div className="admin-scroll"><table className="admin-table"><thead>
          <tr><th>公司／聯絡人</th><th>數量／需求</th><th>階段</th><th>操作</th></tr></thead>
          <tbody>{data.inquiries.map((i: Any) => (
            <tr key={i.id}><td>{i.company}<br /><small>{i.contact_name} · {i.contact}</small></td>
              <td>{i.quantity}<br /><small>{i.needs}</small></td>
              <td>{STAGE_LABELS[i.stage] ?? i.stage}</td>
              <td>{canWrite && <select value={i.stage} onChange={(e) =>
                act({ action: "inquiry-stage", id: i.id, stage: e.target.value })}>
                {INQUIRY_STAGES.map((s) => <option key={s} value={s}>{STAGE_LABELS[s]}</option>)}
              </select>}</td></tr>
          ))}</tbody></table></div>
      )}

      {tab === "users" && data?.users && (
        <div className="admin-scroll"><table className="admin-table"><thead>
          <tr><th>使用者</th><th>註冊</th><th>狀態</th><th>操作</th></tr></thead>
          <tbody>{data.users.map((u: Any) => (
            <tr key={u.id}><td>{u.name ?? ""}<br /><small>{u.email}</small></td>
              <td>{u.created_at ? new Date(u.created_at).toLocaleDateString("zh-TW") : ""}</td>
              <td>{u.disabled ? "已停用" : "正常"}</td>
              <td>{isAdmin && <button className={u.disabled ? "btn small" : "btn small danger"}
                onClick={() => act({ action: u.disabled ? "user-enable" : "user-disable", userId: u.id, target: u.email })}>
                {u.disabled ? "啟用" : "停用"}</button>}</td></tr>
          ))}</tbody></table></div>
      )}

      {tab === "orders" && data?.orders && (
        <>
          <p className="notice">{data.paymentEnabled ? "金流已開通。" :
            "金流尚未開通：訂單以兌換碼與手動訂單先行，營收誠實顯示。"}</p>
          <p>已付訂單營收：NT${data.revenue?.total ?? 0}（{data.revenue?.n ?? 0} 筆）</p>
          <h2>兌換碼庫存</h2>
          <p>{(data.redeem ?? []).map((r: Any) =>
            `${r.tier}${r.batch ? `/${r.batch}` : ""}：已兌換 ${r.redeemed}/${r.total}`).join(" · ") || "尚無兌換碼"}</p>
          {isAdmin && <form className="studio-form" onSubmit={(e) => {
            e.preventDefault(); const f = new FormData(e.currentTarget);
            const pending = loadPendingCodes();
            if (pending && !confirm(
              `這台裝置已有未清除的兌換碼暫存（${pending.codes.length} 組${pending.batch ? `，批次 ${pending.batch}` : ""}）。` +
              "產生新一批會覆蓋舊暫存，舊碼明文將無法找回（伺服器只存 hash）。確定繼續？")) return;
            act({ action: "redeem-generate", tier: f.get("tier"), count: Number(f.get("count")), batch: f.get("batch") });
          }}>
            <label>批次產生兌換碼
              <span className="copy-row">
                <select name="tier"><option value="dynamic">動態 49</option>
                  <option value="interactive">互動 99</option><option value="world">沉浸 199</option>
                  <option value="pass">月卡通行證</option></select>
                <input name="count" type="number" defaultValue={10} min={1} max={500} />
                <input name="batch" placeholder="批次名" />
                <button className="btn gold small" type="submit">產生</button>
              </span></label>
          </form>}
          {codes.length > 0 && (
            <div className="notice codes-box">
              <div className="codes-head">
                <strong>兌換碼 {codes.length} 組，已選 {selected.size} 組{codesSaved
                  ? "（已暫存在這台裝置瀏覽器，重新整理還在；存好後請清除暫存）"
                  : "（暫存失敗，請立即存好，離開頁面將無法找回）"}</strong>
                <span className="codes-actions">
                  <button type="button" className="btn small ghost" onClick={() => setSelected(new Set(codes.map((_, i) => i)))}>全選</button>
                  <button type="button" className="btn small ghost" onClick={() => setSelected(new Set())}>取消全選</button>
                  <button type="button" className="btn small" onClick={() => copyText(selectedCodes.join("\n"), "all")} disabled={!selected.size}>
                    {copied === "all" ? "已複製勾選" : "複製勾選"}</button>
                  <button type="button" className="btn small ghost" onClick={() => downloadCodes("txt")} disabled={!selected.size}>下載 TXT</button>
                  <button type="button" className="btn small ghost" onClick={() => downloadCodes("csv")} disabled={!selected.size}>下載 CSV</button>
                  <button type="button" className="btn small ghost" onClick={() => downloadCodes("json")} disabled={!selected.size}>下載 JSON</button>
                  <button type="button" className="btn small danger" onClick={() => {
                    if (!confirm("確定清除暫存？清除後這批兌換碼明文將無法找回（伺服器只存 hash）。")) return;
                    clearPendingCodes(); setCodes([]); setSelected(new Set()); setCopied("");
                    setCodesMeta({ tier: "", batch: "", generatedAt: "" }); setCodesSaved(false);
                  }}>清除暫存</button>
                </span>
              </div>
              <ol className="codes-list">
                {codes.map((code, i) => (
                  <li key={`${code}-${i}`} className="codes-row">
                    <input type="checkbox" className="codes-check" checked={selected.has(i)} aria-label={`勾選第 ${i + 1} 組兌換碼`}
                      onChange={() => setSelected((prev) => { const n = new Set(prev); if (n.has(i)) n.delete(i); else n.add(i); return n; })} />
                    <span className="codes-idx">{i + 1}</span>
                    <code className="codes-code">{code}</code>
                    <button type="button" className="btn small ghost codes-copy"
                      aria-label={`複製第 ${i + 1} 組兌換碼`}
                      onClick={() => copyText(code, code)}>
                      {copied === code ? "已複製" : "複製"}</button>
                  </li>
                ))}
              </ol>
            </div>
          )}
          <h2>訂單</h2>
          {isAdmin && <form className="studio-form" onSubmit={(e) => {
            e.preventDefault(); const f = new FormData(e.currentTarget);
            act({ action: "order-create", email: f.get("email"), item: f.get("item"),
              amount: Number(f.get("amount")), status: f.get("status"), source: "manual" });
          }}>
            <label>手動訂單（線下成交登記）
              <span className="copy-row">
                <input name="email" placeholder="客戶 email" /><input name="item" placeholder="品項" />
                <input name="amount" type="number" placeholder="金額" />
                <select name="status"><option value="pending">待付</option>
                  <option value="paid">已付</option><option value="cancelled">取消</option></select>
                <button className="btn gold small" type="submit">新增</button>
              </span></label>
          </form>}
          <div className="admin-scroll"><table className="admin-table"><thead>
            <tr><th>客戶</th><th>品項</th><th>金額</th><th>狀態／來源</th></tr></thead>
            <tbody>{data.orders.map((o: Any) => (
              <tr key={o.id}><td>{o.email}</td><td>{o.item}</td><td>NT${o.amount}</td>
                <td>{o.status} · {o.source}</td></tr>))}</tbody></table></div>
        </>
      )}

      {tab === "revenue" && data?.entries && (
        <>
          <p className="notice">別的地方賣的收入三種寫法：手動記帳、CSV 匯入、Webhook 自動。
            Webhook 狀態：Gumroad {data.webhooks?.gumroad ? "已啟用" : "未啟用（設 GUMROAD_WEBHOOK_SECRET）"} ·
            Payhip {data.webhooks?.payhip ? "已啟用" : "未啟用（設 PAYHIP_WEBHOOK_SECRET）"} ·
            Etsy API {data.webhooks?.etsy ? "已設 key（待 OAuth）" : "未啟用（設 ETSY_API_KEY，先用 CSV）"}。
            Webhook 網址：/api/webhooks/gumroad?secret=你的secret（Payhip 同理）。</p>
          <h2>營收報表（分通路／幣別）</h2>
          {(data.summary ?? []).length === 0 ? <p>尚無外部收入紀錄。</p> : (
            <div className="admin-scroll"><table className="admin-table"><thead>
              <tr><th>通路</th><th>幣別</th><th>筆數</th><th>總額</th><th>手續費</th><th>淨額</th></tr></thead>
              <tbody>{data.summary.map((s: Any) => (
                <tr key={`${s.channel}${s.currency}`}><td>{CHANNEL_LABELS[s.channel] ?? s.channel}</td>
                  <td>{s.currency}</td><td>{s.count}</td><td>{s.gross}</td><td>{s.fee}</td>
                  <td><strong>{s.net}</strong></td></tr>))}</tbody></table></div>)}
          <h2>兌換碼批次對帳</h2>
          <p>{(data.reconcile ?? []).map((r: Any) =>
            `${r.batch || "（無批次名）"}/${r.tier}：已兌換 ${r.redeemed}/${r.total}` +
            (r.channel ? ` · ${CHANNEL_LABELS[r.channel]} 入帳 ${r.bookedEntries} 筆` : " · 批次名未含通路")).join(" · ")
            || "尚無兌換碼批次（批次名建議含通路，如 etsy-2026-12）"}</p>
          {isAdmin && <>
            <h2>手動記帳</h2>
            <form className="studio-form" onSubmit={(e) => {
              e.preventDefault(); const f = new FormData(e.currentTarget);
              act({ action: "revenue-add", entry: {
                channel: f.get("channel"), gross: Number(f.get("gross")), fee: Number(f.get("fee") || 0),
                currency: f.get("currency"), occurredAt: f.get("date"), item: f.get("item"),
                externalId: f.get("externalId"), note: f.get("note") } });
            }}>
              <span className="copy-row">
                <select name="channel">{CHANNELS.map((c) => <option key={c} value={c}>{CHANNEL_LABELS[c]}</option>)}</select>
                <input name="gross" type="number" step="0.01" placeholder="金額" required />
                <input name="fee" type="number" step="0.01" placeholder="手續費" />
                <select name="currency">{CURRENCIES.map((c) => <option key={c} value={c}>{c}</option>)}</select>
                <input name="date" type="date" required />
              </span>
              <span className="copy-row">
                <input name="item" placeholder="商品" /><input name="externalId" placeholder="外部訂單號（去重用）" />
                <input name="note" placeholder="備註" />
                <button className="btn gold small" type="submit">記帳</button>
              </span>
            </form>
            <h2>CSV 匯入</h2>
            <p className="privacy-note">從 Etsy／Gumroad／蝦皮等後台下載銷售 CSV，欄位自動對應，
              先預覽再匯入；重複匯入會去重，錯誤列會列出不入帳。</p>
            <span className="copy-row">
              <select value={csvChannel} onChange={(e) => setCsvChannel(e.target.value)}>
                {CHANNELS.map((c) => <option key={c} value={c}>{CHANNEL_LABELS[c]}</option>)}</select>
              <select value={csvCurrency} onChange={(e) => setCsvCurrency(e.target.value)}>
                {CURRENCIES.map((c) => <option key={c} value={c}>{c}</option>)}</select>
              <input type="file" accept=".csv,text/csv" onChange={async (e) => {
                const file = e.target.files?.[0]; if (!file) return;
                const text = await file.text();
                setCsv(csvToEntries(text, { channel: csvChannel, currency: csvCurrency }));
              }} />
            </span>
            {csv && <>
              <p>對應欄位：{Object.entries(csv.mapping).map(([k, v]) => `${k}=${csv.headers[v as number]}`).join(" · ") || "未對應到"}</p>
              <p>可匯入 {csv.entries.length} 筆，錯誤 {csv.errors.length} 列。
                {csv.errors.slice(0, 5).map((x: Any) => `第${x.row}列：${x.errors.join("、")}`).join("；")}</p>
              <div className="admin-scroll"><table className="admin-table"><thead>
                <tr><th>日期</th><th>商品</th><th>金額</th><th>手續費</th><th>淨額</th></tr></thead>
                <tbody>{csv.entries.slice(0, 20).map((x: Any, i: number) => (
                  <tr key={i}><td>{x.occurredAt}</td><td>{x.item}</td><td>{x.gross}</td>
                    <td>{x.fee}</td><td>{x.net}</td></tr>))}</tbody></table></div>
              <button className="btn gold small" disabled={!csv.entries.length} onClick={async () => {
                const d = await act({ action: "revenue-csv-import", entries: csv.entries });
                if (d?.ok) { setMsg(`匯入完成：新增 ${d.inserted} 筆、重複略過 ${d.duplicated} 筆、錯誤 ${d.errors?.length ?? 0} 列。`); setCsv(null); }
              }}>確認匯入 {csv.entries.length} 筆</button>
            </>}
          </>}
          <h2>收入明細</h2>
          <div className="admin-scroll"><table className="admin-table"><thead>
            <tr><th>日期</th><th>通路</th><th>商品</th><th>淨額</th><th>來源</th><th>操作</th></tr></thead>
            <tbody>{data.entries.map((x: Any) => (
              <tr key={x.id}><td>{String(x.occurred_at).slice(0, 10)}</td>
                <td>{CHANNEL_LABELS[x.channel] ?? x.channel}</td><td>{x.item}<br /><small>{x.note}</small></td>
                <td>{x.currency} {x.net}<br /><small>總 {x.gross} 費 {x.fee}</small></td>
                <td>{x.source}{x.status === "refunded" ? " · 退款" : ""}</td>
                <td>{isAdmin && x.status !== "refunded" && (
                  <button className="btn small ghost" onClick={() => {
                    if (confirm("建立退款沖銷紀錄？原紀錄保留，新增一筆負額。"))
                      act({ action: "revenue-refund", id: x.id, target: `${x.channel}:${x.id}` });
                  }}>退款沖銷</button>)}</td></tr>))}</tbody></table></div>
        </>
      )}

      {tab === "erp" && data?.pricing && (
        <>
          <h2>商品與定價</h2>
          <p>商品共 {data.productCount} 款。定價：{Object.entries(data.pricing.tiers)
            .map(([k, v]) => `${(v as Any).label} NT$${(v as Any).price}`).join(" · ")}
            {data.pricing.launchFree ? "（首發免費體驗中）" : ""}</p>
          {isAdmin && <form className="studio-form" onSubmit={(e) => {
            e.preventDefault(); const f = new FormData(e.currentTarget);
            act({ action: "pricing-set", key: f.get("key"), value: f.get("value") });
          }}>
            <label>定價參數覆寫（存 DB，套用需部署）
              <span className="copy-row"><input name="key" placeholder="例 dynamic" />
                <input name="value" placeholder="例 59" />
                <button className="btn gold small" type="submit">儲存</button></span></label>
          </form>}
          <p>{(data.overrides ?? []).map((o: Any) => `${o.key}=${o.value}（${o.updated_by}）`).join(" · ")}</p>
          <h2>盲盒獎池庫存</h2>
          <div className="admin-scroll"><table className="admin-table"><thead>
            <tr><th>獎品</th><th>稀有度</th><th>庫存</th><th>操作</th></tr></thead>
            <tbody>{(data.blind ?? []).map((b: Any) => (
              <tr key={b.id}><td>{b.name}</td><td>{b.rarity}</td><td>{b.stock}/{b.total}</td>
                <td>{isAdmin && <>
                  <button className="btn small ghost" onClick={() => act({ action: "blind-adjust", id: b.id, delta: 10 })}>+10</button>{" "}
                  <button className="btn small ghost" onClick={() => act({ action: "blind-adjust", id: b.id, delta: -1 })}>-1</button>
                </>}</td></tr>))}</tbody></table></div>
          <h2>活動管理</h2>
          {isAdmin && <form className="studio-form" onSubmit={(e) => {
            e.preventDefault(); const f = new FormData(e.currentTarget);
            act({ action: "event-upsert", title: f.get("title"), startsAt: f.get("startsAt") || null,
              endsAt: f.get("endsAt") || null, note: f.get("note") });
          }}>
            <label>新增活動<span className="copy-row">
              <input name="title" placeholder="活動名稱" required />
              <input name="startsAt" type="date" /><input name="endsAt" type="date" />
              <input name="note" placeholder="備註" />
              <button className="btn gold small" type="submit">新增</button></span></label>
          </form>}
          <ul>{(data.events ?? []).map((e: Any) => (
            <li key={e.id}>{e.title} {e.active ? "（進行中）" : "（停用）"} {e.note}
              {isAdmin && <button className="btn small ghost"
                onClick={() => act({ action: "event-upsert", id: e.id, title: e.title, active: !e.active, note: e.note })}>
                {e.active ? "停用" : "啟用"}</button>}</li>))}</ul>
          <h2>商品列表（前 60）</h2>
          <p>{(data.products ?? []).map((p: Any) => p.name).join("、")}</p>
        </>
      )}

      {tab === "reports" && data?.reports && (
        <div className="admin-scroll"><table className="admin-table"><thead>
          <tr><th>禮物</th><th>原因</th><th>狀態</th><th>操作</th></tr></thead>
          <tbody>{data.reports.map((r: Any) => (
            <tr key={r.id}><td><small>{r.gift_id}</small></td><td>{r.reason}</td><td>{r.status}</td>
              <td>{canWrite && r.status === "pending" && <>
                <button className="btn small" onClick={() => act({ action: "report-resolve", id: r.id, giftId: r.gift_id, revokeGift: true })}>
                  撤銷禮物並結案</button>{" "}
                <button className="btn small ghost" onClick={() => act({ action: "report-resolve", id: r.id, status: "dismissed" })}>
                  駁回</button></>}</td></tr>
          ))}</tbody></table></div>
      )}

      {tab === "audit" && data?.audit && (
        <div className="admin-scroll"><table className="admin-table"><thead>
          <tr><th>時間</th><th>操作者</th><th>動作</th><th>對象</th></tr></thead>
          <tbody>{data.audit.map((x: Any, i: number) => (
            <tr key={i}><td>{new Date(x.at).toLocaleString("zh-TW")}</td>
              <td>{x.actor_email}（{x.role}）</td><td>{x.action}</td><td>{x.target}</td></tr>
          ))}</tbody></table></div>
      )}
    </div>
  );
}
