"use client";

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import Icon from "./icon";

const MENU_WIDTH = 180;
// Conservative estimate covering the largest menu currently in use (5 items + a divider) -
// used only for the very first paint, before the real height is measured and corrected.
const MENU_HEIGHT_ESTIMATE = 260;

// Row action dropdown for tables. Renders via a portal into document.body, positioned with
// `fixed` coordinates computed from the trigger's own position - this is required because
// `.table-wrap` clips overflow (overflow-x:auto implies overflow-y:auto per the CSS spec), so
// a menu absolutely positioned inside the table would get clipped/hidden instead of floating
// above the page. Pass `alignUp` (e.g. `isLastRow`) to force the menu to open upward.
//
// Position always uses an explicit `top` (never `bottom`) because a portaled `position:fixed`
// element with `top:auto` has no normal-flow static position to resolve against, so browsers
// don't reliably shrink-to-fit/grow upward from `bottom` alone. Instead we paint once with an
// estimated height, measure the real rendered height, then correct `top` precisely.
//
// `as` picks the wrapper element: "td" (default) for table rows, "div" for non-table contexts
// like card grids.
export default function ActionsMenu({ children, alignUp, as = "td" }: { children: ReactNode; alignUp?: boolean; as?: "td" | "div" }) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);
  const cellRef = useRef<HTMLElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const anchorRef = useRef<{ top: number; openUp: boolean } | null>(null);
  const Wrapper = as;

  useEffect(() => {
    if (!open) return;
    const onMouseDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (cellRef.current?.contains(target) || menuRef.current?.contains(target)) return;
      setOpen(false);
    };
    const onScrollOrResize = () => setOpen(false);
    document.addEventListener("mousedown", onMouseDown);
    window.addEventListener("scroll", onScrollOrResize, true);
    window.addEventListener("resize", onScrollOrResize);
    return () => {
      document.removeEventListener("mousedown", onMouseDown);
      window.removeEventListener("scroll", onScrollOrResize, true);
      window.removeEventListener("resize", onScrollOrResize);
    };
  }, [open]);

  // Correct the estimated position once the menu has actually rendered and its real height
  // is known - only matters for the upward case (downward just anchors to rect.bottom).
  useLayoutEffect(() => {
    if (!open || !menuRef.current || !anchorRef.current) return;
    const { openUp, top } = anchorRef.current;
    if (!openUp) return;
    const realHeight = menuRef.current.getBoundingClientRect().height;
    setPos((p) => (p ? { ...p, top: top - realHeight } : p));
  }, [open]);

  function toggle() {
    if (!open && cellRef.current) {
      const rect = cellRef.current.getBoundingClientRect();
      const openUp = alignUp ?? (window.innerHeight - rect.bottom < MENU_HEIGHT_ESTIMATE);
      anchorRef.current = { top: rect.top, openUp };
      setPos({
        top: openUp ? rect.top - MENU_HEIGHT_ESTIMATE : rect.bottom,
        left: rect.right - MENU_WIDTH,
      });
    }
    setOpen((o) => !o);
  }

  return (
    <Wrapper className="actions-cell" ref={cellRef as React.Ref<HTMLTableDataCellElement>} onClick={(e) => e.stopPropagation()}>
      <button className="actions-trigger" onClick={toggle}>
        <Icon name="more-vertical" size={18} />
      </button>
      {open && pos && createPortal(
        <div
          ref={menuRef}
          className="actions-menu actions-menu--portal"
          style={{ position: "fixed", top: pos.top, left: pos.left }}
        >
          {children}
        </div>,
        document.body
      )}
    </Wrapper>
  );
}
