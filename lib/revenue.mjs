// 外部通路收入：手動記帳 / CSV 匯入 / Webhook 共用的純邏輯（可單元測試）。
export const CHANNELS = ["etsy", "gumroad", "payhip", "taobao", "shopee", "other"];
export const CHANNEL_LABELS = {
  etsy: "Etsy", gumroad: "Gumroad", payhip: "Payhip",
  taobao: "淘寶", shopee: "蝦皮", other: "其他",
};
export const CURRENCIES = ["TWD", "USD", "CNY", "JPY", "HKD", "EUR"];

export function normalizeEntry(input = {}) {
  const channel = CHANNELS.includes(String(input.channel).toLowerCase())
    ? String(input.channel).toLowerCase() : "other";
  const gross = round2(Number(input.gross));
  const fee = round2(Math.abs(Number(input.fee) || 0));
  const currency = CURRENCIES.includes(String(input.currency).toUpperCase())
    ? String(input.currency).toUpperCase() : "TWD";
  const date = String(input.occurredAt ?? input.date ?? "").slice(0, 10);
  const errors = [];
  if (!Number.isFinite(gross) || gross === 0) errors.push("金額需為非零數字");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(date))) errors.push("日期格式需 YYYY-MM-DD");
  if (fee > Math.abs(gross)) errors.push("手續費不可大於金額");
  const sign = gross < 0 ? -1 : 1;
  return {
    ok: errors.length === 0, errors,
    entry: {
      channel, currency, gross, fee,
      net: round2(gross - sign * fee),
      occurredAt: date,
      item: String(input.item ?? "").slice(0, 160),
      note: String(input.note ?? "").slice(0, 300),
      externalId: String(input.externalId ?? "").slice(0, 120),
      status: gross < 0 ? "refunded" : "paid",
    },
  };
}
export function round2(n) { return Math.round((Number(n) || 0) * 100) / 100; }

// 去重鍵：有外部訂單號用通路+訂單號；否則用內容組合（CSV 重匯不會重複入帳）
export function dedupeKey(entry, source = "") {
  if (entry.externalId) return `${entry.channel}:${entry.externalId}`;
  return [entry.channel, entry.occurredAt, entry.gross, entry.fee, entry.currency,
    entry.item, source].join("|");
}

// 簡易 CSV 解析（支援引號、逗號、換行在引號內、BOM）
export function parseCsv(text) {
  const rows = []; let row = [], cell = "", quoted = false;
  const s = String(text ?? "").replace(/^\uFEFF/, "");
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (quoted) {
      if (c === '"' && s[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") { row.push(cell); cell = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && s[i + 1] === "\n") i++;
      row.push(cell); cell = "";
      if (row.some((x) => x.trim() !== "")) rows.push(row);
      row = [];
    } else cell += c;
  }
  row.push(cell);
  if (row.some((x) => x.trim() !== "")) rows.push(row);
  if (!rows.length) return { headers: [], rows: [] };
  return { headers: rows[0].map((h) => h.trim()), rows: rows.slice(1) };
}

const FIELD_HINTS = {
  occurredAt: ["date", "日期", "created", "sale date", "order date", "交易日期", "成立時間"],
  gross: ["gross", "amount", "total", "price", "金額", "總額", "售價", "訂單金額", "revenue"],
  fee: ["fee", "fees", "手續費", "commission", "平台費"],
  currency: ["currency", "幣別", "貨幣"],
  item: ["item", "product", "title", "商品", "品項", "listing"],
  externalId: ["order id", "order_id", "sale id", "訂單編號", "交易編號", "receipt"],
  note: ["note", "備註", "memo"],
};
// 依表頭自動猜欄位對應，回傳 {field: columnIndex}
export function guessMapping(headers) {
  const lower = headers.map((h) => h.toLowerCase());
  const mapping = {};
  for (const [field, hints] of Object.entries(FIELD_HINTS)) {
    const idx = lower.findIndex((h) => hints.some((hint) => h.includes(hint)));
    if (idx >= 0) mapping[field] = idx;
  }
  return mapping;
}

export function csvToEntries(text, { channel = "other", currency = "TWD", mapping = null } = {}) {
  const { headers, rows } = parseCsv(text);
  const map = mapping ?? guessMapping(headers);
  const entries = [], errors = [];
  rows.forEach((r, i) => {
    const pick = (f) => (map[f] !== undefined ? String(r[map[f]] ?? "").trim() : "");
    const num = (v) => Number(String(v).replace(/[^0-9.\-]/g, ""));
    const rawDate = pick("occurredAt");
    const date = normalizeDate(rawDate);
    const { ok, errors: errs, entry } = normalizeEntry({
      channel, currency: pick("currency") || currency,
      gross: num(pick("gross")), fee: num(pick("fee")),
      occurredAt: date, item: pick("item"), note: pick("note"),
      externalId: pick("externalId"),
    });
    if (ok) entries.push({ ...entry, dedupeKey: dedupeKey(entry, "csv") });
    else errors.push({ row: i + 2, errors: errs, raw: r.join(",").slice(0, 160) });
  });
  return { headers, mapping: map, entries, errors };
}
export function normalizeDate(v) {
  const s = String(v ?? "").trim();
  let m = s.match(/(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
  if (m) return `${m[1]}-${m[2].padStart(2, "0")}-${m[3].padStart(2, "0")}`;
  m = s.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/); // US MM/DD/YYYY（Etsy/Gumroad 匯出）
  if (m) return `${m[3]}-${m[1].padStart(2, "0")}-${m[2].padStart(2, "0")}`;
  const d = new Date(s);
  return Number.isNaN(d.getTime()) ? "" : d.toISOString().slice(0, 10);
}

// 營收報表：分通路 + 幣別加總（不同幣別不硬加在一起）
export function summarize(entries) {
  const byKey = new Map();
  for (const e of entries) {
    const k = `${e.channel}|${e.currency}`;
    const cur = byKey.get(k) ?? { channel: e.channel, currency: e.currency, count: 0, gross: 0, fee: 0, net: 0 };
    cur.count++; cur.gross = round2(cur.gross + Number(e.gross));
    cur.fee = round2(cur.fee + Number(e.fee)); cur.net = round2(cur.net + Number(e.net));
    byKey.set(k, cur);
  }
  return [...byKey.values()].sort((a, b) => b.net - a.net);
}

// Webhook payload 正規化（Gumroad form / Payhip JSON 欄位不一，容錯擷取）
export function webhookEntry(channel, payload = {}) {
  const p = payload;
  const cents = (v) => (v === undefined || v === null || v === "" ? null : Number(v) / 100);
  const gross = cents(p.price_cents ?? p.amount_cents) ?? Number(p.price ?? p.amount ?? p.total ?? NaN);
  const fee = cents(p.fee_cents) ?? Number(p.fee ?? 0);
  const refunded = p.refunded === true || p.refunded === "true" || String(p.event ?? p.type ?? "").includes("refund");
  return normalizeEntry({
    channel,
    gross: refunded ? -Math.abs(gross) : gross,
    fee,
    currency: String(p.currency ?? p.currency_code ?? "USD").toUpperCase(),
    occurredAt: normalizeDate(p.sale_timestamp ?? p.created_at ?? p.date ?? new Date().toISOString()),
    item: p.product_name ?? p.product ?? p.item_name ?? "",
    externalId: p.sale_id ?? p.order_id ?? p.id ?? p.transaction_id ?? "",
    note: refunded ? "webhook 退款" : "webhook 自動入帳",
  });
}
