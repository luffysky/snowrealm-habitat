"use client";
import { useEffect, useState } from "react";
import { fontStack, type CardDesign } from "@/lib/design";
import { ensureFontLoaded } from "@/lib/fonts";
import { senderLine } from "@/lib/sender-line.mjs";

/** 特效文字：樣式＋動畫套用在使用者自訂的收件人/祝福/寄件人文字上。
 *  打字機逐字打出＋游標閃爍，速度可調；replayAt 變化時重播。 */
export default function CardText({ design, recipient, message, sender }: {
  design: CardDesign; recipient: string; message: string; sender: string;
}) {
  const ts = design.text;
  useEffect(() => { ensureFontLoaded(ts.font, `${recipient}${message}${sender}`); }, [ts.font, recipient, message, sender]);
  const anim = ts.anim ?? "none";
  const speed = ts.animSpeed ?? 50; // 10-100
  const lines = [`給 ${recipient}`, message, senderLine(sender)];
  const total = lines.join("").length;
  const [typed, setTyped] = useState(anim === "typewriter" ? 0 : total);

  useEffect(() => {
    if (anim !== "typewriter") { setTyped(total); return; }
    setTyped(0);
    const cps = 4 + (speed / 100) * 26; // 每秒字數
    const start = performance.now();
    const id = setInterval(() => {
      const n = Math.floor(((performance.now() - start) / 1000) * cps);
      setTyped(Math.min(total, n));
      if (n >= total) clearInterval(id);
    }, 40);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [anim, speed, total, ts.replayAt, recipient, message, sender]);

  let offset = 0;
  const renderLine = (line: string, cls: string) => {
    const startIdx = offset;
    offset += line.length;
    if (anim === "typewriter") {
      const visible = Math.max(0, Math.min(line.length, typed - startIdx));
      const showCursor = typed >= startIdx && typed < total && visible <= line.length &&
        (visible < line.length || startIdx + line.length === typed);
      return (
        <span className={cls}>
          {line.slice(0, visible)}
          {showCursor && typed < total && <span className="tx-cursor" aria-hidden="true" />}
          {visible === 0 ? "\u00a0" : null}
        </span>
      );
    }
    if (anim === "fade-chars" || anim === "wave" || anim === "twinkle") {
      const dur = anim === "wave" ? 1.6 : anim === "twinkle" ? 1.8 : 0.6;
      const step = (110 - speed) / 1000; // 速度越快間隔越短
      return (
        <span className={cls} key={ts.replayAt ?? 0}>
          {[...line].map((ch, i) => (
            <span key={i} className={`tx-char tx-${anim}`}
              style={{ animationDuration: `${dur}s`, animationDelay: `${(startIdx + i) * step}s` }}>
              {ch === " " ? "\u00a0" : ch}
            </span>
          ))}
        </span>
      );
    }
    return <span className={cls}>{line}</span>;
  };

  return (
    <div className={`design-text tx-style-${ts.style ?? "classic"}${message.length>40?" design-text-long":""}`} style={{
      left: `${ts.x}%`, top: `${ts.y}%`,
      transform: "translate(-50%,-50%)",
      textAlign: ts.align,
      fontFamily: ts.style === "ink" ? fontStack("hand") : fontStack(ts.font),
      color: ts.color,
      fontSize: `calc(min(4.6cqw, 36px) * ${ts.size} / 100 * ${Math.max(0.68, Math.min(1, 40 / Math.max(18, message.length + (ts.rich ? (ts.rich.length - 1) * 10 + ts.rich.reduce((n, p) => n + Math.max(0, (p.sizeScale ?? 1) - 1) * 16, 0) : 0))))} )`,
      textShadow: ts.shadow && (ts.style ?? "classic") === "classic" ? "0 2px 14px rgba(0,0,0,.6)" : undefined,
      WebkitTextStroke: ts.stroke && (ts.style ?? "classic") === "classic" ? "1px rgba(23,48,40,.85)" : undefined,
    }}>
      {renderLine(lines[0], "design-text-name")}
      {ts.rich?.length && anim === "none" ? ts.rich.map((para, i) => (
        <p key={i} style={{ textAlign: para.align ?? ts.align, fontSize: `${para.sizeScale ?? 1}em` }}>
          {para.runs.map((r, j) => (
            <span key={j} style={{ fontWeight: r.bold ? 700 : undefined, fontStyle: r.italic ? "italic" : undefined }}>{r.text}</span>
          ))}
        </p>
      )) : <p>{renderLine(lines[1], "")}</p>}
      <small>{renderLine(lines[2], "")}</small>
    </div>
  );
}
