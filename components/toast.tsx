"use client";

import { createContext, useContext, useState, useCallback, type ReactNode } from "react";
import Icon from "./icon";

type ToastType = "success" | "error" | "info";
interface Toast { id: number; message: string; type: ToastType; onClick?: () => void }
interface ToastCtx { toast: (msg: string, type?: ToastType, onClick?: () => void) => void }

const Ctx = createContext<ToastCtx | undefined>(undefined);
let counter = 0;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const add = useCallback((message: string, type: ToastType = "info", onClick?: () => void) => {
    const id = ++counter;
    setToasts((p) => [...p, { id, message, type, onClick }]);
    setTimeout(() => setToasts((p) => p.filter((t) => t.id !== id)), 4000);
  }, []);

  const remove = useCallback((id: number) => {
    setToasts((p) => p.filter((t) => t.id !== id));
  }, []);

  return (
    <Ctx.Provider value={{ toast: add }}>
      {children}
      <div className="toast-container">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`toast toast--${t.type}`}
            style={t.onClick ? { cursor: "pointer" } : undefined}
            onClick={() => { if (t.onClick) { t.onClick(); remove(t.id); } }}
          >
            <Icon name={t.type === "success" ? "check" : "alert-circle"} size={18} />
            <span>{t.message}</span>
            <button onClick={(e) => { e.stopPropagation(); remove(t.id); }} className="toast__close">
              <Icon name="x" size={14} />
            </button>
          </div>
        ))}
      </div>
    </Ctx.Provider>
  );
}

export function useToast() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useToast must be inside ToastProvider");
  return c;
}
