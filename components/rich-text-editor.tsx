"use client";

import { useRef, useEffect, useState } from "react";
import Icon from "./icon";

interface Props {
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
  rows?: number;
}

// Hand-rolled WYSIWYG editor (no external rich-text library in this codebase).
// contentEditable + document.execCommand for basic formatting, with a raw-HTML
// source toggle for edge cases (e.g. a variable inside a link's href).
export default function RichTextEditor({ value, onChange, placeholder, rows = 6 }: Props) {
  const editorRef = useRef<HTMLDivElement>(null);
  const [sourceMode, setSourceMode] = useState(false);
  const lastEmitted = useRef(value);

  useEffect(() => {
    if (sourceMode) return;
    if (editorRef.current && value !== lastEmitted.current) {
      editorRef.current.innerHTML = value || "";
      lastEmitted.current = value;
    }
  }, [value, sourceMode]);

  function exec(cmd: string, arg?: string) {
    editorRef.current?.focus();
    document.execCommand(cmd, false, arg);
    handleInput();
  }

  function handleInput() {
    if (!editorRef.current) return;
    const html = editorRef.current.innerHTML;
    lastEmitted.current = html;
    onChange(html);
  }

  function toggleSource() {
    setSourceMode((s) => !s);
  }

  const minHeight = rows * 22;

  return (
    <div style={{ border: "1px solid var(--border)", borderRadius: "var(--radius-sm)", overflow: "hidden" }}>
      <div style={{ display: "flex", gap: 4, padding: 6, borderBottom: "1px solid var(--border)", background: "var(--bg-subtle)", flexWrap: "wrap" }}>
        <button type="button" className="btn btn--outline btn--sm" disabled={sourceMode} style={{ padding: "4px 8px", fontWeight: 700 }}
          onMouseDown={(e) => e.preventDefault()} onClick={() => exec("bold")} title="Bold">B</button>
        <button type="button" className="btn btn--outline btn--sm" disabled={sourceMode} style={{ padding: "4px 8px", fontStyle: "italic" }}
          onMouseDown={(e) => e.preventDefault()} onClick={() => exec("italic")} title="Italic">I</button>
        <button type="button" className="btn btn--outline btn--sm" disabled={sourceMode} style={{ padding: "4px 8px", textDecoration: "underline" }}
          onMouseDown={(e) => e.preventDefault()} onClick={() => exec("underline")} title="Underline">U</button>
        <button type="button" className="btn btn--outline btn--sm" disabled={sourceMode} style={{ padding: "4px 8px" }}
          onMouseDown={(e) => e.preventDefault()} onClick={() => exec("formatBlock", "<h2>")} title="Heading">H2</button>
        <button type="button" className="btn btn--outline btn--sm" disabled={sourceMode} style={{ padding: "4px 8px" }}
          onMouseDown={(e) => e.preventDefault()} onClick={() => exec("formatBlock", "<p>")} title="Normal text">¶</button>
        <button type="button" className="btn btn--outline btn--sm" disabled={sourceMode} style={{ padding: "4px 8px" }}
          onMouseDown={(e) => e.preventDefault()} onClick={() => exec("insertUnorderedList")} title="Bullet list">•</button>
        <button type="button" className="btn btn--outline btn--sm" disabled={sourceMode} style={{ padding: "4px 8px" }}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => { const url = window.prompt("Link URL (you can use {{variableName}})"); if (url) exec("createLink", url); }}
          title="Insert link"><Icon name="link" size={13} /></button>
        <div style={{ flex: 1 }} />
        <button type="button" className="btn btn--outline btn--sm" style={{ padding: "4px 8px", fontSize: 11 }}
          onClick={toggleSource} title="Toggle raw HTML source">
          {sourceMode ? "Visual" : "HTML"}
        </button>
      </div>

      {sourceMode ? (
        <textarea className="form-input" style={{ border: "none", borderRadius: 0, minHeight, fontFamily: "monospace", fontSize: 12 }}
          value={value} onChange={(e) => { lastEmitted.current = e.target.value; onChange(e.target.value); }} />
      ) : (
        <div
          ref={editorRef}
          contentEditable
          className="rte-content"
          style={{ minHeight, padding: "10px 12px", fontSize: 14, lineHeight: 1.6, outline: "none", overflowY: "auto" }}
          onInput={handleInput}
          data-placeholder={placeholder}
          suppressContentEditableWarning
        />
      )}
    </div>
  );
}
