import { NextResponse } from "next/server";
import { auth, authConfigured } from "@/lib/auth";
import { recordConsent, listConsents, audit } from "@/lib/member-db";

async function uid(req: Request) {
  if (!authConfigured) return null;
  const s = await auth.api.getSession({ headers: req.headers });
  return s?.user?.id ?? null;
}
export async function POST(req: Request) {
  const userId = await uid(req);
  if (!userId) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { locale } = await req.json().catch(() => ({}));
  const rec = await recordConsent(userId, typeof locale === "string" ? locale : "zh-TW");
  await audit("consent_recorded", userId);
  return NextResponse.json({ ok: true, consent: rec });
}
export async function GET(req: Request) {
  const userId = await uid(req);
  if (!userId) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  return NextResponse.json({ consents: await listConsents(userId) });
}
