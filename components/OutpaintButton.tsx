"use client";
import { useEffect, useState } from "react";
import { Sparkles, Loader2 } from "lucide-react";
import { hasPaidEntitlement } from "@/lib/bind-token";

// AI 擴圖成 2:1 全景（fal.ai FLUX）：同意才上傳、進度串流、失敗退回相框
export default function OutpaintButton({ image, onDone, onFail }: {
  image: string | null;
  onDone: (dataUrl: string) => void;
  onFail: (msg: string) => void;
}) {
  const [enabled, setEnabled] = useState<boolean | null>(null);
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState("");
  useEffect(() => {
    fetch("/api/ai/outpaint").then((r) => r.json()).then((d) => setEnabled(Boolean(d.enabled))).catch(() => setEnabled(false));
  }, []);

  async function prepare(src: string): Promise<{ dataUrl: string; w: number; h: number }> {
    const im = await new Promise<HTMLImageElement>((res, rej) => {
      const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src;
    });
    const scale = Math.min(1, 1024 / im.naturalHeight);
    const w = Math.round(im.naturalWidth * scale), h = Math.round(im.naturalHeight * scale);
    const c = document.createElement("canvas"); c.width = w; c.height = h;
    c.getContext("2d")!.drawImage(im, 0, 0, w, h);
    return { dataUrl: c.toDataURL("image/jpeg", 0.9), w, h };
  }

  // 接縫 wrap：左右邊緣交叉淡化，轉一圈接縫不明顯
  async function seamWrap(url: string): Promise<string> {
    const im = await new Promise<HTMLImageElement>((res, rej) => {
      const i = new Image(); i.crossOrigin = "anonymous"; i.onload = () => res(i); i.onerror = rej; i.src = url;
    });
    const W = 2048, H = 1024;
    const c = document.createElement("canvas"); c.width = W; c.height = H;
    const ctx = c.getContext("2d")!;
    ctx.drawImage(im, 0, 0, W, H);
    try {
      const blend = 160;
      const grad = ctx.createLinearGradient(0, 0, blend, 0);
      grad.addColorStop(0, "rgba(0,0,0,1)"); grad.addColorStop(1, "rgba(0,0,0,0)");
      const tmp = document.createElement("canvas"); tmp.width = W; tmp.height = H;
      const tctx = tmp.getContext("2d")!;
      // 右半部平移過來疊左邊緣
      tctx.drawImage(c, -W + blend, 0);
      tctx.globalCompositeOperation = "destination-in";
      tctx.fillStyle = grad; tctx.fillRect(0, 0, blend, H);
      ctx.drawImage(tmp, 0, 0);
      return c.toDataURL("image/jpeg", 0.88);
    } catch {
      return url; // CORS 受限時直接用原圖 URL
    }
  }

  async function run() {
    if (!image || !consent || busy) return;
    setBusy(true); setProgress("準備照片…");
    try {
      const prep = await prepare(image);
      const res = await fetch("/api/ai/outpaint", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image: prep.dataUrl, width: prep.w, height: prep.h, consent: true, paid: hasPaidEntitlement() }),
      });
      if (!res.ok || !res.body) {
        const d = await res.json().catch(() => ({}));
        throw new Error(d.message || "AI 擴圖失敗，已退回相框模式。");
      }
      const reader = res.body.getReader();
      const dec = new TextDecoder();
      let buf = "", finalUrl = "";
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        buf += dec.decode(value, { stream: true });
        const lines = buf.split("\n"); buf = lines.pop() ?? "";
        for (const line of lines) {
          if (!line.trim()) continue;
          const evt = JSON.parse(line);
          if (evt.message) setProgress(evt.message);
          if (evt.stage === "done") finalUrl = evt.imageUrl;
          if (evt.stage === "error") throw new Error(evt.message);
        }
      }
      if (!finalUrl) throw new Error("AI 擴圖失敗，已退回相框模式。");
      setProgress("處理全景接縫…");
      onDone(await seamWrap(finalUrl));
      setProgress("擴圖完成，已切換成 360 全景場景。");
    } catch (e) {
      const msg = e instanceof Error ? e.message : "AI 擴圖失敗，已退回相框模式。";
      setProgress(msg);
      onFail(msg);
    } finally { setBusy(false); }
  }

  if (enabled === false) {
    return <p className="privacy-note">AI 擴圖成全景：尚未啟用（伺服器未設定 FAL_KEY）。先用相框模式，一般照片不會變形。</p>;
  }
  return (
    <div className="outpaint-box">
      <label className="check-row">
        <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
        我同意把這張照片送到 fal.ai（FLUX）做 AI 擴圖。照片只用於這次擴圖，我們不保存原圖；免費每日 3 次，付費／通行證每日 30 次。
      </label>
      <button type="button" className="btn ghost small" disabled={!image || !consent || busy || enabled === null} onClick={run}>
        {busy ? <Loader2 size={15} className="spin" /> : <Sparkles size={15} />}
        {busy ? "擴圖中…" : image ? "AI 擴圖成 360 全景" : "先在背景分頁上傳一般照片"}
      </button>
      {progress && <p className="privacy-note" role="status">{progress}</p>}
    </div>
  );
}
