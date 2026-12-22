export interface RichRun { text: string; bold?: boolean; italic?: boolean }
export interface RichPara { align?: "left" | "center" | "right"; sizeScale?: number; runs: RichRun[] }
export type RichDoc = RichPara[];

/** Tiptap JSON -> RichDoc（只取段落/粗體/斜體/對齊/段落字級，其餘忽略） */
export function tiptapToRich(doc: unknown): RichDoc {
  const out: RichDoc = [];
  const walk = (node: any) => {
    if (!node || typeof node !== "object") return;
    if (node.type === "paragraph" || node.type === "heading") {
      const runs: RichRun[] = [];
      for (const c of node.content ?? []) {
        if (c.type === "text") {
          const marks = (c.marks ?? []).map((m: any) => m.type);
          runs.push({ text: c.text ?? "", bold: marks.includes("bold"), italic: marks.includes("italic") });
        } else if (c.type === "hardBreak") runs.push({ text: "\n" });
      }
      out.push({ align: node.attrs?.textAlign, sizeScale: node.attrs?.sizeScale, runs });
      return;
    }
    for (const c of node.content ?? []) walk(c);
  };
  walk(doc);
  return out.filter((p) => p.runs.some((r) => r.text.trim()));
}
export const richToPlain = (rich?: RichDoc) =>
  rich?.map((p) => p.runs.map((r) => r.text).join("")).join("\n") ?? "";
export const plainToRich = (text: string): RichDoc =>
  text.split("\n").filter(Boolean).map((t) => ({ runs: [{ text: t }] }));
