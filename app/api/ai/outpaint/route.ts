import { NextResponse } from "next/server";
import { createHash } from "crypto";
import { outpaintPlan, FREE_DAILY, PAID_DAILY } from "@/lib/outpaint.mjs";
import { getDb, ensureSchema } from "@/lib/db";

export const maxDuration = 300;

// AI 擴圖（fal.ai FLUX.2 Pro Outpaint）：env FAL_KEY 未設定誠實停用。
// 使用者明確同意後才把照片送 fal；我們不保存原圖與結果（結果回瀏覽器本機）。
// 免費每日限次（IP hash 計數）；付費/通行證提高上限（金流未接，權益目前本機判定）。
export async function GET() {
  return NextResponse.json({ enabled: Boolean(process.env.FAL_KEY?.trim()) });
}

export async function POST(req: Request) {
  const key = process.env.FAL_KEY?.trim();
  if (!key) return NextResponse.json({ error: "ai_not_configured", message: "AI 擴圖尚未啟用（FAL_KEY 未設定），先用相框模式。" }, { status: 503 });
  const body = await req.json().catch(() => ({}));
  const { image, width, height, consent, paid } = body ?? {};
  if (consent !== true) return NextResponse.json({ error: "consent_required", message: "需要你同意把照片送到 fal.ai 處理才能擴圖。" }, { status: 400 });
  if (typeof image !== "string" || !image.startsWith("data:image/") || image.length > 8_000_000)
    return NextResponse.json({ error: "bad_image", message: "照片格式不支援或太大（上限約 6MB）。" }, { status: 400 });
  const plan = outpaintPlan(Number(width) || 0, Number(height) || 0);
  if (!plan.length) return NextResponse.json({ error: "already_wide", message: "這張已接近 2:1，不需要擴圖，直接當全景場景即可。" }, { status: 400 });

  // 每日限次
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const ipHash = createHash("sha256").update(ip).digest("hex").slice(0, 32);
  const limit = paid ? PAID_DAILY : FREE_DAILY;
  const sql = getDb();
  try {
    if (!sql) throw new Error("no db");
    await ensureSchema();
    await sql`CREATE TABLE IF NOT EXISTS habitat_outpaint_usage (ip_hash text, day date, count int DEFAULT 0, PRIMARY KEY (ip_hash, day))`;
    const rows = await sql`SELECT count FROM habitat_outpaint_usage WHERE ip_hash=${ipHash} AND day=CURRENT_DATE`;
    const used = Number(rows[0]?.count ?? 0);
    if (used >= limit) return NextResponse.json({ error: "daily_limit", message: `今天免費擴圖次數用完了（每日 ${limit} 次）。付費/通行證可提高上限，或先用相框模式。` }, { status: 429 });
    await sql`INSERT INTO habitat_outpaint_usage (ip_hash, day, count) VALUES (${ipHash}, CURRENT_DATE, 1)
      ON CONFLICT (ip_hash, day) DO UPDATE SET count = habitat_outpaint_usage.count + 1`;
  } catch { /* DB 不可用不擋主流程，但仍受 fal 成本保護於部署層 */ }

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const send = (obj: unknown) => controller.enqueue(encoder.encode(JSON.stringify(obj) + "\n"));
      try {
        let current: string = image;
        for (let i = 0; i < plan.length; i++) {
          send({ stage: "expanding", step: i + 1, total: plan.length, message: `AI 擴圖中（第 ${i + 1}/${plan.length} 步）…` });
          const res = await fetch("https://fal.run/fal-ai/flux-2-pro/outpaint", {
            method: "POST",
            headers: { Authorization: `Key ${key}`, "Content-Type": "application/json" },
            body: JSON.stringify({ image_url: current, ...plan[i], output_format: "jpeg", mode: "fast" }),
          });
          if (!res.ok) throw new Error(`fal ${res.status}`);
          const data = await res.json();
          const url = data?.images?.[0]?.url;
          if (!url) throw new Error("fal no image");
          current = url;
        }
        send({ stage: "done", imageUrl: current });
      } catch {
        send({ stage: "error", message: "AI 擴圖失敗，已退回相框模式，照片不會變形。" });
      } finally {
        controller.close();
      }
    },
  });
  return new Response(stream, { headers: { "Content-Type": "application/x-ndjson", "Cache-Control": "no-store" } });
}
