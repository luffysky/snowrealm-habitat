import { auth, authConfigured } from "@/lib/auth";
import { toNextJsHandler } from "better-auth/next-js";
import { NextResponse } from "next/server";

const handler = toNextJsHandler(auth);
const disabled = () => NextResponse.json(
  { error: "auth_not_configured", message: "會員系統尚未啟用（資料庫或金鑰未配置），訪客功能不受影響。" },
  { status: 503 },
);
export const GET = (req: Request) => (authConfigured ? handler.GET(req) : disabled());
export const POST = (req: Request) => (authConfigured ? handler.POST(req) : disabled());
