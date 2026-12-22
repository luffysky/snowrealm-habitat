"use client";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import TextAlign from "@tiptap/extension-text-align";
import Paragraph from "@tiptap/extension-paragraph";
import { useEffect, useRef } from "react";
import { Bold, Italic, AlignLeft, AlignCenter, AlignRight } from "lucide-react";
import { tiptapToRich, richToPlain, type RichDoc } from "@/lib/rich-text";

const SizedParagraph = Paragraph.extend({
  addAttributes() {
    return { ...this.parent?.(), sizeScale: { default: 1, parseHTML: (el) => Number(el.getAttribute("data-size")) || 1,
      renderHTML: (a) => (a.sizeScale && a.sizeScale !== 1 ? { "data-size": a.sizeScale, style: `font-size:${a.sizeScale}em` } : {}) } };
  },
});

export default function RichEditor({ value, rich, onChange }: {
  value: string; rich?: RichDoc;
  onChange: (plain: string, rich: RichDoc) => void;
}) {
  const lastPlain = useRef(value);
  const editor = useEditor({
    extensions: [StarterKit.configure({ paragraph: false }), SizedParagraph,
      TextAlign.configure({ types: ["paragraph"] })],
    content: value.split("\n").map((t) => `<p>${t.replace(/</g, "&lt;")}</p>`).join(""),
    immediatelyRender: false,
    onUpdate: ({ editor }) => {
      const r = tiptapToRich(editor.getJSON());
      const plain = richToPlain(r).slice(0, 600);
      lastPlain.current = plain;
      onChange(plain, r);
    },
  });
  // 外部套用祝福模板時同步（自己打字不重置，避免游標跳）
  useEffect(() => {
    if (editor && value !== lastPlain.current) {
      lastPlain.current = value;
      editor.commands.setContent(value.split("\n").map((t) => `<p>${t.replace(/</g, "&lt;")}</p>`).join(""), { emitUpdate: false });
    }
  }, [value, editor]);
  if (!editor) return <textarea value={value} readOnly rows={3} aria-label="祝福語" />;
  const btn = (active: boolean) => `chip${active ? " active" : ""}`;
  const setSize = (s: number) => editor.chain().focus().updateAttributes("paragraph", { sizeScale: s }).run();
  return (
    <div className="rich-editor">
      <div className="preset-row" role="toolbar" aria-label="祝福格式">
        <button type="button" className={btn(editor.isActive("bold"))} aria-label="粗體"
          onClick={() => editor.chain().focus().toggleBold().run()}><Bold size={14} /></button>
        <button type="button" className={btn(editor.isActive("italic"))} aria-label="斜體"
          onClick={() => editor.chain().focus().toggleItalic().run()}><Italic size={14} /></button>
        <button type="button" className={btn(editor.isActive({ textAlign: "left" }))} aria-label="靠左"
          onClick={() => editor.chain().focus().setTextAlign("left").run()}><AlignLeft size={14} /></button>
        <button type="button" className={btn(editor.isActive({ textAlign: "center" }))} aria-label="置中"
          onClick={() => editor.chain().focus().setTextAlign("center").run()}><AlignCenter size={14} /></button>
        <button type="button" className={btn(editor.isActive({ textAlign: "right" }))} aria-label="靠右"
          onClick={() => editor.chain().focus().setTextAlign("right").run()}><AlignRight size={14} /></button>
        {[0.85, 1, 1.25, 1.5].map((s) => (
          <button key={s} type="button" className="chip" onClick={() => setSize(s)}>
            {s === 0.85 ? "小" : s === 1 ? "中" : s === 1.25 ? "大" : "特大"}
          </button>
        ))}
      </div>
      <EditorContent editor={editor} className="rich-editor-body" aria-label="祝福語" />
    </div>
  );
}
