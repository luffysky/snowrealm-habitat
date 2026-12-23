import { fontCatalog } from "./fonts";

export interface RichRun {
  text: string; bold?: boolean; italic?: boolean; underline?: boolean; strike?: boolean;
  color?: string; highlight?: string; font?: string; sizeScale?: number; href?: string;
}
export interface RichPara {
  type?: "paragraph" | "heading" | "bullet" | "ordered" | "quote";
  level?: number; index?: number;
  align?: "left" | "center" | "right" | "justify"; sizeScale?: number; runs: RichRun[];
}
export type RichDoc = RichPara[];

const safeColor = (v: unknown) => typeof v === "string" && /^#[0-9a-f]{3,8}$/i.test(v) ? v : undefined;
export const safeHref = (v: unknown) => {
  if (typeof v !== "string") return undefined;
  try { const u = new URL(v); return ["http:", "https:", "mailto:"].includes(u.protocol) ? u.href : undefined; }
  catch { return undefined; }
};
const fontId = (family?: string) => family
  ? fontCatalog.find((f) => family.includes(f.family) || family.includes(f.id))?.id : undefined;

/** Tiptap JSON -> RichDoc（完整模組：標題/清單/引用/粗斜底線刪除/顏色/高亮/字體/字級/連結） */
export function tiptapToRich(doc: unknown): RichDoc {
  const out: RichDoc = [];
  const runsOf = (node: any): RichRun[] => {
    const runs: RichRun[] = [];
    for (const c of node.content ?? []) {
      if (c.type === "hardBreak") { runs.push({ text: "\n" }); continue; }
      if (c.type !== "text") continue;
      const marks = c.marks ?? [];
      const get = (t: string) => marks.find((m: any) => m.type === t);
      const ts = get("textStyle")?.attrs ?? {};
      const fs = typeof ts.fontSize === "string" ? parseFloat(ts.fontSize) : NaN;
      runs.push({
        text: c.text ?? "",
        bold: !!get("bold"), italic: !!get("italic"), underline: !!get("underline"), strike: !!get("strike"),
        color: safeColor(ts.color), highlight: safeColor(get("highlight")?.attrs?.color ?? ts.backgroundColor),
        font: fontId(ts.fontFamily),
        sizeScale: Number.isFinite(fs) && fs > 0 ? Math.min(2.5, Math.max(0.5, fs / 16)) : undefined,
        href: safeHref(get("link")?.attrs?.href),
      });
    }
    return runs;
  };
  const walk = (node: any, ctx: Partial<RichPara> = {}) => {
    if (!node || typeof node !== "object") return;
    if (node.type === "paragraph" || node.type === "heading") {
      out.push({
        type: ctx.type ?? (node.type === "heading" ? "heading" : "paragraph"),
        level: node.type === "heading" ? Math.min(3, Math.max(1, node.attrs?.level ?? 1)) : ctx.level,
        index: ctx.index,
        align: node.attrs?.textAlign, sizeScale: node.attrs?.sizeScale,
        runs: runsOf(node),
      });
      return;
    }
    if (node.type === "blockquote") { (node.content ?? []).forEach((c: any) => walk(c, { type: "quote" })); return; }
    if (node.type === "bulletList" || node.type === "orderedList") {
      (node.content ?? []).forEach((item: any, i: number) =>
        (item.content ?? []).forEach((c: any) =>
          walk(c, { type: node.type === "bulletList" ? "bullet" : "ordered", index: i + 1 })));
      return;
    }
    for (const c of node.content ?? []) walk(c, ctx);
  };
  walk(doc);
  return out.filter((p) => p.runs.some((r) => r.text.trim()));
}

/** RichDoc -> Tiptap JSON（重開編輯器還原格式，不只還原純文字） */
export function richToTiptap(rich?: RichDoc, plain = ""): any {
  const paras = rich?.length ? rich : plain.split("\n").filter(Boolean).map((t) => ({ runs: [{ text: t }] } as RichPara));
  const textNode = (r: RichRun) => {
    const marks: any[] = [];
    if (r.bold) marks.push({ type: "bold" });
    if (r.italic) marks.push({ type: "italic" });
    if (r.underline) marks.push({ type: "underline" });
    if (r.strike) marks.push({ type: "strike" });
    const attrs: any = {};
    if (r.color) attrs.color = r.color;
    if (r.highlight) attrs.backgroundColor = r.highlight;
    if (r.font) attrs.fontFamily = fontCatalog.find((f) => f.id === r.font)?.family ?? r.font;
    if (r.sizeScale && r.sizeScale !== 1) attrs.fontSize = `${Math.round(r.sizeScale * 16)}px`;
    if (Object.keys(attrs).length) marks.push({ type: "textStyle", attrs });
    if (r.highlight) marks.push({ type: "highlight", attrs: { color: r.highlight } });
    if (r.href) marks.push({ type: "link", attrs: { href: r.href } });
    return { type: "text", text: r.text, ...(marks.length ? { marks } : {}) };
  };
  const paraNode = (p: RichPara) => ({
    type: p.type === "heading" ? "heading" : "paragraph",
    attrs: { ...(p.type === "heading" ? { level: p.level ?? 2 } : {}),
      ...(p.align ? { textAlign: p.align } : {}), ...(p.sizeScale ? { sizeScale: p.sizeScale } : {}) },
    content: p.runs.filter((r) => r.text !== "\n").map(textNode),
  });
  const content: any[] = [];
  for (let i = 0; i < paras.length;) {
    const p = paras[i];
    if (p.type === "bullet" || p.type === "ordered") {
      const items: any[] = [];
      while (i < paras.length && paras[i].type === p.type) {
        items.push({ type: "listItem", content: [paraNode(paras[i])] }); i++;
      }
      content.push({ type: p.type === "bullet" ? "bulletList" : "orderedList", content: items });
    } else if (p.type === "quote") {
      const items: any[] = [];
      while (i < paras.length && paras[i].type === "quote") { items.push(paraNode(paras[i])); i++; }
      content.push({ type: "blockquote", content: items });
    } else { content.push(paraNode(p)); i++; }
  }
  return { type: "doc", content: content.length ? content : [{ type: "paragraph" }] };
}

export const richToPlain = (rich?: RichDoc) =>
  rich?.map((p) => p.runs.map((r) => r.text).join("")).join("\n") ?? "";
export const plainToRich = (text: string): RichDoc =>
  text.split("\n").filter(Boolean).map((t) => ({ runs: [{ text: t }] }));
