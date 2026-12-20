import { NextRequest, NextResponse } from "next/server";
import { getDb, ensureSchema } from "@/lib/db";
import { emailOk } from "@/lib/notify";

// 寄件人查已開啟狀態；也可設定開啟通知 email。
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const sql = getDb();
  if (!sql) return NextResponse.json({ statuses: {} });
  await ensureSchema();
  if (body?.action === "set-notify") {
    const giftId = String(body.giftId ?? "").slice(0, 64);
    const email = String(body.email ?? "").trim();
    const lineUserId = String(body.lineUserId ?? "").slice(0, 64);
    if (!giftId || (!emailOk(email) && !lineUserId)) return NextResponse.json({ error: "bad_request" }, { status: 400 });
    await sql`INSERT INTO habitat_gift_opens (gift_id, notify_email, line_user_id)
      VALUES (${giftId}, ${emailOk(email) ? email : null}, ${lineUserId || null})
      ON CONFLICT (gift_id) DO UPDATE SET
        notify_email = COALESCE(EXCLUDED.notify_email, habitat_gift_opens.notify_email),
        line_user_id = COALESCE(EXCLUDED.line_user_id, habitat_gift_opens.line_user_id)`;
    return NextResponse.json({ ok: true });
  }
  const ids = (Array.isArray(body?.giftIds) ? body.giftIds : []).slice(0, 50).map(String);
  if (!ids.length) return NextResponse.json({ statuses: {} });
  const rows = await sql`SELECT gift_id, opened_at FROM habitat_gift_opens WHERE gift_id = ANY(${ids})`;
  const statuses: Record<string, string | null> = {};
  for (const r of rows as any[]) statuses[r.gift_id] = r.opened_at;
  return NextResponse.json({ statuses });
}
