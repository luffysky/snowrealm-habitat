"use client";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import TextAlign from "@tiptap/extension-text-align";
import Paragraph from "@tiptap/extension-paragraph";
import { TextStyle, Color, FontFamily, FontSize, BackgroundColor } from "@tiptap/extension-text-style";
import Highlight from "@tiptap/extension-highlight";
import { useEffect, useRef, useState } from "react";
import {
  Bold, Italic, Underline, Strikethrough, AlignLeft, AlignCenter, AlignRight, AlignJustify,
  List, ListOrdered, Quote, Link2, Unlink, Undo2, Redo2, RemoveFormatting, Highlighter, Type,
} from "lucide-react";
import { tiptapToRich, richToPlain, richToTiptap, safeHref, type RichDoc } from "@/lib/rich-text";
import { fontCatalog, ensureFontLoaded } from "@/lib/fonts";

const SizedParagraph = Paragraph.extend({
  addAttributes() {
    return { ...this.parent?.(), sizeScale: { default: 1, parseHTML: (el) => Number(el.getAttribute("data-size")) || 1,
      renderHTML: (a) => (a.sizeScale && a.sizeScale !== 1 ? { "data-size": a.sizeScale, style: `font-size:${a.sizeScale}em` } : {}) } };
  },
});
const COLORS = ["#fdf8ec", "#e8cf9e", "#c9a35c", "#ffd9dc", "#f4a261", "#b8f1cc", "#8ecae6", "#173028", "#7d2e35", "#ffffff"];
const HIGHLIGHTS = ["#c9a35c", "#7d2e35", "#24443a", "#f4a261", "#8ecae6", "#ffd166"];
const SIZES = [0.85, 1, 1.25, 1.5, 1.9];
const capRich = (rich: RichDoc, max = 600): RichDoc => {
  let left = max; const out: RichDoc = [];
  for (const p of rich) {
    if (left <= 0) break;
    const runs = [];
    for (const r of p.runs) { if (left <= 0) break; runs.push({ ...r, text: r.text.slice(0, left) }); left -= r.text.length; }
    if (runs.length) out.push({ ...p, runs });
  }
  return out;
};

