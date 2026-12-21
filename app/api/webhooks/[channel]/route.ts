import { NextRequest, NextResponse } from "next/server";
import { cleanEnv } from "@/lib/env";
import { getDb } from "@/lib/db";
import { ensureAdminSchema, audit } from "@/lib/admin-db";
import { webhookEntry, dedupeKey } from "@/lib/revenue";

// 外部通路 Webhook：Gumroad / Payhip 賣出自動入帳後台 ERP。
// secret env 未設定誠實停用（503）；驗證方式：header x-webhook-secret
// 或 query ?secret=，與 env 比對（timing-safe 長度檢查）。
const SECRETS: Record<string, string> = {
  gumroad: "GUMROAD_WEBHOOK_SECRET",
  payhip: "PAYHIP_WEBHOOK_SECRET",
};

function secretOk(given: string, expected: string) {
  if (!given || given.length !== expected.length) return false;
  let diff = 0;
  for (let i = 0; i < given.length; i++) diff |= given.charCodeAt(i) ^ expected.charCodeAt(i);
  return diff === 0;
}

export async function GET(_req: NextRequest, ctx: { params: Promise<{ channel: string }> }) {
  const { channel } = await ctx.params;
  const envName = SECRETS[channel];
  if (!envName) return NextResponse.json({ ok: false, error: "unknown_channel" }, { status: 404 });
  return NextResponse.json({ ok: true, channel, enabled: Boolean(cleanEnv(envName)) });
}

export async function POST(req: NextRequest, ctx: { params: Promise<{ channel: string }> }) {
  const { channel } = await ctx.params;
  const envName = SECRETS[channel];
  if (!envName) return NextResponse.json({ ok: false, error: "unknown_channel" }, { status: 404 });
  const secret = cleanEnv(envName);
  if (!secret) {
    return NextResponse.json({ ok: false, error: "webhook_not_configured",
      message: `${channel} webhook 尚未啟用（${envName} 未設定）` }, { status: 503 });
  }
  const given = req.headers.get("x-webhook-secret") ?? req.nextUrl.searchParams.get("secret") ?? "";
  if (!secretOk(given, secret)) {
    return NextResponse.json({ ok: false, error: "bad_secret" }, { status: 401 });
  }
  const sql = getDb();
  if (!sql) return NextResponse.json({ ok: false, error: "db_not_configured" }, { status: 503 });

  // Gumroad 送 form-urlencoded，Payhip 送 JSON，兩種都吃
  let payload: Record<string, unknown> = {};
  const type = req.headers.get("content-type") ?? "";
  if (type.includes("application/json")) payload = await req.json().catch(() => ({}));
  else {
    const form = await req.formData().catch(() => null);
    if (form) for (const [k, v] of form.entries()) payload[k] = String(v);
    else payload = await req.json().catch(() => ({}));
  }

  const { ok, errors, entry } = webhookEntry(channel, payload);
  if (!ok) return NextResponse.json({ ok: false, error: "bad_payload", errors }, { status: 400 });

  await ensureAdminSchema(sql);
  const r = await sql`INSERT INTO habitat_revenue_entries
      (channel, external_id, dedupe_key, gross, fee, net, currency, occurred_at, item, note, source, status, created_by)
      VALUES (${entry.channel}, ${entry.externalId}, ${dedupeKey(entry, "webhook")}, ${entry.gross},
        ${entry.fee}, ${entry.net}, ${entry.currency}, ${entry.occurredAt}, ${entry.item},
        ${entry.note}, 'webhook', ${entry.status}, ${`webhook:${channel}`})
      ON CONFLICT (dedupe_key) DO NOTHING RETURNING id`.catch(() => []);
  await audit(sql, `webhook:${channel}`, "webhook", "revenue-webhook",
    `${entry.externalId || entry.item} ${entry.currency} ${entry.gross}`);
  return NextResponse.json({ ok: true, inserted: r.length > 0, duplicated: r.length === 0 });
}
