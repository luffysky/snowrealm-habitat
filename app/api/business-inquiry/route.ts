import { NextRequest, NextResponse } from "next/server";
import { getDb, ensureSchema } from "@/lib/db";

// 企業詢價：存 DB，人工回覆。不假自動報價、不自動寄信承諾。
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const company = String(body?.company ?? "").trim().slice(0, 120);
  const contactName = String(body?.contactName ?? "").trim().slice(0, 80);
  const contact = String(body?.contact ?? "").trim().slice(0, 160);
  const quantity = String(body?.quantity ?? "").trim().slice(0, 40);
  const needs = String(body?.needs ?? "").trim().slice(0, 2000);
  if (!company || !contactName || !contact || !quantity) {
    return NextResponse.json({ error: "bad_request" }, { status: 400 });
  }
  const sql = getDb();
  if (!sql) return NextResponse.json({ stored: false, reason: "db_not_configured" });
  await ensureSchema();
  await sql`INSERT INTO habitat_business_inquiries (company, contact_name, contact, quantity, needs)
    VALUES (${company}, ${contactName}, ${contact}, ${quantity}, ${needs})`;
  return NextResponse.json({ stored: true });
}
