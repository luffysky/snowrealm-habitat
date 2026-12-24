"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { Check, ChevronRight, Gift, Lightbulb, Mic, RotateCcw, Sparkles, Star, Trash2, Volume2, VolumeX } from "lucide-react";
import {
  normalizePlan, answerMatches, findFeedback, findDirection,
  type InteractionPlan, type InteractionStep,
} from "@/lib/interactions";
import { stickerSrc } from "@/lib/design";

/** 互動環節播放器：收件人依序完成買家編排的真互動，才揭曉最終祝福。 */

function chime(enabled: boolean) {
  if (!enabled) return;
  try {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ac = new AC();
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      const o = ac.createOscillator(); const g = ac.createGain();
      o.type = "sine"; o.frequency.value = f;
      g.gain.setValueAtTime(0.12, ac.currentTime + i * 0.11);
      g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + i * 0.11 + 0.5);
      o.connect(g).connect(ac.destination);
      o.start(ac.currentTime + i * 0.11); o.stop(ac.currentTime + i * 0.11 + 0.55);
    });
  } catch { /* 音效不可用時靜默 */ }
}

export default function InteractionPlayer({ plan, occasion, image, previewMode, onDone }: {
  plan: InteractionPlan;
  occasion: "christmas" | "new-year";
  image: string;
  previewMode?: boolean;
  onDone: () => void;
}) {
  const normalized = normalizePlan(plan);
  const [idx, setIdx] = useState(0);
  const [reveal, setReveal] = useState<string | null>(null);
  const [sound, setSound] = useState(normalized.sound);
  const step = normalized.steps[idx];
  const ny = occasion === "new-year";

  if (!step) return null;

  const complete = (text?: string) => {
    chime(sound);
    setReveal(text ?? step.reveal ?? "完成了！");
  };
  const next = () => {
    setReveal(null);
    if (idx + 1 >= normalized.steps.length) onDone();
    else setIdx(idx + 1);
  };

  return (
    <div className={`interaction-player${ny ? " ny" : ""}`}>
      <div className="ip-head">
        <span className="eyebrow">{ny ? "過年互動環節" : "聖誕互動環節"} · 第 {idx + 1} / {normalized.steps.length} 關</span>
        <button type="button" className="ip-icon-btn" aria-label={sound ? "關閉音效" : "開啟音效"}
          onClick={() => setSound(!sound)}>{sound ? <Volume2 size={17} /> : <VolumeX size={17} />}</button>
      </div>
      <div className="ip-progress" aria-hidden="true">
        {normalized.steps.map((s, i) => (
          <span key={s.uid} className={i < idx || reveal ? "done" : i === idx ? "now" : ""} />
        ))}
      </div>
      <h3 className="ip-title">{step.title}</h3>
      {step.hint && <p className="ip-hint">{step.hint}</p>}

      {reveal !== null ? (
        <div className="ip-reveal" role="status">
          <Sparkles size={30} />
          {step.image && /* eslint-disable-next-line @next/next/no-img-element */ <img src={step.image} alt="揭曉照片" />}
          <p>{reveal}</p>
          <button type="button" className="btn gold big" onClick={next}>
            {idx + 1 >= normalized.steps.length ? "開啟最終祝福" : "下一關"} <ChevronRight size={17} />
          </button>
        </div>
      ) : (
        <StepStage key={step.uid} step={step} occasion={occasion} image={image} onComplete={complete} />
      )}

      <div className="ip-foot">
        {previewMode && (
          <button type="button" className="btn ghost small" onClick={onDone}>跳過預覽，看卡面</button>
        )}
        {!previewMode && normalized.allowSkip && reveal === null && (
          <button type="button" className="btn ghost small" onClick={onDone}>放棄闖關，直接看祝福</button>
        )}
        {!previewMode && !normalized.allowSkip && reveal === null && (
          <small className="privacy-note">完成這一關，才能繼續往下。</small>
        )}
      </div>
    </div>
  );
}

function StepStage({ step, occasion, image, onComplete }: {
  step: InteractionStep; occasion: "christmas" | "new-year"; image: string;
  onComplete: (text?: string) => void;
}) {
  const scene = step.image || image;
  switch (step.type) {
    case "light-up": return <LightUp step={step} occasion={occasion} scene={scene} onComplete={onComplete} />;
    case "gift-box": return <GiftBox step={step} onComplete={onComplete} />;
    case "scratch": return <Scratch step={step} occasion={occasion} onComplete={onComplete} />;
    case "find-hidden": return <FindHidden step={step} occasion={occasion} scene={scene} onComplete={onComplete} />;
    case "three-doors": return <ThreeDoors step={step} occasion={occasion} onComplete={onComplete} />;
    case "decorate": return <Decorate step={step} occasion={occasion} scene={scene} onComplete={onComplete} />;
    case "quiz": return <Quiz step={step} onComplete={onComplete} />;
    case "shake": return <Shake step={step} onComplete={onComplete} />;
    case "blow-candle": return <BlowCandle step={step} onComplete={onComplete} />;
    case "puzzle": return <Puzzle step={step} scene={scene} onComplete={onComplete} />;
    case "snowman": return <Snowman step={step} onComplete={onComplete} />;
    case "catch-gifts": return <CatchGifts step={step} occasion={occasion} onComplete={onComplete} />;
    case "tap-stars": return <TapStars step={step} occasion={occasion} onComplete={onComplete} />;
    case "memory-match": return <MemoryMatch step={step} occasion={occasion} onComplete={onComplete} />;
    default: return null;
  }
}

