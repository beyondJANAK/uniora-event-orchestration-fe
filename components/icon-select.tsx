"use client";
import { useState, useEffect, useRef } from "react";
import type { MasterDataRes } from "@/lib/types";
import Icon from "./icon";
import { resolveIconName } from "@/lib/icon-utils";

const COLORS = ["#0ea5e9","#8b5cf6","#10b981","#ef4444","#f59e0b","#d97706","#06b6d4","#84cc16","#ec4899","#6366f1","#14b8a6","#f97316"];

export default function IconSelect({
  label,
  items,
  value,
  onChange,
  allLabel = "All",
}: {
  label: string;
  items: MasterDataRes[];
  value: string;
  onChange: (v: string) => void;
  allLabel?: string;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function close(e: MouseEvent) {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  const selected = items.find((i) => String(i.id) === value);

  return (
    <div className="icon-select" ref={ref}>
      <label>{label}</label>
      <button
        type="button"
        className={`icon-select__trigger${open ? " icon-select__trigger--open" : ""}`}
        onClick={() => setOpen((o) => !o)}
      >
        {selected ? (
          <>
            <span
              className="icon-select__badge"
              style={{
                background: selected.colorCode || COLORS[items.indexOf(selected) % COLORS.length],
                color: "#fff",
              }}
            >
              {resolveIconName(selected.iconName)
                ? <Icon name={resolveIconName(selected.iconName) as Parameters<typeof Icon>[0]["name"]} size={10} />
                : <span style={{ fontSize: 9, fontWeight: 700 }}>{selected.name[0]}</span>}
            </span>
            <span className="icon-select__trigger-label">{selected.name}</span>
          </>
        ) : (
          <span className="icon-select__placeholder">{allLabel}</span>
        )}
        <Icon name="chevron-down" size={13} className={`icon-select__arrow${open ? " icon-select__arrow--up" : ""}`} />
      </button>
      {open && (
        <div className="icon-select__dropdown">
          <button
            type="button"
            className={`icon-select__opt${!value ? " icon-select__opt--active" : ""}`}
            onClick={() => { onChange(""); setOpen(false); }}
          >
            <span className="icon-select__opt-all"><Icon name="grid" size={11} /></span>
            {allLabel}
          </button>
          {items.map((item, i) => {
            const icon = resolveIconName(item.iconName);
            const color = item.colorCode || COLORS[i % COLORS.length];
            return (
              <button
                key={item.id}
                type="button"
                className={`icon-select__opt${value === String(item.id) ? " icon-select__opt--active" : ""}`}
                onClick={() => { onChange(String(item.id)); setOpen(false); }}
              >
                <span className="icon-select__badge" style={{ background: color, color: "#fff" }}>
                  {icon
                    ? <Icon name={icon as Parameters<typeof Icon>[0]["name"]} size={10} />
                    : <span style={{ fontSize: 9, fontWeight: 700 }}>{item.name[0]}</span>}
                </span>
                {item.name}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
