"use client";
import Icon from "./icon";
import { ICON_OPTIONS } from "@/lib/icon-utils";

export default function IconPicker({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div className="icon-picker">
      {ICON_OPTIONS.map((name) => (
        <button
          key={name}
          type="button"
          title={name}
          className={`icon-picker__btn${value === name ? " icon-picker__btn--active" : ""}`}
          onClick={() => onChange(value === name ? "" : name)}
        >
          <Icon name={name} size={16} />
        </button>
      ))}
    </div>
  );
}
