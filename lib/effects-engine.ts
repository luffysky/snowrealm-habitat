import type { EffectSetting, EffectId } from "./design";

// 共用 Canvas 粒子引擎：即時預覽、收件人畫面、PNG/GIF/影片匯出用同一套參數與繪製。
// 位置由時間 t（秒）決定性計算，匯出每一幀與預覽一致。
interface Particle {
  effect: EffectId; x: number; y: number; r: number; speed: number;
  phase: number; color: string; rot: number;
}
const COLORS: Record<string, string[]> = {
  confetti: ["#c0392b", "#c9a35c", "#2e6b57", "#e8b4b8", "#7fb3d5", "#fdf8ec"],
  sakura: ["#f7c8d3", "#f3aebe", "#fde2e8"],
  hearts: ["#e06c7a", "#c94f63", "#f2a0ab"],
  fireworks: ["#ffd166", "#ef476f", "#8ecae6", "#b8f1cc", "#f4a261"],
};
const seeded = (seed: number) => {
  let s = seed;
  return () => { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296; };
};

export function createParticles(effects: EffectSetting[], maxTotal = 420): Particle[] {
  const out: Particle[] = [];
  effects.forEach((ef, ei) => {
    const rand = seeded(1234 + ei * 999 + ef.id.length * 77);
    const base = ef.id === "aurora" ? 0 : ef.id === "fireworks" ? 90 : 110;
    const count = Math.round((base * ef.density) / 50);
    for (let i = 0; i < count; i++) {
      const colors = COLORS[ef.id] ?? ["#ffffff"];
      out.push({
        effect: ef.id, x: rand(), y: rand(),
        r: (0.6 + rand() * 1.8) * (ef.size / 50),
        speed: (0.5 + rand()) * (ef.speed / 50),
        phase: rand() * Math.PI * 2,
        color: colors[Math.floor(rand() * colors.length)],
        rot: rand() * Math.PI * 2,
      });
    }
  });
  return out.slice(0, maxTotal);
}

export function drawEffects(
  ctx: CanvasRenderingContext2D, effects: EffectSetting[],
  particles: Particle[], t: number, w: number, h: number,
) {
  for (const ef of effects) {
    if (ef.id === "aurora") drawAurora(ctx, t, w, h, ef);
  }
  for (const p of particles) {
    const ef = effects.find((e) => e.id === p.effect);
    if (!ef) continue;
    drawParticle(ctx, p, t, w, h);
  }
}

