import { NextResponse } from "next/server";
import { auth, authConfigured, smtpConfigured, googleConfigured, authTestMode } from "@/lib/auth";
import { listConsents, syncMeta, audit, purgeMemberData } from "@/lib/member-db";
import { buildDataExport, POLICY_VERSION } from "@/lib/member-core";

async function sessionUser(req: Request) {
  if (!authConfigured) return null;
  const s = await auth.api.getSession({ headers: req.headers });
  return s?.user ?? null;
}

/** 會員系統狀態：誠實回報哪些已啟用、哪些缺 env。 */
export async function GET(req: Request) {
  const user = await sessionUser(req);
  const url = new URL(req.url);
  if (url.searchParams.get("export") === "1") {
    if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
    const sessions = await auth.api.listSessions({ headers: req.headers }).catch(() => []);
    const data = buildDataExport({
      user, consents: await listConsents(user.id),
      sessions: Array.isArray(sessions) ? sessions : [], syncMeta: await syncMeta(user.id),
    });
    await audit("data_exported", user.id);
    return new NextResponse(JSON.stringify(data, null, 2), {
      headers: { "content-type": "application/json", "content-disposition": "attachment; filename=\"habitat-my-data.json\"" },
    });
  }
  return NextResponse.json({
    configured: authConfigured, testMode: authTestMode,
    magicLink: authConfigured && (smtpConfigured || authTestMode),
    passkey: authConfigured, google: googleConfigured,
    policyVersion: POLICY_VERSION, user: user ? { id: user.id, email: user.email, name: user.name } : null,
  });
}

/** 改暱稱 */
export async function PATCH(req: Request) {
  const user = await sessionUser(req);
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { name } = await req.json().catch(() => ({}));
  if (typeof name !== "string" || !name.trim() || name.length > 40)
    return NextResponse.json({ error: "invalid_name" }, { status: 400 });
  await auth.api.updateUser({ headers: req.headers, body: { name: name.trim() } });
  await audit("name_updated", user.id);
  return NextResponse.json({ ok: true, name: name.trim() });
}

/** 刪除帳號：先清自有資料與雲端密文刪除請求，再刪 Better Auth 使用者（連帶 session/account/passkey）。 */
export async function DELETE(req: Request) {
  const user = await sessionUser(req);
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  await purgeMemberData(user.id);
  await auth.api.deleteUser({ headers: req.headers, body: {} });
  return NextResponse.json({ ok: true, deleted: true });
}
