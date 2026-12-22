import { useEffect, useId, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";

export type ActionItem = { label: string; onSelect: () => void; destructive?: boolean };

export default function ActionMenu({ label, items }: { label: string; items: ActionItem[] }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const menuId = useId();
  useEffect(() => {
    if (!open) return;
    const outside = (event: PointerEvent) => { if (!root.current?.contains(event.target as Node)) setOpen(false); };
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [open]);
  const focusItem = (index: number) => {
    const buttons = root.current?.querySelectorAll<HTMLButtonElement>('[role="menuitem"]');
    if (buttons?.length) buttons[(index + buttons.length) % buttons.length]?.focus();
  };
  return <div className="coach-action-menu" ref={root} onKeyDown={(event) => {
    if (!open) return;
    if (event.key === "Escape") { event.preventDefault(); setOpen(false); trigger.current?.focus(); return; }
    const buttons = Array.from(root.current?.querySelectorAll<HTMLButtonElement>('[role="menuitem"]') ?? []);
    const index = buttons.indexOf(document.activeElement as HTMLButtonElement);
    if (["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) {
      event.preventDefault();
      focusItem(event.key === "Home" ? 0 : event.key === "End" ? buttons.length - 1 :
        index < 0 ? (event.key === "ArrowDown" ? 0 : buttons.length - 1) : index + (event.key === "ArrowDown" ? 1 : -1));
    }
    if (event.key === "Tab") setOpen(false);
  }}>
    <button ref={trigger} type="button" className="coach-button" aria-haspopup="menu" aria-expanded={open} aria-controls={menuId}
      onClick={() => setOpen(!open)} onKeyDown={(event) => {
        if (!open && (event.key === "ArrowDown" || event.key === "ArrowUp")) {
          event.preventDefault(); const first = event.key === "ArrowDown"; setOpen(true); requestAnimationFrame(() => focusItem(first ? 0 : items.length - 1));
        }
      }}>{label} <ChevronDown size={16} aria-hidden="true" /></button>
    {open && <div id={menuId} role="menu" className="coach-action-menu-list" aria-label={label}>
      {items.map(({ label: itemLabel, onSelect, destructive }) => <button key={itemLabel} type="button" role="menuitem"
        className={destructive ? "is-destructive" : undefined} onClick={() => { setOpen(false); onSelect(); }}>{itemLabel}</button>)}
    </div>}
  </div>;
}