/* ---------- 點亮燈飾 ---------- */
function LightUp({ step, occasion, scene, onComplete }: StageProps & { scene: string }) {
  const total = Math.max(4, Math.min(8, step.count || 6));
  const [lit, setLit] = useState<number[]>([]);
  const pos = [[50, 16], [38, 30], [62, 30], [30, 48], [50, 46], [70, 48], [40, 66], [60, 66]];
  return (
    <div className="ip-stage">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="ip-scene" src={scene} alt="" />
      <div className="ip-dim" style={{ opacity: 0.55 - (lit.length / total) * 0.45 }} />
      {pos.slice(0, total).map(([x, y], i) => (
        <button key={i} type="button" aria-label={`點亮第 ${i + 1} 顆燈`}
          className={`ip-bulb${lit.includes(i) ? " lit" : ""}`}
          style={{ left: `${x}%`, top: `${y}%` }}
          onClick={() => {
            if (lit.includes(i)) return;
            const next = [...lit, i]; setLit(next);
            if (next.length >= total) setTimeout(() => onComplete(), 650);
          }} />
      ))}
      <p className="ip-status">已點亮 {lit.length} / {total}{occasion === "new-year" ? " 盞燈籠" : " 顆燈"}</p>
    </div>
  );
}

type StageProps = {
  step: InteractionStep; occasion: "christmas" | "new-year";
  onComplete: (text?: string) => void;
};

