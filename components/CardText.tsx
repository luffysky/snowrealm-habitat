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
  useEffect(() => { ensureFontLoaded(ts.font, `${recipient}${message}${sender}`);
    ts.rich?.forEach((para) => para.runs.forEach((r) => { if (r.font) ensureFontLoaded(r.font, r.text); }));
  }, [ts.font, ts.rich, recipient, message, sender]);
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
      fontSize: `calc(min(4.6cqw, 36px) * ${ts.size} / 100)`,
      textShadow: ts.shadow && (ts.style ?? "classic") === "classic" ? "0 2px 14px rgba(0,0,0,.6)" : undefined,
      WebkitTextStroke: ts.stroke && (ts.style ?? "classic") === "classic" ? "1px rgba(23,48,40,.85)" : undefined,
    }}>
      {renderLine(lines[0], "design-text-name")}
      <div className={`design-text-scroll${message.length > 50 ? " is-scrollable" : ""}`} tabIndex={0} aria-label="祝福內容，可上下捲動閱讀">
      {ts.rich?.length && anim === "none" ? ts.rich.map((para, i) => {
        const scale = (para.sizeScale ?? 1) * (para.type === "heading" ? [1.6, 1.35, 1.15][(para.level ?? 2) - 1] : 1);
        const marker = para.type === "bullet" ? "• " : para.type === "ordered" ? `${para.index ?? i + 1}. ` : "";
        return (
        <p key={i} className={para.type === "quote" ? "design-text-quote" : undefined}
          style={{ textAlign: para.align ?? ts.align, fontSize: `${scale}em`,
            fontWeight: para.type === "heading" ? 700 : undefined }}>
          {marker}
          {para.runs.map((r, j) => {
            const style = { fontWeight: r.bold ? 700 : undefined, fontStyle: r.italic ? "italic" : undefined,
              textDecoration: [r.underline || r.href ? "underline" : "", r.strike ? "line-through" : ""].filter(Boolean).join(" ") || undefined,
              color: r.color, backgroundColor: r.highlight, borderRadius: r.highlight ? 4 : undefined,
              fontFamily: r.font ? fontStack(r.font) : undefined,
              fontSize: r.sizeScale && r.sizeScale !== 1 ? `${r.sizeScale}em` : undefined } as const;
            return r.href
              ? <a key={j} href={r.href} target="_blank" rel="noopener noreferrer" style={style}>{r.text}</a>
              : <span key={j} style={style}>{r.text}</span>;
          })}
        </p> );
      }) : <p>{renderLine(lines[1], "")}</p>}
      </div>
      {message.length > 50 && <span className="design-text-scroll-hint" aria-hidden="true">上下划看完整祝福</span>}
      <small>{renderLine(lines[2], "")}</small>
    </div>
  );
}
