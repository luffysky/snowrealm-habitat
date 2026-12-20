import { NextRequest, NextResponse } from "next/server";
import { getDb, ensureSchema, sha256Hex } from "@/lib/db";
import { emailOk, processDueSchedules } from "@/lib/notify";

// 排程寄送：寄件人填收件人 email 並明確同意；領取碼不進信件。
// action: create | cancel
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const sql = getDb();
  if (!sql) return NextResponse.json({ stored: false, reason: "db_not_configured" });
  await ensureSchema();

  if (body?.action === "cancel") {
    const hash = await sha256Hex(String(body.cancelToken ?? ""));
    const rows = await sql`UPDATE habitat_scheduled_gifts SET status='cancelled'
      WHERE id=${Number(body.id)} AND cancel_token_hash=${hash} AND status='pending'
      RETURNING id`;
    return NextResponse.json({ cancelled: (rows as any[]).length > 0 });
  }

  const giftId = String(body?.giftId ?? "").slice(0, 64);
  const giftLink = String(body?.giftLink ?? "").slice(0, 2000);
  const recipientEmail = String(body?.recipientEmail ?? "").trim();
  const senderEmail = String(body?.senderEmail ?? "").trim();
  const senderName = String(body?.senderName ?? "").slice(0, 60);
  const sendAt = new Date(String(body?.sendAt ?? ""));
  if (!giftId || !giftLink.startsWith("https://") || !emailOk(recipientEmail)
      || body?.consent !== true || isNaN(sendAt.getTime())
      || sendAt.getTime() < Date.now() - 60_000
      || sendAt.getTime() > Date.now() + 366 * 86400_000) {
    return NextResponse.json({ error: "bad_request" }, { status: 400 });
  }
  const cancelToken = crypto.randomUUID() + crypto.randomUUID();
  const rows = await sql`INSERT INTO habitat_scheduled_gifts
    (gift_id, gift_link, recipient_email, sender_name, sender_email, send_at, cancel_token_hash)
    VALUES (${giftId}, ${giftLink}, ${recipientEmail}, ${senderName},
      ${senderEmail && emailOk(senderEmail) ? senderEmail : null},
      ${sendAt.toISOString()}, ${await sha256Hex(cancelToken)})
    RETURNING id`;
  // 已開啟通知 email（寄件人選填）
  if (senderEmail && emailOk(senderEmail)) {
    await sql`INSERT INTO habitat_gift_opens (gift_id, notify_email) VALUES (${giftId}, ${senderEmail})
      ON CONFLICT (gift_id) DO UPDATE SET notify_email=EXCLUDED.notify_email`;
  }
  // 機會性觸發到期寄送（cron 之外的保險）
  processDueSchedules().catch(() => {});
  return NextResponse.json({ stored: true, id: (rows as any[])[0].id, cancelToken, sendAt: sendAt.toISOString() });
}
