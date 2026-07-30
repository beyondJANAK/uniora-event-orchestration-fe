"use client";

import { useEffect, type ReactNode } from "react";
import Icon from "./icon";

interface Props {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  subtitle?: ReactNode;
  children: ReactNode;
}

// Right-side panel (see .drawer/.drawer-overlay in globals.css, first used inline in
// admin/audit-logs/page.tsx) - generalized here since Chat/Tasks/Analytics quick-actions on
// the My Events card grid all need the same slide-in-from-right + backdrop + Esc-to-close.
export default function Drawer({ open, onClose, title, subtitle, children }: Props) {
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [open]);

  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    if (open) window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <>
      <div className="drawer-overlay" onClick={onClose} />
      <div className="drawer">
        <div className="drawer__header">
          <div>
            <div style={{ fontWeight: 700, fontSize: 15 }}>{title}</div>
            {subtitle && <div style={{ fontSize: 12, color: "var(--text-secondary)" }}>{subtitle}</div>}
          </div>
          <button className="modal__close" onClick={onClose}><Icon name="x" size={18} /></button>
        </div>
        <div className="drawer__body">{children}</div>
      </div>
    </>
  );
}