function drawAurora(ctx: CanvasRenderingContext2D, t: number, w: number, h: number, ef: EffectSetting) {
  ctx.save();
  ctx.globalCompositeOperation = "screen";
  for (let band = 0; band < 3; band++) {
    const grad = ctx.createLinearGradient(0, 0, 0, h * 0.55);
    const hue = 140 + band * 45;
    grad.addColorStop(0, `hsla(${hue},80%,65%,${0.16 + ef.density / 500})`);
    grad.addColorStop(1, "transparent");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(0, h * 0.08);
    for (let x = 0; x <= w; x += w / 24) {
      const y = h * (0.1 + band * 0.07) + Math.sin(x / w * 5 + t * (0.4 + ef.speed / 120) + band * 2) * h * 0.05;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(w, h * 0.55); ctx.lineTo(0, h * 0.55); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

function wrap(v: number) { return ((v % 1) + 1) % 1; }

function drawParticle(ctx: CanvasRenderingContext2D, p: Particle, t: number, w: number, h: number) {
  const unit = Math.min(w, h) / 100;
  ctx.save();
  switch (p.effect) {
    case "snow": case "blizzard": {
      const fall = p.effect === "blizzard" ? 0.09 : 0.035;
      const x = wrap(p.x + t * fall * p.speed * (p.effect === "blizzard" ? 2.4 : 0.35) + Math.sin(t + p.phase) * 0.012) * w;
      const y = wrap(p.y + t * fall * p.speed) * h;
      ctx.fillStyle = "rgba(255,252,245,0.92)";
      ctx.beginPath(); ctx.arc(x, y, p.r * unit * 0.55, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case "stars": case "gold-dust": case "fireflies": {
      const x = (p.x + Math.sin(t * 0.4 * p.speed + p.phase) * 0.02) * w;
      const y = (p.y + Math.cos(t * 0.3 * p.speed + p.phase) * 0.02) * h;
      const tw = 0.35 + 0.65 * Math.abs(Math.sin(t * (1.4 + p.speed) + p.phase));
      ctx.globalAlpha = tw;
      ctx.fillStyle = p.effect === "gold-dust" ? "#e8cf9e" : p.effect === "fireflies" ? "#d8f79a" : "#fff8e1";
      ctx.shadowColor = ctx.fillStyle; ctx.shadowBlur = 12 * tw;
      ctx.beginPath(); ctx.arc(x, y, p.r * unit * 0.5, 0, Math.PI * 2); ctx.fill();
      if (p.effect === "stars") {
        ctx.strokeStyle = "rgba(255,248,225,0.85)"; ctx.lineWidth = 1.2;
        const s = p.r * unit * 1.7;
        ctx.beginPath();
        ctx.moveTo(x - s, y); ctx.lineTo(x + s, y); ctx.moveTo(x, y - s); ctx.lineTo(x, y + s);
        ctx.stroke();
      }
      break;
    }
    case "confetti": case "sakura": {
      const x = wrap(p.x + Math.sin(t * 0.8 + p.phase) * 0.03) * w;
      const y = wrap(p.y + t * 0.045 * p.speed) * h;
      ctx.translate(x, y); ctx.rotate(p.rot + t * p.speed * 1.6);
      ctx.fillStyle = p.color; ctx.globalAlpha = 0.92;
      if (p.effect === "sakura") {
        ctx.beginPath(); ctx.ellipse(0, 0, p.r * unit * 0.9, p.r * unit * 0.5, 0, 0, Math.PI * 2); ctx.fill();
      } else ctx.fillRect(-p.r * unit * 0.7, -p.r * unit * 0.35, p.r * unit * 1.4, p.r * unit * 0.7);
      break;
    }
    case "hearts": case "bubbles": {
      const x = (p.x + Math.sin(t * 0.7 + p.phase) * 0.025) * w;
      const y = wrap(p.y - t * 0.04 * p.speed) * h;
      const s = p.r * unit;
      if (p.effect === "hearts") {
        ctx.translate(x, y); ctx.fillStyle = p.color; ctx.globalAlpha = 0.88;
        ctx.beginPath();
        ctx.moveTo(0, s * 0.9);
        ctx.bezierCurveTo(-s * 1.3, -s * 0.1, -s * 0.6, -s * 1.1, 0, -s * 0.35);
        ctx.bezierCurveTo(s * 0.6, -s * 1.1, s * 1.3, -s * 0.1, 0, s * 0.9);
        ctx.fill();
      } else {
        ctx.strokeStyle = "rgba(220,240,255,0.8)"; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.arc(x, y, s * 0.8, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = "rgba(255,255,255,0.5)";
        ctx.beginPath(); ctx.arc(x - s * 0.3, y - s * 0.3, s * 0.18, 0, Math.PI * 2); ctx.fill();
      }
      break;
    }
    case "bokeh": {
      const x = (p.x + Math.sin(t * 0.15 * p.speed + p.phase) * 0.03) * w;
      const y = (p.y + Math.cos(t * 0.12 * p.speed + p.phase) * 0.03) * h;
      const grad = ctx.createRadialGradient(x, y, 0, x, y, p.r * unit * 4);
      grad.addColorStop(0, "rgba(255,220,160,0.34)");
      grad.addColorStop(1, "rgba(255,220,160,0)");
      ctx.fillStyle = grad;
      ctx.beginPath(); ctx.arc(x, y, p.r * unit * 4, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case "fireworks": {
      // 每顆粒子屬一發煙火：以 phase 決定爆點與週期
      const cycle = 2.6;
      const local = wrap(t / cycle + p.phase / (Math.PI * 2));
      const cx = (0.15 + (p.phase % 1) * 0.7) * w;
      const cy = (0.12 + ((p.phase * 7) % 1) * 0.3) * h;
      const dist = local * Math.min(w, h) * 0.16 * p.speed;
      const x = cx + Math.cos(p.rot) * dist;
      const y = cy + Math.sin(p.rot) * dist + local * local * h * 0.05;
      ctx.globalAlpha = Math.max(0, 1 - local);
      ctx.fillStyle = p.color; ctx.shadowColor = p.color; ctx.shadowBlur = 8;
      ctx.beginPath(); ctx.arc(x, y, p.r * unit * 0.42, 0, Math.PI * 2); ctx.fill();
      break;
    }
    default: break;
  }
  ctx.restore();
}
