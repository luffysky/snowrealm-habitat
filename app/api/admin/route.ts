import { NextRequest, NextResponse } from "next/server";
import { cleanEnv } from "@/lib/env";
import { getDb, sha256Hex } from "@/lib/db";
import { ensureAdminSchema, audit } from "@/lib/admin-db";
import { roleFor, adminConfigured, canDo, INQUIRY_STAGES, type AdminRole } from "@/lib/admin-roles";
import { auth, authConfigured } from "@/lib/auth";
import { pricing } from "@/lib/pricing";
import { products } from "@/lib/products";
import { makeCode } from "@/lib/redeem.mjs";
import { sendEmail, emailOk } from "@/lib/notify";
import { normalizeEntry, dedupeKey, summarize, CHANNEL_LABELS } from "@/lib/revenue";

// 管理後台 CRM+ERP。權限：env 白名單 ADMIN_EMAILS/SUPPORT_EMAILS/READONLY_EMAILS。
// 未設定 = 誠實停用；非白名單 = 403。隱私紅線：只回聚合與營運資料，
// 絕不回禮物明文、領取碼、密文內容。
async function actor(req: NextRequest): Promise<{ email: string; role: AdminRole } | { error: string; status: number }> {
  const env = {
    ADMIN_EMAILS: cleanEnv("ADMIN_EMAILS"), SUPPORT_EMAILS: cleanEnv("SUPPORT_EMAILS"),
    READONLY_EMAILS: cleanEnv("READONLY_EMAILS"),
  };
  if (!adminConfigured(env)) return { error: "admin_not_configured", status: 503 };
  if (!authConfigured) return { error: "auth_not_configured", status: 503 };
  const s = await auth.api.getSession({ headers: req.headers }).catch(() => null);
  const email = s?.user?.email;
  if (!email) return { error: "login_required", status: 401 };
  const role = roleFor(email, env);
  if (!role) return { error: "forbidden", status: 403 };
  return { email, role };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function count(sql: any, q: Promise<any[]>): Promise<number> {
  try { const r = await q; return Number(r[0]?.n ?? 0); } catch { return 0; }
}

export async function GET(req: NextRequest) {
  const a = await actor(req);
  if ("error" in a) return NextResponse.json({ ok: false, error: a.error }, { status: a.status });
  const sql = getDb();
  if (!sql) return NextResponse.json({ ok: false, error: "db_not_configured" }, { status: 503 });
  await ensureAdminSchema(sql);
  const view = req.nextUrl.searchParams.get("view") ?? "dashboard";

  if (view === "dashboard") {
    const [users, gifts, claimed, exclusive, replies, inquiries, reports, intents, scheduled, redeemTotal, redeemUsed] =
      await Promise.all([
        count(sql, sql`SELECT count(*)::int AS n FROM "user"`),
        count(sql, sql`SELECT count(*)::int AS n FROM habitat_gifts`),
        count(sql, sql`SELECT count(*)::int AS n FROM habitat_gifts WHERE status='claimed'`),
        count(sql, sql`SELECT count(*)::int AS n FROM habitat_gifts WHERE claim_mode='exclusive'`),
        count(sql, sql`SELECT count(*)::int AS n FROM habitat_replies`),
        count(sql, sql`SELECT count(*)::int AS n FROM habitat_business_inquiries`),
        count(sql, sql`SELECT count(*)::int AS n FROM habitat_reports WHERE status='pending'`),
        count(sql, sql`SELECT count(*)::int AS n FROM habitat_intents`),
        count(sql, sql`SELECT count(*)::int AS n FROM habitat_scheduled_gifts WHERE status='pending'`),
        count(sql, sql`SELECT count(*)::int AS n FROM habitat_redeem_codes`),
        count(sql, sql`SELECT count(*)::int AS n FROM habitat_redeem_codes WHERE redeemed_at IS NOT NULL`),
      ]);
    const revenue = await sql`SELECT COALESCE(sum(amount),0)::int AS total FROM habitat_orders WHERE status='paid'`.catch(() => [{ total: 0 }]);
    const stages = await sql`SELECT stage, count(*)::int AS n FROM habitat_business_inquiries GROUP BY stage`.catch(() => []);
    const blind = await sql`SELECT rarity, sum(stock)::int AS stock, sum(total)::int AS total FROM habitat_blind_prizes GROUP BY rarity`.catch(() => []);
    return NextResponse.json({
      ok: true, role: a.role, email: a.email,
      stats: { users, gifts, claimed, exclusive, replies, inquiries, reports, intents, scheduled, redeemTotal, redeemUsed },
      revenue: Number(revenue[0]?.total ?? 0), paymentEnabled: pricing.paymentEnabled,
      stages, blind,
      note: pricing.paymentEnabled ? "" : "金流尚未開通，營收為 0 是誠實數字；訂單目前以兌換碼與手動訂單先行。",
    });
  }
  if (view === "users") {
    const rows = await sql`SELECT u.id, u.email, u.name, u."createdAt" AS created_at,
        COALESCE(f.disabled,false) AS disabled
      FROM "user" u LEFT JOIN habitat_user_flags f ON f.user_id = u.id
      ORDER BY u."createdAt" DESC LIMIT 200`.catch(() => []);
    return NextResponse.json({ ok: true, role: a.role, users: rows });
  }
  if (view === "crm") {
    // 客戶 = 會員 + 企業詢價聯絡人 + 意願登記，聚合不看禮物明文
    const members = await sql`SELECT email, name FROM "user" LIMIT 200`.catch(() => []);
    const inq = await sql`SELECT contact AS email, company AS name, stage FROM habitat_business_inquiries ORDER BY created_at DESC LIMIT 200`.catch(() => []);
    const intents = await sql`SELECT contact AS email FROM habitat_intents ORDER BY created_at DESC LIMIT 200`.catch(() => []);
    const profiles = await sql`SELECT * FROM habitat_crm_profiles`.catch(() => []);
    const byEmail = new Map<string, Record<string, unknown>>();
    for (const m of members) byEmail.set(String(m.email).toLowerCase(), { email: m.email, name: m.name ?? "", source: "會員" });
    for (const i of inq) if (emailOk(String(i.email))) byEmail.set(String(i.email).toLowerCase(), { email: i.email, name: i.name ?? "", source: "企業詢價", stage: i.stage });
    for (const t of intents) if (emailOk(String(t.email)) && !byEmail.has(String(t.email).toLowerCase()))
      byEmail.set(String(t.email).toLowerCase(), { email: t.email, name: "", source: "意願登記" });
    for (const p of profiles) {
      const k = String(p.email).toLowerCase();
      byEmail.set(k, { ...(byEmail.get(k) ?? { email: p.email, name: "", source: "手動" }), tags: p.tags, segment: p.segment, note: p.note });
    }
    const followups = await sql`SELECT * FROM habitat_followups WHERE done=false ORDER BY remind_at NULLS LAST, created_at DESC LIMIT 100`.catch(() => []);
    return NextResponse.json({ ok: true, role: a.role, customers: [...byEmail.values()], followups, emailConfigured: Boolean(cleanEnv("RESEND_API_KEY")) });
  }
  if (view === "inquiries") {
    const rows = await sql`SELECT id, company, contact_name, contact, quantity, needs, stage, next_followup, created_at
      FROM habitat_business_inquiries ORDER BY created_at DESC LIMIT 200`.catch(() => []);
    return NextResponse.json({ ok: true, role: a.role, inquiries: rows });
  }
  if (view === "orders") {
    const orders = await sql`SELECT * FROM habitat_orders ORDER BY created_at DESC LIMIT 200`.catch(() => []);
    const redeem = await sql`SELECT tier, batch, count(*)::int AS total, count(redeemed_at)::int AS redeemed
      FROM habitat_redeem_codes GROUP BY tier, batch ORDER BY tier, batch`.catch(() => []);
    const revenue = await sql`SELECT COALESCE(sum(amount),0)::int AS total, count(*)::int AS n
      FROM habitat_orders WHERE status='paid'`.catch(() => [{ total: 0, n: 0 }]);
    return NextResponse.json({ ok: true, role: a.role, orders, redeem, revenue: revenue[0], paymentEnabled: pricing.paymentEnabled });
  }
  if (view === "revenue") {
    const entries = await sql`SELECT id, channel, external_id, gross::float AS gross, fee::float AS fee,
        net::float AS net, currency, occurred_at::text AS occurred_at, item, note, source, status, refund_of, created_by
      FROM habitat_revenue_entries ORDER BY occurred_at DESC, id DESC LIMIT 500`.catch(() => []);
    // 與兌換碼批次對帳：批次名含通路關鍵字（如 etsy-2026-12）比對已兌換數 vs 該通路入帳筆數
    const batches = await sql`SELECT batch, tier, count(*)::int AS total, count(redeemed_at)::int AS redeemed
      FROM habitat_redeem_codes GROUP BY batch, tier ORDER BY batch`.catch(() => []);
    const reconcile = batches.map((b: Record<string, unknown>) => {
      const name = String(b.batch ?? "").toLowerCase();
      const channel = Object.keys(CHANNEL_LABELS).find((c) => name.includes(c)) ?? "";
      const booked = channel ? entries.filter((e: Record<string, unknown>) => e.channel === channel).length : 0;
      return { ...b, channel, bookedEntries: booked };
    });
    return NextResponse.json({
      ok: true, role: a.role, entries, summary: summarize(entries), reconcile,
      webhooks: {
        gumroad: Boolean(cleanEnv("GUMROAD_WEBHOOK_SECRET")),
        payhip: Boolean(cleanEnv("PAYHIP_WEBHOOK_SECRET")),
        etsy: Boolean(cleanEnv("ETSY_API_KEY")),
      },
    });
  }
  if (view === "erp") {
    const blind = await sql`SELECT * FROM habitat_blind_prizes ORDER BY id`.catch(() => []);
    const events = await sql`SELECT * FROM habitat_events_admin ORDER BY created_at DESC LIMIT 50`.catch(() => []);
    const overrides = await sql`SELECT key, value, updated_by, updated_at FROM habitat_pricing_overrides`.catch(() => []);
    return NextResponse.json({
      ok: true, role: a.role, blind, events, overrides,
      pricing: { tiers: pricing.tiers, launchFree: pricing.launchFree, paymentEnabled: pricing.paymentEnabled },
      productCount: products.length,
      products: products.slice(0, 60).map((p) => ({ slug: p.slug, name: p.name, kind: p.kind, occasion: p.occasion })),
    });
  }
  if (view === "reports") {
    const rows = await sql`SELECT id, gift_id, reason, status, created_at FROM habitat_reports
      ORDER BY created_at DESC LIMIT 200`.catch(() => []);
    return NextResponse.json({ ok: true, role: a.role, reports: rows });
  }
  if (view === "audit") {
    const rows = await sql`SELECT actor_email, role, action, target, at FROM habitat_admin_audit
      ORDER BY at DESC LIMIT 200`.catch(() => []);
    return NextResponse.json({ ok: true, role: a.role, audit: rows });
  }
  return NextResponse.json({ ok: false, error: "unknown_view" }, { status: 400 });
}

export async function POST(req: NextRequest) {
  const a = await actor(req);
  if ("error" in a) return NextResponse.json({ ok: false, error: a.error }, { status: a.status });
  const body = await req.json().catch(() => ({}));
  const action = String(body.action ?? "");
  if (!canDo(a.role, action)) {
    return NextResponse.json({ ok: false, error: "forbidden_role", role: a.role }, { status: 403 });
  }
  const sql = getDb();
  if (!sql) return NextResponse.json({ ok: false, error: "db_not_configured" }, { status: 503 });
  await ensureAdminSchema(sql);
  const done = async (extra: Record<string, unknown> = {}) => {
    await audit(sql, a.email, a.role, action, String(body.target ?? body.email ?? body.id ?? ""));
    return NextResponse.json({ ok: true, ...extra });
  };

  switch (action) {
    case "user-disable":
    case "user-enable": {
      const disabled = action === "user-disable";
      await sql`INSERT INTO habitat_user_flags (user_id, disabled, reason, updated_at)
        VALUES (${body.userId}, ${disabled}, ${String(body.reason ?? "").slice(0, 200)}, now())
        ON CONFLICT (user_id) DO UPDATE SET disabled=${disabled}, reason=${String(body.reason ?? "").slice(0, 200)}, updated_at=now()`;
      if (disabled) await sql`DELETE FROM session WHERE "userId" = ${body.userId}`.catch(() => {});
      return done({ disabled });
    }
    case "inquiry-stage": {
      if (!INQUIRY_STAGES.includes(body.stage)) return NextResponse.json({ ok: false, error: "bad_stage" }, { status: 400 });
      await sql`UPDATE habitat_business_inquiries SET stage=${body.stage},
        next_followup=${body.nextFollowup || null} WHERE id=${Number(body.id)}`;
      return done();
    }
    case "followup-add": {
      await sql`INSERT INTO habitat_followups (email, inquiry_id, note, remind_at, created_by)
        VALUES (${String(body.email ?? "")}, ${body.inquiryId ? Number(body.inquiryId) : null},
          ${String(body.note ?? "").slice(0, 500)}, ${body.remindAt || null}, ${a.email})`;
      return done();
    }
    case "followup-done": {
      await sql`UPDATE habitat_followups SET done=true WHERE id=${Number(body.id)}`;
      return done();
    }
    case "crm-tags": {
      if (!emailOk(String(body.email ?? ""))) return NextResponse.json({ ok: false, error: "bad_email" }, { status: 400 });
      await sql`INSERT INTO habitat_crm_profiles (email, tags, segment, note, updated_at)
        VALUES (${String(body.email).toLowerCase()}, ${String(body.tags ?? "").slice(0, 200)},
          ${String(body.segment ?? "").slice(0, 60)}, ${String(body.note ?? "").slice(0, 500)}, now())
        ON CONFLICT (email) DO UPDATE SET tags=${String(body.tags ?? "").slice(0, 200)},
          segment=${String(body.segment ?? "").slice(0, 60)}, note=${String(body.note ?? "").slice(0, 500)}, updated_at=now()`;
      return done();
    }
    case "email-send": {
      if (!cleanEnv("RESEND_API_KEY")) return NextResponse.json({ ok: false, error: "email_not_configured" }, { status: 503 });
      if (!emailOk(String(body.to ?? ""))) return NextResponse.json({ ok: false, error: "bad_email" }, { status: 400 });
      const templates: Record<string, [string, string]> = {
        inquiry: ["SnowRealm Habitat 企業賀卡詢價回覆", "您好，感謝詢問 SnowRealm Habitat 企業客製賀卡。我們已收到需求，會盡快提供方案與報價。\n\nSnowRealm 造界所"],
        followup: ["SnowRealm Habitat 跟進", "您好，跟進一下先前的詢價，有任何問題歡迎回覆這封信。\n\nSnowRealm 造界所"],
        custom: [String(body.subject ?? "SnowRealm Habitat"), String(body.text ?? "")],
      };
      const [subject, text] = templates[String(body.template ?? "custom")] ?? templates.custom;
      const ok = await sendEmail(String(body.to), subject.slice(0, 120), text.slice(0, 4000));
      if (!ok) return NextResponse.json({ ok: false, error: "send_failed" }, { status: 502 });
      return done({ sent: true });
    }
    case "redeem-generate": {
      const count = Math.min(500, Math.max(1, Number(body.count) || 1));
      const tier = ["dynamic", "interactive", "world", "pass"].includes(body.tier) ? body.tier : "interactive";
      const codes: string[] = [];
      for (let i = 0; i < count; i++) {
        const code = makeCode(tier); codes.push(code);
        await sql`INSERT INTO habitat_redeem_codes (code_hash, tier, batch)
          VALUES (${await sha256Hex(code)}, ${tier}, ${String(body.batch ?? "").slice(0, 60)})
          ON CONFLICT DO NOTHING`;
      }
      return done({ codes });
    }
    case "report-resolve": {
      await sql`UPDATE habitat_reports SET status=${body.status === "dismissed" ? "dismissed" : "resolved"}
        WHERE id=${Number(body.id)}`;
      if (body.revokeGift && body.giftId) {
        await sql`UPDATE habitat_gifts SET status='revoked' WHERE id=${String(body.giftId)}`;
      }
      return done();
    }
    case "pricing-set": {
      await sql`INSERT INTO habitat_pricing_overrides (key, value, updated_by, updated_at)
        VALUES (${String(body.key).slice(0, 60)}, ${String(body.value).slice(0, 60)}, ${a.email}, now())
        ON CONFLICT (key) DO UPDATE SET value=${String(body.value).slice(0, 60)}, updated_by=${a.email}, updated_at=now()`;
      return done({ note: "已存參數；站上顯示價格以 lib/pricing.ts 為準，套用需部署或接公開定價 API。" });
    }
    case "blind-adjust": {
      await sql`UPDATE habitat_blind_prizes SET stock=GREATEST(0, stock + ${Number(body.delta) || 0}),
        total=GREATEST(total, stock + ${Number(body.delta) || 0}) WHERE id=${Number(body.id)}`;
      return done();
    }
    case "event-upsert": {
      if (body.id) {
        await sql`UPDATE habitat_events_admin SET title=${String(body.title).slice(0, 120)},
          active=${Boolean(body.active)}, note=${String(body.note ?? "").slice(0, 300)} WHERE id=${Number(body.id)}`;
      } else {
        await sql`INSERT INTO habitat_events_admin (title, starts_at, ends_at, active, note)
          VALUES (${String(body.title).slice(0, 120)}, ${body.startsAt || null}, ${body.endsAt || null},
            ${body.active !== false}, ${String(body.note ?? "").slice(0, 300)})`;
      }
      return done();
    }
    case "order-create": {
      await sql`INSERT INTO habitat_orders (source, email, item, amount, status)
        VALUES (${String(body.source ?? "manual").slice(0, 30)}, ${String(body.email ?? "").slice(0, 160)},
          ${String(body.item ?? "").slice(0, 120)}, ${Math.max(0, Number(body.amount) || 0)},
          ${["pending", "paid", "cancelled"].includes(body.status) ? body.status : "pending"})`;
      return done();
    }
    case "revenue-add":
    case "revenue-csv-import": {
      const list = action === "revenue-add" ? [body.entry ?? body] : (Array.isArray(body.entries) ? body.entries.slice(0, 1000) : []);
      let inserted = 0, duplicated = 0; const errors: unknown[] = [];
      for (const [i, raw] of list.entries()) {
        const { ok, errors: errs, entry } = normalizeEntry(raw);
        if (!ok) { errors.push({ row: i + 1, errors: errs }); continue; }
        const key = dedupeKey(entry, action === "revenue-add" ? `manual:${Date.now()}:${i}` : "csv");
        const r = await sql`INSERT INTO habitat_revenue_entries
            (channel, external_id, dedupe_key, gross, fee, net, currency, occurred_at, item, note, source, status, created_by)
            VALUES (${entry.channel}, ${entry.externalId}, ${key}, ${entry.gross}, ${entry.fee}, ${entry.net},
              ${entry.currency}, ${entry.occurredAt}, ${entry.item}, ${entry.note},
              ${action === "revenue-add" ? "manual" : "csv"}, ${entry.status}, ${a.email})
            ON CONFLICT (dedupe_key) DO NOTHING RETURNING id`.catch(() => []);
        if (r.length) inserted++; else duplicated++;
      }
      return done({ inserted, duplicated, errors });
    }
    case "revenue-refund": {
      const rows = await sql`SELECT * FROM habitat_revenue_entries WHERE id=${Number(body.id)}`.catch(() => []);
      const orig = rows[0];
      if (!orig) return NextResponse.json({ ok: false, error: "not_found" }, { status: 404 });
      const gross = -Math.abs(Number(orig.gross));
      const fee = Math.abs(Number(orig.fee));
      const r = await sql`INSERT INTO habitat_revenue_entries
          (channel, external_id, dedupe_key, gross, fee, net, currency, occurred_at, item, note, source, status, refund_of, created_by)
          VALUES (${orig.channel}, ${orig.external_id}, ${`refund:${orig.id}`}, ${gross}, ${fee},
            ${gross + fee}, ${orig.currency}, CURRENT_DATE, ${orig.item},
            ${String(body.note ?? "退款沖銷").slice(0, 300)}, 'manual', 'refunded', ${orig.id}, ${a.email})
          ON CONFLICT (dedupe_key) DO NOTHING RETURNING id`.catch(() => []);
      if (!r.length) return NextResponse.json({ ok: false, error: "already_refunded" }, { status: 409 });
      return done({ refundId: r[0].id });
    }
    case "payment-refund": {
      // 退款：先標記訂單 refunded + 收入沖銷；向金流商申請退款需憑證，
      // 未設定時誠實回報需至金流後台手動退款，不假裝已退。
      const rows = await sql`SELECT * FROM habitat_payment_orders WHERE id=${String(body.orderId ?? "")}`.catch(() => []);
      const order = rows[0];
      if (!order) return NextResponse.json({ ok: false, error: "order_not_found" }, { status: 404 });
      if (order.status !== "paid") return NextResponse.json({ ok: false, error: "not_paid" }, { status: 409 });
      await sql`UPDATE habitat_payment_orders SET status='refunded' WHERE id=${order.id}`;
      await sql`INSERT INTO habitat_revenue_entries
          (channel, external_id, dedupe_key, gross, fee, net, currency, occurred_at, item, note, source, status, created_by)
          VALUES ('other', ${order.id}, ${`pay-refund:${order.id}`}, ${-Number(order.amount)}, 0,
            ${-Number(order.amount)}, 'TWD', CURRENT_DATE, ${order.tier},
            ${`${order.provider} 退款沖銷`}, 'manual', 'refunded', ${a.email})
          ON CONFLICT (dedupe_key) DO NOTHING`.catch(() => {});
      return done({ note: `訂單已標記退款並沖銷收入；請至 ${order.provider} 商家後台完成實際退款（API 退款需商家憑證與權限開通）。` });
    }
    case "etsy-sync": {
      if (!cleanEnv("ETSY_API_KEY")) {
        return NextResponse.json({ ok: false, error: "etsy_not_configured",
          message: "Etsy API 尚未啟用（ETSY_API_KEY 未設定），先用 CSV 匯入或手動記帳。" }, { status: 503 });
      }
      return NextResponse.json({ ok: false, error: "etsy_oauth_required",
        message: "Etsy 需 OAuth 授權店鋪後才能同步，骨架已備，授權流程待接。" }, { status: 501 });
    }
    default:
      return NextResponse.json({ ok: false, error: "unknown_action" }, { status: 400 });
  }
}
