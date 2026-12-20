"use client";
import { useEffect, useRef } from "react";
import { ArrowLeft, X } from "lucide-react";
import { LEGAL_DOCS, type LegalDocKey } from "./Legal";

export function LegalModal({ doc, onSelect, onClose }: {
  doc: LegalDocKey | null;
  onSelect: (doc: LegalDocKey) => void;
  onClose: () => void;
}) {
  const backRef = useRef<HTMLButtonElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!doc) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    backRef.current?.focus();
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [doc, onClose]);

  useEffect(() => { bodyRef.current?.scrollTo({ top: 0 }); }, [doc]);

  if (!doc) return null;
  const { title, Body } = LEGAL_DOCS[doc];

  return (
    <div className="legal-modal-backdrop" onClick={onClose}>
      <div
        className="legal-modal"
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="legal-modal-head">
          <button type="button" className="legal-modal-back" ref={backRef} onClick={onClose}>
            <ArrowLeft size={18} /> 返回
          </button>
          <strong>{title}</strong>
          <button type="button" className="legal-modal-close" aria-label="關閉" onClick={onClose}>
            <X size={20} />
          </button>
        </div>
        <nav className="legal-modal-tabs" aria-label="法規文件">
          {(Object.keys(LEGAL_DOCS) as LegalDocKey[]).map((key) => (
            <button
              key={key}
              type="button"
              className={key === doc ? "active" : ""}
              aria-current={key === doc ? "page" : undefined}
              onClick={() => onSelect(key)}
            >
              {LEGAL_DOCS[key].title}
            </button>
          ))}
        </nav>
        <div className="legal-modal-body legal" ref={bodyRef}>
          <p className="lede">版本 2026-12-21.v1 · SnowRealm 造界所</p>
          <Body />
        </div>
        <div className="legal-modal-foot">
          <button type="button" className="btn gold" onClick={onClose}>
            <ArrowLeft size={16} /> 返回登入
          </button>
        </div>
      </div>
    </div>
  );
}
