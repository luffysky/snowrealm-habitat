"use client";
import { useState } from "react";
import Link from "next/link";
import { Sparkles, Wand2 } from "lucide-react";
import type { CardDesign } from "@/lib/design";
import { defaultStep } from "@/lib/interactions";

// AI 祝福 + AI 設計助手（免費限次、付費不限；聖誕免費體驗）
const FREE_LIMIT = 5;
function useCount(key: string) {
  const today = new Date().toDateString();
  try {
    const raw = JSON.parse(localStorage.getItem(key) || "{}");
    return raw.date === today ? raw.n ?? 0 : 0;
  } catch { return 0; }
}
function bump(key: string) {
  const today = new Date().toDateString();
  localStorage.setItem(key, JSON.stringify({ date: today, n: useCount(key) + 1 }));
}

export default function AiAssistant({ design, setDesign, recipient, setMessage, occasion }: {
  design: CardDesign; setDesign: (d: CardDesign) => void;
  recipient: string; setMessage: (m: string) => void; occasion: string;
}) {
  const [relation, setRelation] = useState("朋友");
  const [tone, setTone] = useState("溫暖");
  const [lines, setLines] = useState<string[]>([]);
  const [need, setNeed] = useState("");
  const [rec, setRec] = useState<any>(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  const genBlessing = async () => {
    if (useCount("habitat-ai-blessing") >= FREE_LIMIT) {
      setNote(`今日免費次數已用完（${FREE_LIMIT} 次）；付費版不限次，聖誕首發免費體驗期間明天重置。`);
      return;
    }
    setBusy(true);
    const res = await fetch("/api/ai/blessing", {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ relation, tone, occasion, recipient }),
    }).catch(() => null);
    const data = await res?.json().catch(() => ({}));
    bump("habitat-ai-blessing");
    setLines(data.lines ?? []);
    setNote(data.note ?? (data.source === "template" ? "" : `由 AI 生成（${data.source}），挑一句可再修改。`));
    setBusy(false);
  };
  const genDesign = async () => {
    if (useCount("habitat-ai-design") >= FREE_LIMIT) {
      setNote(`今日免費次數已用完（${FREE_LIMIT} 次）；付費版不限次。`);
      return;
    }
    setBusy(true);
    const res = await fetch("/api/ai/design", {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ need }),
    }).catch(() => null);
    const data = await res?.json().catch(() => ({}));
    bump("habitat-ai-design");
    setRec(data);
    setNote(data.note ?? "");
    setBusy(false);
  };
  const applyRec = () => {
    if (!rec) return;
    const occ = occasion === "過年限定" ? "new-year" : "christmas";
    setDesign({
      ...design,
      effects: rec.effects.map((id: string) => ({ id, density: 50, speed: 50, size: 50 })),
      stickers: rec.stickers.map((type: string, i: number) => ({
        uid: Math.random().toString(36).slice(2, 9), type,
        x: 20 + i * 28, y: 16 + i * 6, scale: 1, rotation: 0, flip: false,
      })),
      interactions: {
        steps: rec.steps.map((t: string) => defaultStep(t, occ)),
        allowSkip: false, sound: true,
      },
    });
    setNote("已套用推薦的特效、貼紙與環節順序，可再微調。商品推薦請點下方連結前往。");
  };
  return (
    <section className="paid-features">
      <h3><Sparkles size={18} /> AI 助手 <span className="paid-badge">免費限次・聖誕免費體驗</span></h3>
      <div className="paid-block">
        <h4>AI 祝福</h4>
        <div className="preset-row">
          {["朋友", "情侶", "家人", "同事", "長輩"].map((r) => (
            <button key={r} type="button" className={relation === r ? "chip active" : "chip"} onClick={() => setRelation(r)}>{r}</button>
          ))}
          {["溫暖", "幽默", "浪漫", "正式"].map((t) => (
            <button key={t} type="button" className={tone === t ? "chip active" : "chip"} onClick={() => setTone(t)}>{t}</button>
          ))}
          <button type="button" className="btn gold small" disabled={busy} onClick={genBlessing}>生成 3 句祝福</button>
        </div>
        {lines.map((l) => (
          <button key={l} type="button" className="ai-line" onClick={() => setMessage(l)}>{l}</button>
        ))}
      </div>
      <div className="paid-block">
        <h4><Wand2 size={16} /> AI 設計助手</h4>
        <span className="copy-row">
          <input value={need} onChange={(e) => setNeed(e.target.value)} placeholder="一句需求：送給媽媽，溫暖一點，過年用" />
          <button type="button" className="btn gold small" disabled={busy || !need} onClick={genDesign}>推薦設計</button>
        </span>
        {rec && (
          <div>
            <p>{rec.reason}</p>
            <p className="privacy-note">推薦商品：<Link href={`/studio/${rec.productSlug}`}>{rec.productSlug}</Link>・特效 {rec.effects.join("、")}・環節 {rec.steps.join(" → ")}</p>
            <button type="button" className="btn gold small" onClick={applyRec}>一鍵套用到目前卡片</button>
          </div>
        )}
      </div>
      {note && <p className="privacy-note" role="status">{note}</p>}
      <p className="privacy-note">隱私：只送你輸入的需求與選項，禮物明文不進 AI。</p>
    </section>
  );
}