export default function RichEditor({ value, rich, onChange }: {
  value: string; rich?: RichDoc;
  onChange: (plain: string, rich: RichDoc) => void;
}) {
  const lastPlain = useRef(value);
  const [linkOpen, setLinkOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState("");
  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        paragraph: false, heading: { levels: [1, 2, 3] },
        link: { openOnClick: false, autolink: true },
        code: false, codeBlock: false, horizontalRule: false,
      }),
      SizedParagraph, TextStyle, Color, FontFamily, FontSize, BackgroundColor,
      Highlight.configure({ multicolor: true }),
      TextAlign.configure({ types: ["paragraph", "heading"] }),
    ],
    content: richToTiptap(rich, value),
    immediatelyRender: false,
    onUpdate: ({ editor }) => {
      const r = capRich(tiptapToRich(editor.getJSON()));
      const plain = richToPlain(r);
      lastPlain.current = plain;
      onChange(plain, r);
    },
  });
  useEffect(() => {
    if (editor && value !== lastPlain.current) {
      lastPlain.current = value;
      // 草稿還原帶 rich 時還原完整格式；套模板（rich 已清）才用純文字
      editor.commands.setContent(
        rich?.length && richToPlain(rich) === value ? richToTiptap(rich, value) : richToTiptap(undefined, value),
        { emitUpdate: false });
    }
  }, [value, rich, editor]);
  if (!editor) return <textarea value={value} readOnly rows={3} aria-label="祝福語" />;
  const btn = (active: boolean) => `rich-btn${active ? " active" : ""}`;
  const block = editor.isActive("heading", { level: 1 }) ? "h1"
    : editor.isActive("heading", { level: 2 }) ? "h2"
    : editor.isActive("heading", { level: 3 }) ? "h3" : "p";
  const curFont = fontCatalog.find((f) => editor.isActive("textStyle", { fontFamily: f.family }))?.id ?? "";
  const applyLink = () => {
    const href = safeHref(linkUrl.trim().match(/^https?:\/\//) ? linkUrl.trim() : `https://${linkUrl.trim()}`);
    if (href) editor.chain().focus().extendMarkRange("link").setLink({ href }).run();
    setLinkOpen(false); setLinkUrl("");
  };
  return (
    <div className="rich-editor">
      <div className="rich-toolbar" role="toolbar" aria-label="祝福格式">
        <select aria-label="段落樣式" value={block} className="rich-select"
          onChange={(e) => { const v = e.target.value;
            if (v === "p") editor.chain().focus().setParagraph().run();
            else editor.chain().focus().toggleHeading({ level: Number(v[1]) as 1 | 2 | 3 }).run(); }}>
          <option value="p">內文</option><option value="h1">標題一</option>
          <option value="h2">標題二</option><option value="h3">標題三</option>
        </select>
        <select aria-label="字體" value={curFont} className="rich-select"
          onChange={(e) => { const f = fontCatalog.find((x) => x.id === e.target.value);
            if (!f) editor.chain().focus().unsetFontFamily().run();
            else { ensureFontLoaded(f.id); editor.chain().focus().setFontFamily(f.family).run(); } }}>
          <option value="">預設字體</option>
          {fontCatalog.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
        </select>
        <select aria-label="字級" value="" className="rich-select"
          onChange={(e) => { const s = Number(e.target.value);
            if (s === 1) editor.chain().focus().unsetFontSize().run();
            else if (s) editor.chain().focus().setFontSize(`${Math.round(s * 16)}px`).run(); }}>
          <option value="">字級</option>
          {SIZES.map((s) => <option key={s} value={s}>{s === 0.85 ? "小" : s === 1 ? "中" : s === 1.25 ? "大" : s === 1.5 ? "特大" : "超大"}</option>)}
        </select>
        <button type="button" className={btn(editor.isActive("bold"))} aria-label="粗體" title="粗體"
          onClick={() => editor.chain().focus().toggleBold().run()}><Bold size={15} /></button>
        <button type="button" className={btn(editor.isActive("italic"))} aria-label="斜體" title="斜體"
          onClick={() => editor.chain().focus().toggleItalic().run()}><Italic size={15} /></button>
        <button type="button" className={btn(editor.isActive("underline"))} aria-label="底線" title="底線"
          onClick={() => editor.chain().focus().toggleUnderline().run()}><Underline size={15} /></button>
        <button type="button" className={btn(editor.isActive("strike"))} aria-label="刪除線" title="刪除線"
          onClick={() => editor.chain().focus().toggleStrike().run()}><Strikethrough size={15} /></button>
        <span className="rich-sep" />
        {(["left", "center", "right", "justify"] as const).map((a) => {
          const Icon = a === "left" ? AlignLeft : a === "center" ? AlignCenter : a === "right" ? AlignRight : AlignJustify;
          const label = a === "left" ? "靠左" : a === "center" ? "置中" : a === "right" ? "靠右" : "兩端對齊";
          return <button key={a} type="button" className={btn(editor.isActive({ textAlign: a }))} aria-label={label} title={label}
            onClick={() => editor.chain().focus().setTextAlign(a).run()}><Icon size={15} /></button>;
        })}
        <span className="rich-sep" />
        <button type="button" className={btn(editor.isActive("bulletList"))} aria-label="項目清單" title="項目清單"
          onClick={() => editor.chain().focus().toggleBulletList().run()}><List size={15} /></button>
        <button type="button" className={btn(editor.isActive("orderedList"))} aria-label="編號清單" title="編號清單"
          onClick={() => editor.chain().focus().toggleOrderedList().run()}><ListOrdered size={15} /></button>
        <button type="button" className={btn(editor.isActive("blockquote"))} aria-label="引用" title="引用"
          onClick={() => editor.chain().focus().toggleBlockquote().run()}><Quote size={15} /></button>
        <button type="button" className={btn(editor.isActive("link"))} aria-label="連結" title="連結"
          onClick={() => { setLinkUrl(editor.getAttributes("link").href ?? ""); setLinkOpen(!linkOpen); }}><Link2 size={15} /></button>
        {editor.isActive("link") && (
          <button type="button" className="rich-btn" aria-label="移除連結" title="移除連結"
            onClick={() => editor.chain().focus().unsetLink().run()}><Unlink size={15} /></button>)}
        <span className="rich-sep" />
        <button type="button" className="rich-btn" aria-label="復原" title="復原" disabled={!editor.can().undo()}
          onClick={() => editor.chain().focus().undo().run()}><Undo2 size={15} /></button>
        <button type="button" className="rich-btn" aria-label="重做" title="重做" disabled={!editor.can().redo()}
          onClick={() => editor.chain().focus().redo().run()}><Redo2 size={15} /></button>
        <button type="button" className="rich-btn" aria-label="清除格式" title="清除格式"
          onClick={() => editor.chain().focus().unsetAllMarks().clearNodes().run()}><RemoveFormatting size={15} /></button>
      </div>
      <div className="rich-colors" aria-label="文字顏色與高亮">
        <span className="rich-colors-label"><Type size={13} /> 顏色</span>
        {COLORS.map((c) => (
          <button key={c} type="button" className="rich-swatch" style={{ background: c }} aria-label={`文字顏色 ${c}`} title={c}
            onClick={() => editor.chain().focus().setColor(c).run()} />))}
        <input type="color" aria-label="自訂文字顏色" className="rich-color-input"
          onChange={(e) => editor.chain().focus().setColor(e.target.value).run()} />
        <button type="button" className="chip" onClick={() => editor.chain().focus().unsetColor().run()}>預設色</button>
        <span className="rich-colors-label"><Highlighter size={13} /> 高亮</span>
        {HIGHLIGHTS.map((c) => (
          <button key={c} type="button" className="rich-swatch" style={{ background: c }} aria-label={`高亮 ${c}`} title={c}
            onClick={() => editor.chain().focus().toggleHighlight({ color: c }).run()} />))}
        <button type="button" className="chip" onClick={() => editor.chain().focus().unsetHighlight().run()}>去高亮</button>
      </div>
      {linkOpen && (
        <div className="rich-link-row">
          <input value={linkUrl} onChange={(e) => setLinkUrl(e.target.value)} placeholder="https://…"
            aria-label="連結網址" inputMode="url"
            onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); applyLink(); } }} />
          <button type="button" className="chip active" onClick={applyLink}>套用連結</button>
        </div>
      )}
      <EditorContent editor={editor} className="rich-editor-body" aria-label="祝福語" />
    </div>
  );
}
