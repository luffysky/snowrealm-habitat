import { cleanEnv, cleanEnvText } from "@/lib/env";
import { NextRequest, NextResponse } from "next/server";
import { processDueSchedules } from "@/lib/notify";

// Vercel Cron 觸發：檢查到期排程寄送。CRON_SECRET 有設定時驗證。
export async function GET(req: NextRequest) {
  const secret = cleanEnv("CRON_SECRET");
  if (secret && req.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const result = await processDueSchedules();
  return NextResponse.json({ ok: true, ...result });
}
