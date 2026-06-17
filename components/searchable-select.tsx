"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import Icon from "./icon";

export interface SearchableSelectOption {
  id: number;
  label: string;
}

interface Props {
  value: number | "";
  onChange: (id: number, option: SearchableSelectOption) => void;
  fetchPage: (page: number, search: string) => Promise<{ items: SearchableSelectOption[]; hasMore: boolean }>;
  placeholder?: string;
  disabled?: boolean;
}

// Single control: click to open, type inside it to search (debounced, resets to page 1),
// scroll near the bottom of the list to load more (infinite scroll).
export default function SearchableSelect({ value, onChange, fetchPage, placeholder, disabled }: Props) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [items, setItems] = useState<SearchableSelectOption[]>([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const [selectedLabel, setSelectedLabel] = useState("");
  const ref = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (value === "") setSelectedLabel("");
  }, [value]);

  useEffect(() => {
    const h = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, []);

  const loadPage = useCallback(async (pageToLoad: number, searchTerm: string, append: boolean) => {
    setLoading(true);
    setError(false);
    try {
      const res = await fetchPage(pageToLoad, searchTerm);
      setItems((prev) => (append ? [...prev, ...res.items] : res.items));
      setHasMore(res.hasMore);
      setPage(pageToLoad);
    } catch (err) {
      console.error("SearchableSelect: failed to load options", err);
      if (!append) setItems([]);
      setHasMore(false);
      setError(true);
    } finally {
      setLoading(false);
    }
  }, [fetchPage]);

  useEffect(() => {
    if (!open) return;
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => { loadPage(1, search, false); }, 300);
    return () => { if (debounceRef.current) clearTimeout(debounceRef.current); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, open]);

  function handleOpen() {
    if (disabled) return;
    setOpen(true);
    setSearch("");
    loadPage(1, "", false);
    setTimeout(() => inputRef.current?.focus(), 0);
  }

  function handleScroll() {
    const el = listRef.current;
    if (!el || loading || !hasMore) return;
    if (el.scrollTop + el.clientHeight >= el.scrollHeight - 40) {
      loadPage(page + 1, search, true);
    }
  }

  function handleSelect(opt: SearchableSelectOption) {
    setSelectedLabel(opt.label);
    onChange(opt.id, opt);
    setOpen(false);
  }

  return (
    <div ref={ref} style={{ position: "relative" }}>
      <button type="button" className="form-select"
        style={{ textAlign: "left", display: "flex", justifyContent: "space-between", alignItems: "center", width: "100%", cursor: disabled ? "not-allowed" : "pointer" }}
        disabled={disabled} onClick={() => (open ? setOpen(false) : handleOpen())}>
        <span style={{ color: selectedLabel ? "var(--text)" : "var(--text-tertiary)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
          {selectedLabel || placeholder || "Select…"}
        </span>
        <Icon name="chevron-down" size={14} />
      </button>
      {open && (
        <div style={{ position: "absolute", top: "calc(100% + 4px)", left: 0, right: 0, background: "var(--surface)", border: "1px solid var(--border)", borderRadius: "var(--radius)", boxShadow: "var(--shadow-lg)", zIndex: 20, overflow: "hidden" }}>
          <div style={{ padding: 8, borderBottom: "1px solid var(--border)" }}>
            <input ref={inputRef} className="form-input" placeholder="Type to search…" value={search}
              onChange={(e) => setSearch(e.target.value)} />
          </div>
          <div ref={listRef} onScroll={handleScroll} style={{ maxHeight: 220, overflowY: "auto" }}>
            {items.length === 0 && !loading ? (
              <div style={{ padding: 12, fontSize: 13, color: error ? "var(--error)" : "var(--text-tertiary)", textAlign: "center" }}>
                {error ? "Failed to load — check console" : "No results"}
              </div>
            ) : (
              items.map((opt) => (
                <button key={opt.id} type="button"
                  style={{ display: "block", width: "100%", textAlign: "left", padding: "8px 12px", background: opt.id === value ? "var(--bg-subtle)" : "transparent", border: "none", fontSize: 13, cursor: "pointer" }}
                  onClick={() => handleSelect(opt)}>
                  {opt.label}
                </button>
              ))
            )}
            {loading && <div style={{ padding: 10, fontSize: 12, color: "var(--text-tertiary)", textAlign: "center" }}>Loading…</div>}
          </div>
        </div>
      )}
    </div>
  );
}
