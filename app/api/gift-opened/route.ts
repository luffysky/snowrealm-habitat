import { NextRequest, NextResponse } from "next/server";
import { getDb, ensureSchema } from "@/lib/db";
import { sendEmail } from "@/lib/notify";
import { linePush } from "@/lib/line-push";

// 已開啟通知：只記錄首次開啟事件時間，不追蹤裝置指紋。
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const giftId = String(body?.giftId ?? "").slice(0, 64);
  if (!giftId) return NextResponse.json({ error: "bad_request" }, { status: 400 });
  const sql = getDb();
  if (!sql) return NextResponse.json({ recorded: false });
  await ensureSchema();
  const rows = await sql`INSERT INTO habitat_gift_opens (gift_id, opened_at)
    VALUES (${giftId}, now())
    ON CONFLICT (gift_id) DO UPDATE SET opened_at = COALESCE(habitat_gift_opens.opened_at, now())
    RETURNING opened_at, notify_email, notified_at, line_user_id`;
  const row = (rows as any[])[0];
  if (row?.notify_email && !row.notified_at) {
    const ok = await sendEmail(
      row.notify_email,
      "你的禮物被開啟了 — SnowRealm Habitat",
      `你送出的禮物剛剛被開啟了（${new Date(row.opened_at).toLocaleString("zh-TW", { timeZone: "Asia/Taipei" })}，台北時間）。\n\n到「我的收藏／我送出的禮物」可以看狀態與回覆。\n\nSnowRealm Habitat 萬物寄居所`,
    );
    if (ok) await sql`UPDATE habitat_gift_opens SET notified_at=now() WHERE gift_id=${giftId}`;
  }
  if (row?.line_user_id && !row.notified_at) {
    await linePush(row.line_user_id, "你送出的禮物被開啟了。到「我的收藏／我送出的禮物」看狀態與回覆：https://habitat.snowrealm.pet/collection");
  }
  return NextResponse.json({ recorded: true, openedAt: row?.opened_at ?? null });
}
