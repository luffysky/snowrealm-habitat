import { cleanEnv, cleanEnvText } from "@/lib/env";
import { getDb, ensureSchema } from "./db";

// 排程寄送與已開啟通知：Resend 寄信，領取碼永遠不進信件。
export async function sendEmail(to: string, subject: string, text: string): Promise<boolean> {
  const key = cleanEnv("RESEND_API_KEY");
  if (!key) return false;
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
      body: JSON.stringify({
        from: "SnowRealm Habitat <service@snowrealm.pet>",
        to: [to], subject, text,
      }),
    });
    return res.ok;
  } catch { return false; }
}

export const emailOk = (s: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s) && s.length <= 160;

/** 檢查到期排程並寄送；失敗重試（attempts<5），由 cron 與 API 機會性觸發 */
export async function processDueSchedules(): Promise<{ sent: number; failed: number }> {
  const sql = getDb();
  if (!sql) return { sent: 0, failed: 0 };
  await ensureSchema();
  const due = await sql`
    SELECT id, gift_link, recipient_email, sender_name FROM habitat_scheduled_gifts
    WHERE status = 'pending' AND send_at <= now() AND attempts < 5
    ORDER BY send_at LIMIT 20`;
  let sent = 0, failed = 0;
  for (const row of due as any[]) {
    const ok = await sendEmail(
      row.recipient_email,
      "你收到一份專屬禮物 — SnowRealm Habitat",
      `${row.sender_name ? `${row.sender_name} ` : "有人"}為你準備了一份專屬禮物。\n\n開啟連結：${row.gift_link}\n\n開啟時需要領取碼，領取碼不會出現在這封信裡，請向寄件人另外索取（這是為了保護你的禮物不被別人打開）。\n\nSnowRealm Habitat 萬物寄居所\n每一份回憶，都值得擁有一個家。`,
    );
    if (ok) {
      await sql`UPDATE habitat_scheduled_gifts SET status='sent', sent_at=now(), attempts=attempts+1 WHERE id=${row.id}`;
      sent++;
    } else {
      await sql`UPDATE habitat_scheduled_gifts SET attempts=attempts+1,
        status = CASE WHEN attempts+1 >= 5 THEN 'failed' ELSE 'pending' END,
        last_error='resend_failed' WHERE id=${row.id}`;
      failed++;
    }
  }
  return { sent, failed };
}
