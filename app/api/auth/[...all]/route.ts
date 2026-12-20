import { auth, authConfigured, ensureAuthTables } from "@/lib/auth";
import { toNextJsHandler } from "better-auth/next-js";
import { NextResponse } from "next/server";

const handler = toNextJsHandler(auth);
const disabled = () => NextResponse.json(
  { error: "auth_not_configured", message: "會員系統尚未啟用（資料庫或金鑰未配置），訪客功能不受影響。" },
  { status: 503 },
);
async function handle(req: Request, method: "GET" | "POST") {
  if (!authConfigured) return disabled();
  await ensureAuthTables();
  return handler[method](req);
}
export const GET = (req: Request) => handle(req, "GET");
export const POST = (req: Request) => handle(req, "POST");
