"use client";
import type { MasterDataRes } from "@/lib/types";
import Icon from "./icon";
import { resolveIconName } from "@/lib/icon-utils";

const FALLBACK_COLORS = ["#d97706","#0ea5e9","#10b981","#8b5cf6","#ef4444","#f59e0b","#06b6d4","#84cc16"];

export default function TypeCategoryPicker({
  label, items, value, onChange,
}: { label: string; items: MasterDataRes[]; value: number; onChange: (id: number) => void }) {
  return (
    <div className="form-group">
      <label>{label}</label>
      <div className="tcp-grid">
        {items.map((item, i) => {
          const icon = resolveIconName(item.iconName);
          const color = item.colorCode || FALLBACK_COLORS[i % FALLBACK_COLORS.length];
          const selected = value === item.id;
          return (
            <button
              key={item.id}
              type="button"
              className={`tcp-card${selected ? " tcp-card--selected" : ""}`}
              onClick={() => onChange(item.id)}
              title={item.name}
            >
              <span className="tcp-card__icon" style={{ background: icon ? color : "var(--bg-subtle)", color: icon ? "#fff" : "var(--text-tertiary)" }}>
                {icon ? <Icon name={icon} size={16} /> : <span style={{ fontSize: 10, fontWeight: 700 }}>{item.name[0]}</span>}
              </span>
              <span className="tcp-card__name">{item.name}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