/* ---------- 開禮物盒 ---------- */
function GiftBox({ step, onComplete }: { step: InteractionStep; onComplete: (t?: string) => void }) {
  const need = Math.max(1, Math.min(10, step.count || 3));
  const [taps, setTaps] = useState(0);
  return (
    <div className="ip-stage ip-center">
      <button type="button" className={`ip-gift${taps > 0 ? " shake" : ""}`} aria-label="拆禮物盒"
        onClick={() => {
          const n = taps + 1; setTaps(n);
          if (n >= need) setTimeout(() => onComplete(), 450);
        }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={stickerSrc("gift")} alt="禮物盒" />
      </button>
      <p className="ip-status">{taps >= need ? "拆開了！" : `再點 ${need - taps} 下拆開它`}</p>
    </div>
  );
}

/* ---------- 刮刮卡 ---------- */
function Scratch({ step, occasion, onComplete }: StageProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const [pct, setPct] = useState(0);
  const doneRef = useRef(false);
  useEffect(() => {
    const c = canvasRef.current; const wrap = wrapRef.current;
    if (!c || !wrap) return;
    const r = wrap.getBoundingClientRect();
    c.width = Math.round(r.width); c.height = Math.round(r.height);
    const ctx = c.getContext("2d")!;
    const grad = ctx.createLinearGradient(0, 0, c.width, c.height);
    if (occasion === "new-year") { grad.addColorStop(0, "#a52a3f"); grad.addColorStop(1, "#7a2233"); }
    else { grad.addColorStop(0, "#c9a35c"); grad.addColorStop(1, "#9a742f"); }
    ctx.fillStyle = grad; ctx.fillRect(0, 0, c.width, c.height);
    ctx.fillStyle = "rgba(255,250,240,.92)";
    ctx.font = `700 ${Math.max(20, c.width / 12)}px 'Noto Serif TC', serif`;
    ctx.textAlign = "center";
    ctx.fillText(occasion === "new-year" ? "刮開福氣" : "刮開祝福", c.width / 2, c.height / 2);
  }, [occasion]);

  const erase = (e: React.PointerEvent) => {
    const c = canvasRef.current; if (!c || doneRef.current) return;
    const r = c.getBoundingClientRect();
    const ctx = c.getContext("2d")!;
    ctx.globalCompositeOperation = "destination-out";
    ctx.beginPath();
    ctx.arc(e.clientX - r.left, e.clientY - r.top, 34, 0, Math.PI * 2);
    ctx.fill();
    // 取樣計算刮開比例
    const data = ctx.getImageData(0, 0, c.width, c.height).data;
    let clear = 0; let total = 0;
    for (let i = 3; i < data.length; i += 64) { total++; if (data[i] < 40) clear++; }
    const p = Math.round((clear / total) * 100);
    setPct(p);
    if (p >= 42) {
      doneRef.current = true;
      ctx.clearRect(0, 0, c.width, c.height);
      setTimeout(() => onComplete(), 700);
    }
  };
  return (
    <div className="ip-stage ip-scratch" ref={wrapRef}>
      <div className="ip-scratch-under">
        {step.image && /* eslint-disable-next-line @next/next/no-img-element */ <img src={step.image} alt="" />}
        <p>{step.reveal || "祝福在這裡"}</p>
      </div>
      <canvas ref={canvasRef} className="ip-scratch-canvas"
        onPointerDown={erase}
        onPointerMove={(e) => { if (e.buttons) erase(e); }} />
      <p className="ip-status">已刮開 {pct}%（刮到 42% 揭曉）</p>
    </div>
  );
}

/* ---------- 找隱藏寶物 ---------- */
function FindHidden({ step, occasion, scene, onComplete }: StageProps & { scene: string }) {
  const [msg, setMsg] = useState("點一點畫面找找看");
  const [found, setFound] = useState(false);
  const [marks, setMarks] = useState<{ x: number; y: number }[]>([]);
  const [misses, setMisses] = useState(0);
  // 舞台比例跟場景圖一致，cover 不裁切，藏寶座標才跟設計器設定對得上
  const [aspect, setAspect] = useState(0.75);
  const tap = (e: React.PointerEvent<HTMLDivElement>) => {
    if (found) return;
    const r = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * 100;
    const y = ((e.clientY - r.top) / r.height) * 100;
    setMarks((m) => [...m.slice(-5), { x, y }]);
    // 用實際像素距離換算成舞台寬度百分比，橫直向同等對待
    const dxPx = ((step.targetX - x) / 100) * r.width;
    const dyPx = ((step.targetY - y) / 100) * r.height;
    const dist = (Math.hypot(dxPx, dyPx) / r.width) * 100;
    const fb = findFeedback(dist);
    if (fb === "found") {
      setFound(true); setMsg("找到了！");
      setTimeout(() => onComplete(), 800);
    } else {
      setMisses((n) => n + 1);
      const dir = findDirection(step.targetX - x, step.targetY - y);
      setMsg(fb === "hot" ? `很熱了，就在附近，${dir}！` : fb === "warm" ? `有點溫，${dir}` : `好冷，${dir}`);
    }
  };
  return (
    <div className="ip-stage ip-find" onPointerDown={tap} role="button" aria-label="在畫面中尋找隱藏寶物"
      style={{ aspectRatio: String(aspect), ["--ip-aspect" as string]: aspect }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="ip-scene" src={scene} alt="" draggable={false}
        onLoad={(e) => {
          const img = e.currentTarget;
          if (img.naturalWidth && img.naturalHeight) {
            setAspect(Math.max(0.5, Math.min(2, img.naturalWidth / img.naturalHeight)));
          }
        }} />
      {marks.map((m, i) => <span key={i} className="ip-mark" style={{ left: `${m.x}%`, top: `${m.y}%` }} />)}
      {!found && misses >= 6 && (
        <span className="ip-find-hint" style={{ left: `${step.targetX}%`, top: `${step.targetY}%` }} aria-hidden="true" />
      )}
      {found && (
        <span className="ip-found" style={{ left: `${step.targetX}%`, top: `${step.targetY}%` }}>
          {occasion === "new-year"
            ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={stickerSrc("fu")} alt="福字" />
            : <Star size={44} fill="#e8cf9e" color="#c9a35c" />}
        </span>
      )}
      <p className="ip-status">{msg}</p>
    </div>
  );
}

/* ---------- 三扇門 ---------- */
function ThreeDoors({ step, occasion, onComplete }: StageProps) {
  const [picked, setPicked] = useState<number | null>(null);
  return (
    <div className="ip-stage ip-doors">
      {[0, 1, 2].map((i) => (
        <button key={i} type="button" aria-label={`第 ${i + 1} 扇門`}
          className={`ip-door${picked === i ? " open" : ""}${occasion === "new-year" ? " ny" : ""}`}
          onClick={() => {
            if (picked !== null) return;
            setPicked(i);
            setTimeout(() => onComplete(step.doors[i] || step.reveal || "門後有祝福"), 900);
          }}>
          <span className="ip-door-knob" />
          <span className="ip-door-num">{["一", "二", "三"][i]}</span>
        </button>
      ))}
      <p className="ip-status">{picked === null ? "選一扇門打開" : "門開了…"}</p>
    </div>
  );
}

/* ---------- 裝飾聖誕樹 / 貼春聯掛燈籠（旗艦） ---------- */
interface Placed { id: string; type: string; x: number; y: number }

function Decorate({ step, occasion, scene, onComplete }: StageProps & { scene: string }) {
  const ny = occasion === "new-year";
  const tray = step.ornaments?.length ? step.ornaments
    : ny ? ["couplets", "lantern", "fu", "ingot", "oranges"]
      : ["star", "bell", "candy-cane", "gift", "snowflake"];
  const goal = Math.max(2, Math.min(12, step.count || 6));
  const [placed, setPlaced] = useState<Placed[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [drag, setDrag] = useState<{ type: string; x: number; y: number; moveId?: string } | null>(null);
  const [lit, setLit] = useState(false);
  const stageRef = useRef<HTMLDivElement>(null);

  const topStar = placed.some((p) => p.type === "star" && p.y < 24 && p.x > 36 && p.x < 64);
  const goalMet = placed.length >= goal && (!step.requireTopStar || ny || topStar);

  const stagePos = (e: React.PointerEvent) => {
    const r = stageRef.current!.getBoundingClientRect();
    return {
      x: Math.max(4, Math.min(96, ((e.clientX - r.left) / r.width) * 100)),
      y: Math.max(4, Math.min(96, ((e.clientY - r.top) / r.height) * 100)),
      inside: e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom,
    };
  };

  const drop = (e: React.PointerEvent) => {
    if (!drag) return;
    const pos = stagePos(e);
    if (pos.inside) {
      if (drag.moveId) {
        setPlaced((ps) => ps.map((p) => (p.id === drag.moveId ? { ...p, x: pos.x, y: pos.y } : p)));
      } else {
        // 吸附微調：靠近樹頂中央的星星自動吸到樹頂
        const snap = drag.type === "star" && pos.y < 30 && pos.x > 34 && pos.x < 66;
        setPlaced((ps) => [...ps, {
          id: Math.random().toString(36).slice(2, 8), type: drag.type,
          x: snap ? 50 : pos.x, y: snap ? 14 : pos.y,
        }]);
      }
    }
    setDrag(null);
  };

  const tapStage = (e: React.PointerEvent) => {
    if (drag || !selected) return;
    const pos = stagePos(e);
    const snap = selected === "star" && pos.y < 30 && pos.x > 34 && pos.x < 66;
    setPlaced((ps) => [...ps, {
      id: Math.random().toString(36).slice(2, 8), type: selected,
      x: snap ? 50 : pos.x, y: snap ? 14 : pos.y,
    }]);
    setSelected(null);
  };

  // 觸控拖放：裝飾盤在舞台外，implicit pointer capture 會把事件送回按鈕，
  // 舞台的 onPointerMove/Up 收不到 → 改 window 層級監聽
  useEffect(() => {
    if (!drag) return;
    const move = (e: PointerEvent) => setDrag((d) => d ? { ...d, ...stagePos(e as unknown as React.PointerEvent) } : d);
    const up = (e: PointerEvent) => drop(e as unknown as React.PointerEvent);
    window.addEventListener("pointermove", move, { passive: false });
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [drag?.type, drag?.moveId]);

  const lightUp = () => {
    setLit(true);
    setTimeout(() => onComplete(), 1600);
  };

  return (
    <div>
      <div className="ip-stage ip-decorate" ref={stageRef}
        onPointerMove={(e) => { if (drag) setDrag({ ...drag, ...stagePos(e) }); }}
        onPointerUp={drop} onPointerDown={tapStage}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="ip-scene" src={scene} alt="" draggable={false} />
        {lit && <div className="ip-tree-lights" aria-hidden="true">
          {Array.from({ length: 42 }).map((_, i) => (
            <span key={i} style={{
              left: `${18 + ((i * 37) % 64)}%`, top: `${12 + ((i * 53) % 72)}%`,
              animationDelay: `${(i % 7) * 0.18}s`,
            }} />
          ))}
        </div>}
        {placed.map((p) => (
          <span key={p.id} className={`ip-placed${selected === p.id ? " selected" : ""}`}
            style={{ left: `${p.x}%`, top: `${p.y}%` }}
            onPointerDown={(e) => {
              e.stopPropagation();
              setSelected(p.id);
              setDrag({ type: p.type, x: p.x, y: p.y, moveId: p.id });
            }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={stickerSrc(p.type)} alt="" draggable={false} />
          </span>
        ))}
        {drag && !drag.moveId && (
          <span className="ip-placed dragging" style={{ left: `${drag.x}%`, top: `${drag.y}%` }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={stickerSrc(drag.type)} alt="" draggable={false} />
          </span>
        )}
        <p className="ip-status">
          {lit ? (ny ? "燈籠亮起來了！" : "整棵樹亮起來了！")
            : `已掛 ${placed.length} / ${goal} 件${step.requireTopStar && !ny ? (topStar ? " · 樹頂星已就位" : " · 還要把星星放到樹頂") : ""}`}
        </p>
      </div>
      <div className="ip-tray" aria-label="裝飾盤">
        {tray.map((type) => (
          <button key={type} type="button" aria-label={`裝飾 ${type}`}
            className={`ip-tray-item${selected === type ? " selected" : ""}`}
            onPointerDown={(e) => { setSelected(type); setDrag({ type, x: 50, y: 50 }); e.preventDefault(); }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={stickerSrc(type)} alt="" draggable={false} />
          </button>
        ))}
        {selected && placed.some((p) => p.id === selected) && (
          <button type="button" className="btn ghost small" onClick={() => {
            setPlaced((ps) => ps.filter((p) => p.id !== selected)); setSelected(null);
          }}><Trash2 size={15} /> 拿下這件</button>
        )}
      </div>
      <p className="privacy-note">從裝飾盤拖到{ny ? "門上" : "樹上"}任意位置；已掛上的可以再拖動調整，點選後可拿下。</p>
      {goalMet && !lit && (
        <button type="button" className="btn gold big" onClick={lightUp}>
          <Lightbulb size={17} /> {ny ? "點亮燈籠" : "點亮整棵聖誕樹"}
        </button>
      )}
    </div>
  );
}

/* ---------- 問答解鎖 ---------- */
function Quiz({ step, onComplete }: { step: InteractionStep; onComplete: (t?: string) => void }) {
  const [input, setInput] = useState("");
  const [tries, setTries] = useState(0);
  const [shake, setShake] = useState(false);
  return (
    <div className="ip-stage ip-center">
      <p className="ip-question">{step.question || "回答問題解鎖"}</p>
      <input className={`ip-answer${shake ? " shake" : ""}`} value={input}
        onChange={(e) => setInput(e.target.value)} placeholder="輸入你的答案" />
      <button type="button" className="btn gold" onClick={() => {
        if (answerMatches(input, step.answer)) onComplete();
        else { setTries(tries + 1); setShake(true); setTimeout(() => setShake(false), 500); }
      }}>回答</button>
      {tries > 0 && <p className="ip-status">還不對喔{tries >= 2 ? "，想想你們的回憶" : ""}（已試 {tries} 次）</p>}
    </div>
  );
}

/* ---------- 搖雪球集氣 ---------- */
function Shake({ step, onComplete }: { step: InteractionStep; onComplete: (t?: string) => void }) {
  const goal = Math.max(5, Math.min(30, step.count || 15));
  const [energy, setEnergy] = useState(0);
  const doneRef = useRef(false);
  const bump = useCallback((n = 1) => {
    setEnergy((e) => {
      const next = Math.min(goal, e + n);
      if (next >= goal && !doneRef.current) {
        doneRef.current = true;
        setTimeout(() => onComplete(), 600);
      }
      return next;
    });
  }, [goal, onComplete]);

  useEffect(() => {
    let last = 0;
    const onMotion = (e: DeviceMotionEvent) => {
      const a = e.accelerationIncludingGravity;
      if (!a) return;
      const mag = Math.hypot(a.x || 0, a.y || 0, a.z || 0);
      if (mag > 22 && Date.now() - last > 220) { last = Date.now(); bump(2); }
    };
    window.addEventListener("devicemotion", onMotion);
    return () => window.removeEventListener("devicemotion", onMotion);
  }, [bump]);

  const enableMotion = async () => {
    const DME = DeviceMotionEvent as unknown as { requestPermission?: () => Promise<string> };
    if (DME.requestPermission) await DME.requestPermission().catch(() => {});
  };

  return (
    <div className="ip-stage ip-center">
      <button type="button" className="ip-globe" aria-label="搖雪球"
        style={{ transform: `rotate(${(energy % 2 ? -1 : 1) * Math.min(9, energy)}deg)` }}
        onClick={() => bump(1)}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={stickerSrc("snow-globe")} alt="雪球" />
      </button>
      <div className="ip-energy"><span style={{ width: `${(energy / goal) * 100}%` }} /></div>
      <p className="ip-status">能量 {energy} / {goal}：搖手機，或快速連點雪球</p>
      <button type="button" className="btn ghost small" onClick={enableMotion}>啟用搖一搖感應</button>
    </div>
  );
}

/* ---------- 吹蠟燭 ---------- */
function BlowCandle({ step, onComplete }: { step: InteractionStep; onComplete: (t?: string) => void }) {
  const [flame, setFlame] = useState(1); // 1 燃燒中 → 0 熄滅
  const [micOn, setMicOn] = useState(false);
  const holdRef = useRef<number | null>(null);
  const doneRef = useRef(false);
  const extinguish = useCallback(() => {
    if (doneRef.current) return;
    doneRef.current = true;
    setFlame(0);
    setTimeout(() => onComplete(), 800);
  }, [onComplete]);

  const startMic = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      setMicOn(true);
      const ac = new AudioContext();
      const src = ac.createMediaStreamSource(stream);
      const analyser = ac.createAnalyser();
      analyser.fftSize = 512;
      src.connect(analyser);
      const buf = new Uint8Array(analyser.frequencyBinCount);
      let loud = 0;
      const tick = () => {
        if (doneRef.current) { stream.getTracks().forEach((t) => t.stop()); ac.close(); return; }
        analyser.getByteFrequencyData(buf);
        const avg = buf.reduce((a, b) => a + b, 0) / buf.length;
        setFlame(Math.max(0.25, 1 - avg / 90));
        loud = avg > 42 ? loud + 1 : 0;
        if (loud >= 6) { extinguish(); stream.getTracks().forEach((t) => t.stop()); ac.close(); return; }
        requestAnimationFrame(tick);
      };
      tick();
    } catch { setMicOn(false); }
  };

  const holdStart = () => {
    const t0 = Date.now();
    const stepFn = () => {
      const p = (Date.now() - t0) / 1400;
      setFlame(Math.max(0, 1 - p));
      if (p >= 1) { extinguish(); return; }
      holdRef.current = requestAnimationFrame(stepFn);
    };
    holdRef.current = requestAnimationFrame(stepFn);
  };
  const holdEnd = () => {
    if (holdRef.current) cancelAnimationFrame(holdRef.current);
    if (!doneRef.current) setFlame(1);
  };

  return (
    <div className="ip-stage ip-center ip-candle-stage">
      <div className="ip-candle">
        <span className="ip-flame" style={{ transform: `scale(${flame})`, opacity: flame }} />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={stickerSrc("candle")} alt="蠟燭" />
      </div>
      <p className="ip-status">{flame === 0 ? "吹熄了，許個願吧" : micOn ? "對著麥克風吹氣…" : "吹熄蠟燭許願"}</p>
      <div className="preset-row" style={{ justifyContent: "center" }}>
        <button type="button" className="btn ghost small" onClick={startMic} disabled={micOn}>
          <Mic size={15} /> {micOn ? "麥克風已開啟" : "用麥克風吹"}
        </button>
        <button type="button" className="btn gold small"
          onPointerDown={holdStart} onPointerUp={holdEnd} onPointerLeave={holdEnd}>
          按住不放，假裝吹氣
        </button>
      </div>
      <small className="privacy-note">麥克風只在本機偵測音量，不錄音、不上傳。</small>
    </div>
  );
}

/* ---------- 拼圖還原 ---------- */
function Puzzle({ step, scene, onComplete }: { step: InteractionStep; scene: string; onComplete: (t?: string) => void }) {
  const n = step.count >= 3 ? 3 : 2;
  const [tiles, setTiles] = useState<number[]>(() => {
    const arr = Array.from({ length: n * n }, (_, i) => i);
    do { arr.sort(() => Math.random() - 0.5); } while (arr.every((v, i) => v === i));
    return arr;
  });
  const [sel, setSel] = useState<number | null>(null);
  const [moves, setMoves] = useState(0);
  const tap = (idx: number) => {
    if (sel === null) { setSel(idx); return; }
    if (sel === idx) { setSel(null); return; }
    const next = [...tiles];
    [next[sel], next[idx]] = [next[idx], next[sel]];
    setTiles(next); setSel(null); setMoves(moves + 1);
    if (next.every((v, i) => v === i)) setTimeout(() => onComplete(), 700);
  };
  return (
    <div className="ip-stage ip-center">
      <div className="ip-puzzle" style={{ gridTemplateColumns: `repeat(${n},1fr)` }}>
        {tiles.map((tile, idx) => (
          <button key={idx} type="button" aria-label={`拼圖碎片 ${idx + 1}`}
            className={sel === idx ? "selected" : ""}
            style={{
              backgroundImage: `url(${scene})`,
              backgroundSize: `${n * 100}% ${n * 100}%`,
              backgroundPosition: `${(tile % n) * (100 / (n - 1))}% ${Math.floor(tile / n) * (100 / (n - 1))}%`,
            }}
            onClick={() => tap(idx)} />
        ))}
      </div>
      <p className="ip-status">點兩塊交換 · 已移動 {moves} 次</p>
    </div>
  );
}

/* ---------- 堆雪人（旗艦） ---------- */
const SNOWMAN_ACCESSORIES: Record<string, string> = {
  eyes: "眼睛", nose: "紅蘿蔔鼻子", scarf: "圍巾", hat: "帽子", arms: "樹枝手臂",
};

function Snowman({ step, onComplete }: { step: InteractionStep; onComplete: (t?: string) => void }) {
  const accessories = (step.ornaments?.length ? step.ornaments : ["eyes", "nose", "scarf", "hat", "arms"])
    .filter((a) => a in SNOWMAN_ACCESSORIES);
  const rollNeed = Math.max(4, Math.min(20, step.count || 8));
  const [phase, setPhase] = useState(0); // 0 滾雪球 1 疊身體 2 疊頭 3 裝配件 4 完成
  const [rolled, setRolled] = useState(0);
  const [worn, setWorn] = useState<string[]>([]);
  const doneRef = useRef(false);

  const phaseText = [
    `連點雪球把它滾大（${rolled} / ${rollNeed}）`,
    "點一下，把身體疊上去",
    "再點一下，放上雪人的頭",
    `裝上配件（${worn.length} / ${accessories.length}）`,
    "雪人活起來了！",
  ][phase];

  const finish = () => {
    if (doneRef.current) return;
    doneRef.current = true;
    setPhase(4);
    setTimeout(() => onComplete(), 1800);
  };

  return (
    <div className="ip-stage ip-snowman-stage">
      <div className={`ip-snowman${phase === 4 ? " alive" : ""}`}>
        {phase >= 3 && (
          <div className="ip-snow-head">
            {worn.includes("hat") && /* eslint-disable-next-line @next/next/no-img-element */ <img className="acc-hat" src={stickerSrc("knit-hat")} alt="" />}
            {worn.includes("eyes") && <><span className="acc-eye left" /><span className="acc-eye right" /></>}
            {worn.includes("nose") && <span className="acc-nose" />}
            {worn.includes("scarf") && /* eslint-disable-next-line @next/next/no-img-element */ <img className="acc-scarf" src={stickerSrc("scarf")} alt="" />}
          </div>
        )}
        {phase >= 2 && <div className="ip-snow-body">
          {worn.includes("arms") && <><span className="acc-arm left" /><span className="acc-arm right" /></>}
        </div>}
        <button type="button" aria-label="雪球" className="ip-snow-base"
          style={{ transform: `scale(${0.45 + (Math.min(rolled, rollNeed) / rollNeed) * 0.55})` }}
          onClick={() => {
            if (phase === 0) {
              const n = rolled + 1; setRolled(n);
              if (n >= rollNeed) setPhase(1);
            } else if (phase === 1) setPhase(2);
            else if (phase === 2) setPhase(3);
          }} />
      </div>
      <p className="ip-status">{phaseText}</p>
      {phase === 3 && (
        <div className="ip-tray" aria-label="雪人配件">
          {accessories.map((a) => (
            <button key={a} type="button" disabled={worn.includes(a)}
              className={`chip${worn.includes(a) ? " active" : ""}`}
              onClick={() => {
                const next = [...worn, a]; setWorn(next);
                if (next.length >= accessories.length) finish();
              }}>
              {worn.includes(a) ? <Check size={14} /> : null} {SNOWMAN_ACCESSORIES[a]}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/* ---------- 小遊戲共用：勝負結算 ---------- */
function GameEnd({ won, score, goal, retryAllowed, onRetry, onComplete, reveal }: {
  won: boolean; score: number; goal: number; retryAllowed: boolean;
  onRetry: () => void; onComplete: (t?: string) => void; reveal: string;
}) {
  return (
    <div className="ip-game-end" role="status">
      <p>{won ? `過關！得分 ${score} / ${goal}` : `差一點，得分 ${score} / ${goal}`}</p>
      {won
        ? <button type="button" className="btn gold" onClick={() => onComplete(reveal || undefined)}>領取祝福</button>
        : <>
            {retryAllowed && <button type="button" className="btn gold" onClick={onRetry}><RotateCcw size={15} /> 再玩一次</button>}
            <button type="button" className="btn ghost" onClick={() => onComplete(reveal || undefined)}>
              {retryAllowed ? "不玩了，直接看祝福" : "直接看祝福"}
            </button>
          </>}
    </div>
  );
}

/* ---------- 小遊戲：接禮物 ---------- */
interface Falling { id: number; x: number; y: number; kind: "gift" | "snow"; speed: number }

function CatchGifts({ step, occasion, onComplete }: StageProps) {
  const goal = Math.max(3, Math.min(20, step.count || 8));
  const timeLimit = step.timeLimit || 30;
  const [attempt, setAttempt] = useState(0);
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(3);
  const [time, setTime] = useState(timeLimit);
  const [items, setItems] = useState<Falling[]>([]);
  const [basketX, setBasketX] = useState(50);
  const [ended, setEnded] = useState<null | boolean>(null);
  const stateRef = useRef({ score: 0, lives: 3, basketX: 50, ended: false });
  const stageRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    stateRef.current = { score: 0, lives: 3, basketX: 50, ended: false };
    setScore(0); setLives(3); setTime(timeLimit); setItems([]); setBasketX(50); setEnded(null);
    let id = 0;
    const spawn = setInterval(() => {
      if (stateRef.current.ended) return;
      setItems((prev) => [...prev.slice(-14), {
        id: id++, x: 6 + Math.random() * 88, y: -6,
        kind: Math.random() < 0.28 ? "snow" : "gift",
        speed: 1.1 + Math.random() * 0.9,
      }]);
    }, 720);
    const tick = setInterval(() => {
      if (stateRef.current.ended) return;
      setItems((prev) => {
        const next: Falling[] = [];
        for (const it of prev) {
          const y = it.y + it.speed;
          if (y >= 86) {
            const caught = Math.abs(it.x - stateRef.current.basketX) < 13;
            if (caught && it.kind === "gift") {
              stateRef.current.score += 1; setScore(stateRef.current.score);
              if (stateRef.current.score >= goal) { stateRef.current.ended = true; setEnded(true); }
            } else if (caught && it.kind === "snow") {
              stateRef.current.lives -= 1; setLives(stateRef.current.lives);
              if (stateRef.current.lives <= 0) { stateRef.current.ended = true; setEnded(false); }
            }
            continue;
          }
          next.push({ ...it, y });
        }
        return next;
      });
    }, 50);
    const clock = setInterval(() => {
      if (stateRef.current.ended) return;
      setTime((t) => {
        if (t <= 1) { stateRef.current.ended = true; setEnded(stateRef.current.score >= goal); return 0; }
        return t - 1;
      });
    }, 1000);
    return () => { clearInterval(spawn); clearInterval(tick); clearInterval(clock); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attempt]);

  const move = (e: React.PointerEvent) => {
    const r = stageRef.current!.getBoundingClientRect();
    const x = Math.max(8, Math.min(92, ((e.clientX - r.left) / r.width) * 100));
    stateRef.current.basketX = x; setBasketX(x);
  };

  return (
    <div>
      <div className="ip-stage ip-catch" ref={stageRef} onPointerMove={move} onPointerDown={move}>
        {items.map((it) => (
          <span key={it.id} className="ip-falling" style={{ left: `${it.x}%`, top: `${it.y}%` }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={stickerSrc(it.kind === "gift" ? (occasion === "new-year" ? "red-envelope" : "gift") : "snowflake")} alt="" draggable={false} />
          </span>
        ))}
        <span className="ip-basket" style={{ left: `${basketX}%` }}>
          <Gift size={30} />
        </span>
        <p className="ip-status ip-game-hud">得分 {score} / {goal} · 生命 {lives} · 剩 {time} 秒</p>
      </div>
      {ended !== null && (
        <GameEnd won={ended} score={score} goal={goal} retryAllowed={step.retryAllowed}
          onRetry={() => setAttempt(attempt + 1)} onComplete={onComplete} reveal={step.reveal} />
      )}
    </div>
  );
}

/* ---------- 小遊戲：點星星 ---------- */
function TapStars({ step, occasion, onComplete }: StageProps) {
  const goal = Math.max(3, Math.min(30, step.count || 10));
  const timeLimit = step.timeLimit || 20;
  const [attempt, setAttempt] = useState(0);
  const [score, setScore] = useState(0);
  const [time, setTime] = useState(timeLimit);
  const [star, setStar] = useState<{ x: number; y: number; id: number } | null>(null);
  const [ended, setEnded] = useState<null | boolean>(null);
  const ref = useRef({ score: 0, ended: false });

  useEffect(() => {
    ref.current = { score: 0, ended: false };
    setScore(0); setTime(timeLimit); setEnded(null);
    let id = 0;
    const place = () => setStar({ x: 10 + Math.random() * 80, y: 12 + Math.random() * 66, id: id++ });
    place();
    const moveTimer = setInterval(() => { if (!ref.current.ended) place(); }, 950);
    const clock = setInterval(() => {
      if (ref.current.ended) return;
      setTime((t) => {
        if (t <= 1) { ref.current.ended = true; setEnded(ref.current.score >= goal); return 0; }
        return t - 1;
      });
    }, 1000);
    return () => { clearInterval(moveTimer); clearInterval(clock); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attempt]);

  return (
    <div>
      <div className="ip-stage ip-tapstars">
        {star && ended === null && (
          <button key={star.id} type="button" className="ip-star-target" aria-label="點星星"
            style={{ left: `${star.x}%`, top: `${star.y}%` }}
            onClick={() => {
              ref.current.score += 1; setScore(ref.current.score);
              if (ref.current.score >= goal) { ref.current.ended = true; setEnded(true); }
              else setStar({ x: 10 + Math.random() * 80, y: 12 + Math.random() * 66, id: star.id + 1000 });
            }}>
            {occasion === "new-year"
              ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={stickerSrc("fu")} alt="" />
              : <Star size={46} fill="#e8cf9e" color="#c9a35c" />}
          </button>
        )}
        <p className="ip-status ip-game-hud">得分 {score} / {goal} · 剩 {time} 秒</p>
      </div>
      {ended !== null && (
        <GameEnd won={ended} score={score} goal={goal} retryAllowed={step.retryAllowed}
          onRetry={() => setAttempt(attempt + 1)} onComplete={onComplete} reveal={step.reveal} />
      )}
    </div>
  );
}

/* ---------- 小遊戲：記憶翻牌 ---------- */
function MemoryMatch({ step, occasion, onComplete }: StageProps) {
  const pairs = Math.max(3, Math.min(6, step.count || 4));
  const icons = occasion === "new-year"
    ? ["fu", "lantern", "red-envelope", "ingot", "oranges", "lion-head"]
    : ["tree", "gift", "snowman", "bell", "star", "reindeer"];
  const [attempt, setAttempt] = useState(0);
  const [deck, setDeck] = useState<string[]>([]);
  const [open, setOpen] = useState<number[]>([]);
  const [matched, setMatched] = useState<string[]>([]);
  const [moves, setMoves] = useState(0);
  const [seconds, setSeconds] = useState(0);
  const lockRef = useRef(false);

  useEffect(() => {
    const chosen = icons.slice(0, pairs);
    setDeck([...chosen, ...chosen].sort(() => Math.random() - 0.5));
    setOpen([]); setMatched([]); setMoves(0); setSeconds(0);
    const clock = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(clock);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attempt]);

  const flip = (idx: number) => {
    if (lockRef.current || open.includes(idx) || matched.includes(deck[idx])) return;
    const next = [...open, idx];
    setOpen(next);
    if (next.length === 2) {
      setMoves(moves + 1);
      if (deck[next[0]] === deck[next[1]]) {
        const m = [...matched, deck[idx]];
        setMatched(m); setOpen([]);
        if (m.length >= pairs) setTimeout(() => onComplete(), 800);
      } else {
        lockRef.current = true;
        setTimeout(() => { setOpen([]); lockRef.current = false; }, 750);
      }
    }
  };

  return (
    <div className="ip-stage ip-center">
      <div className="ip-memory" style={{ gridTemplateColumns: `repeat(${pairs <= 4 ? 4 : 4},1fr)` }}>
        {deck.map((icon, idx) => {
          const faceUp = open.includes(idx) || matched.includes(icon);
          return (
            <button key={`${attempt}-${idx}`} type="button" aria-label={`翻牌 ${idx + 1}`}
              className={`ip-memory-card${faceUp ? " up" : ""}${matched.includes(icon) ? " matched" : ""}`}
              onClick={() => flip(idx)}>
              {faceUp
                ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={stickerSrc(icon)} alt="" />
                : <Sparkles size={22} />}
            </button>
          );
        })}
      </div>
      <p className="ip-status">已配對 {matched.length} / {pairs} · 翻牌 {moves} 次 · {seconds} 秒</p>
      <button type="button" className="btn ghost small" onClick={() => setAttempt(attempt + 1)}>
        <RotateCcw size={14} /> 重新洗牌
      </button>
    </div>
  );
}
