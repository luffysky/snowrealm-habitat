import { NextResponse } from "next/server";
// 伺服器時間（倒數開啟以此為準，防改手機時鐘）
export async function GET() {
  return NextResponse.json({ now: new Date().toISOString() });
}
