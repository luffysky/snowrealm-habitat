import { NextRequest, NextResponse } from "next/server";
import { cleanEnv } from "@/lib/env";
import { getDb, ensureSchema } from "@/lib/db";
import { ensureAdminSchema } from "@/lib/admin-db";
import { pricing } from "@/lib/pricing";
import {
  PROVIDERS, providerEnabled, ecpayParams, newebpayParams,
  linepaySignature, linepayRequestBody,
} from "@/lib/payments.mjs";

// 台灣金流三家：綠界 / 藍新 / LINE Pay。env 未設定誠實停用，不假結帳。
const TIERS: Record<string, { label: string; price: number }> = {
  dynamic: pricing.tiers.dynamic, interactive: pricing.tiers.interactive,
  world: pricing.tiers.world, pass: { label: "月卡通行證", price: 299 },
};
function envMap() {
  const env: Record<string, string | undefined> = {};
  for (const p of Object.values(PROVIDERS)) for (const k of p.env) env[k] = cleanEnv(k);
  return env;
}
export async function GET() {
  const env = envMap();
  return NextResponse.json({
    ok: true,
    providers: Object.entries(PROVIDERS).map(([id, p]) => ({
      id, label: p.label, enabled: providerEnabled(id, env),
    })),
    tiers: TIERS,
  });
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const provider = String(body.provider ?? "");
  const tier = TIERS[String(body.tier)] ? String(body.tier) : "interactive";
  const env = envMap();
  if (!(provider in PROVIDERS)) return NextResponse.json({ ok: false, error: "unknown_provider" }, { status: 400 });
  if (!providerEnabled(provider, env)) {
    return NextResponse.json({
      ok: false, error: "payment_not_configured",
      message: `${(PROVIDERS as Record<string,{label:string}>)[provider].label} 尚未啟用（憑證未設定），目前首發免費體驗，不會收取費用。`,
    }, { status: 503 });
  }
  const sql = getDb();
  if (!sql || !(await ensureSchema())) {
    return NextResponse.json({ ok: false, error: "db_not_configured" }, { status: 503 });
  }
  await ensureAdminSchema(sql);
  await sql`CREATE TABLE IF NOT EXISTS habitat_payment_orders (
    id TEXT PRIMARY KEY, provider TEXT NOT NULL, tier TEXT NOT NULL, amount INT NOT NULL,
    email TEXT NOT NULL DEFAULT '', invoice_type TEXT NOT NULL DEFAULT 'personal',
    tax_id TEXT NOT NULL DEFAULT '', carrier TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'pending', provider_txn TEXT NOT NULL DEFAULT '',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(), paid_at TIMESTAMPTZ)`;
  const orderId = `HB${Date.now().toString(36).toUpperCase()}${Math.floor(Math.random() * 1296).toString(36).toUpperCase().padStart(2, "0")}`;
  const amount = TIERS[tier].price;
  const itemName = `SnowRealm Habitat ${TIERS[tier].label}`;
  await sql`INSERT INTO habitat_payment_orders (id, provider, tier, amount, email, invoice_type, tax_id, carrier)
    VALUES (${orderId}, ${provider}, ${tier}, ${amount}, ${String(body.email ?? "").slice(0, 160)},
      ${["personal", "company", "donate"].includes(body.invoiceType) ? body.invoiceType : "personal"},
      ${String(body.taxId ?? "").slice(0, 8)}, ${String(body.carrier ?? "").slice(0, 32)})`;
  const origin = cleanEnv("BETTER_AUTH_URL") || req.nextUrl.origin;

  if (provider === "ecpay") {
    return NextResponse.json({ ok: true, orderId, form: {
      action: PROVIDERS.ecpay.action,
      fields: ecpayParams({
        merchantId: env.ECPAY_MERCHANT_ID, orderId, amount, itemName,
        returnUrl: `${origin}/api/payments/ecpay/return`,
        clientBackUrl: `${origin}/checkout?done=${orderId}`,
        hashKey: env.ECPAY_HASH_KEY, hashIv: env.ECPAY_HASH_IV,
      }) } });
  }
  if (provider === "newebpay") {
    return NextResponse.json({ ok: true, orderId, form: {
      action: PROVIDERS.newebpay.action,
      fields: newebpayParams({
        merchantId: env.NEWEBPAY_MERCHANT_ID, orderId, amount, itemDesc: itemName,
        returnUrl: `${origin}/checkout?done=${orderId}`,
        notifyUrl: `${origin}/api/payments/newebpay/return`,
        hashKey: env.NEWEBPAY_HASH_KEY, hashIv: env.NEWEBPAY_HASH_IV,
      }) } });
  }
  // LINE Pay：server 建單拿付款網址
  const uri = "/v3/payments/request";
  const payload = linepayRequestBody({
    orderId, amount, itemName,
    confirmUrl: `${origin}/api/payments/linepay/return?orderId=${orderId}`,
    cancelUrl: `${origin}/checkout?cancel=${orderId}`,
  });
  const nonce = crypto.randomUUID();
  const res = await fetch(`${PROVIDERS.linepay.action}${uri}`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "X-LINE-ChannelId": env.LINEPAY_CHANNEL_ID!,
      "X-LINE-Authorization-Nonce": nonce,
      "X-LINE-Authorization": linepaySignature(env.LINEPAY_CHANNEL_SECRET!, uri, JSON.stringify(payload), nonce),
    },
    body: JSON.stringify(payload),
  }).catch(() => null);
  const data = await res?.json().catch(() => null);
  const url = data?.info?.paymentUrl?.web;
  if (!url) return NextResponse.json({ ok: false, error: "linepay_request_failed", detail: data?.returnMessage ?? "" }, { status: 502 });
  await sql`UPDATE habitat_payment_orders SET provider_txn=${String(data.info.transactionId ?? "")} WHERE id=${orderId}`;
  return NextResponse.json({ ok: true, orderId, redirectUrl: url });
}
