import { NextRequest, NextResponse } from "next/server";
import { cleanEnv } from "@/lib/env";
import { getDb, ensureSchema } from "@/lib/db";
import { ensureAdminSchema, audit } from "@/lib/admin-db";
import { ecpayVerify, newebpayDecrypt, newebpaySha, linepaySignature } from "@/lib/payments.mjs";

// 金流 callback：驗簽章 → 訂單標記 paid → 寫外部收入 → 發兌換權益紀錄
async function markPaid(orderId: string, provider: string, txn: string) {
  const sql = getDb();
  if (!sql) return false;
  await ensureSchema(); await ensureAdminSchema(sql);
  const rows = await sql`UPDATE habitat_payment_orders SET status='paid', paid_at=now(), provider_txn=${txn}
    WHERE id=${orderId} AND status='pending' RETURNING tier, amount, email`.catch(() => []);
  if (!rows.length) return false;
  const { tier, amount } = rows[0];
  await sql`INSERT INTO habitat_revenue_entries
      (channel, external_id, dedupe_key, gross, fee, net, currency, occurred_at, item, note, source, status, created_by)
      VALUES ('other', ${orderId}, ${`pay:${provider}:${orderId}`}, ${amount}, 0, ${amount}, 'TWD',
        CURRENT_DATE, ${tier}, ${`${provider} 付款成功`}, 'api', 'paid', ${`webhook:${provider}`})
      ON CONFLICT (dedupe_key) DO NOTHING`.catch(() => {});
  await audit(sql, `webhook:${provider}`, "payment", "payment-paid", orderId);
  return true;
}

export async function POST(req: NextRequest, ctx: { params: Promise<{ provider: string }> }) {
  const { provider } = await ctx.params;
  const form = await req.formData().catch(() => null);
  const params: Record<string, string> = {};
  if (form) for (const [k, v] of form.entries()) params[k] = String(v);

  if (provider === "ecpay") {
    const key = cleanEnv("ECPAY_HASH_KEY"), iv = cleanEnv("ECPAY_HASH_IV");
    if (!key || !iv) return new NextResponse("0|not configured", { status: 503 });
    if (!ecpayVerify(params, key, iv)) return new NextResponse("0|CheckMacValue error", { status: 400 });
    if (params.RtnCode === "1") await markPaid(params.MerchantTradeNo, "ecpay", params.TradeNo ?? "");
    return new NextResponse("1|OK");
  }
  if (provider === "newebpay") {
    const key = cleanEnv("NEWEBPAY_HASH_KEY"), iv = cleanEnv("NEWEBPAY_HASH_IV");
    if (!key || !iv) return NextResponse.json({ ok: false }, { status: 503 });
    if (params.TradeSha !== newebpaySha(params.TradeInfo ?? "", key, iv)) {
      return NextResponse.json({ ok: false, error: "bad_sha" }, { status: 400 });
    }
    try {
      const data = newebpayDecrypt(params.TradeInfo, key, iv);
      const result = typeof data.Result === "string" ? JSON.parse(data.Result) : data;
      if (data.Status === "SUCCESS") {
        await markPaid(result.MerchantOrderNo ?? data.MerchantOrderNo, "newebpay", String(result.TradeNo ?? ""));
      }
    } catch { return NextResponse.json({ ok: false, error: "decrypt_failed" }, { status: 400 }); }
    return NextResponse.json({ ok: true });
  }
  return NextResponse.json({ ok: false, error: "unknown_provider" }, { status: 404 });
}

// LINE Pay confirm：使用者導回後 server 向 LINE Pay 確認請款
export async function GET(req: NextRequest, ctx: { params: Promise<{ provider: string }> }) {
  const { provider } = await ctx.params;
  const origin = cleanEnv("BETTER_AUTH_URL") || req.nextUrl.origin;
  if (provider !== "linepay") return NextResponse.json({ ok: false }, { status: 404 });
  const orderId = req.nextUrl.searchParams.get("orderId") ?? "";
  const txnId = req.nextUrl.searchParams.get("transactionId") ?? "";
  const channelId = cleanEnv("LINEPAY_CHANNEL_ID"), secret = cleanEnv("LINEPAY_CHANNEL_SECRET");
  if (!channelId || !secret) return NextResponse.redirect(`${origin}/checkout?error=not_configured`);
  const sql = getDb();
  const rows = sql ? await sql`SELECT amount FROM habitat_payment_orders WHERE id=${orderId}`.catch(() => []) : [];
  const amount = Number(rows[0]?.amount ?? 0);
  const uri = `/v3/payments/${txnId}/confirm`;
  const payload = { amount, currency: "TWD" };
  const nonce = crypto.randomUUID();
  const res = await fetch(`https://api-pay.line.me${uri}`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "X-LINE-ChannelId": channelId,
      "X-LINE-Authorization-Nonce": nonce,
      "X-LINE-Authorization": linepaySignature(secret, uri, JSON.stringify(payload), nonce),
    },
    body: JSON.stringify(payload),
  }).catch(() => null);
  const data = await res?.json().catch(() => null);
  if (data?.returnCode === "0000") {
    await markPaid(orderId, "linepay", txnId);
    return NextResponse.redirect(`${origin}/checkout?done=${orderId}`);
  }
  return NextResponse.redirect(`${origin}/checkout?error=linepay_confirm_failed`);
}
