import { NextRequest, NextResponse } from "next/server";
import { getDb, ensureSchema } from "@/lib/db";

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  if (!body?.productSlug || !body?.contact || String(body.contact).length > 120) {
    return NextResponse.json({ error: "bad_request" }, { status: 400 });
  }
  const sql = getDb();
  if (!sql) return NextResponse.json({ cloud: false, stored: false });
  await ensureSchema();
  await sql`INSERT INTO habitat_intents (product_slug, contact)
    VALUES (${body.productSlug}, ${String(body.contact).slice(0, 120)})`;
  return NextResponse.json({ cloud: true, stored: true });
}
