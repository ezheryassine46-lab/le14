import React, { useState, useId, useRef, useEffect } from "react";
import { cn } from "../../utils/cn";

export default function GooeyPopover({
  triggerLabel = "مسح",
  cancelLabel = "إلغاء",
  confirmLabel = "تأكيد",
  isLight = false,
  onConfirm
}) {
  const [open, setOpen] = useState(false);
  const rawId = useId();
  const filterId = `le14-goo-${rawId.replace(/[^a-zA-Z0-9]/g, "")}`;
  const containerRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const handleEsc = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", handleOutside);
    document.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("pointerdown", handleOutside);
      document.removeEventListener("keydown", handleEsc);
    };
  }, [open]);

  return (
    <div ref={containerRef} dir="ltr" className="relative inline-flex items-center">
      {/* Hidden SVG Liquid Goo Filter Definition */}
      <svg aria-hidden="true" className="absolute w-0 h-0 pointer-events-none">
        <defs>
          <filter id={filterId}>
            <feGaussianBlur in="SourceGraphic" stdDeviation="7" result="blur" />
            <feColorMatrix
              in="blur"
              mode="matrix"
              values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 19 -8"
              result="goo"
            />
            <feComposite in="SourceGraphic" in2="goo" operator="atop" />
          </filter>
        </defs>
      </svg>

      {/* Filtered Liquid Blob Layer (Pure geometry, zero text blur) */}
      <div
        aria-hidden="true"
        style={{ filter: `url(#${filterId})` }}
        className="pointer-events-none absolute inset-0 flex items-center"
      >
        {/* Anchor Blob */}
        <div
          className={cn(
            "h-9 w-16 rounded-xl transition-colors",
            isLight ? "bg-stone-200" : "bg-[#23201D]"
          )}
        />

        {/* Extruded Popover Blob */}
        <div
          style={{
            transform: open
              ? "translate3d(0, -54px, 0) scale(1)"
              : "translate3d(0, 0px, 0) scale(0.35)",
            opacity: open ? 1 : 0,
            transition:
              "transform 380ms cubic-bezier(0.22, 1.25, 0.36, 1), opacity 220ms ease"
          }}
          className={cn(
            "absolute left-0 h-11 w-[178px] rounded-2xl",
            isLight ? "bg-stone-900" : "bg-[#1D1B18]"
          )}
        />
      </div>

      {/* Crisp Unfiltered Trigger Button */}
      <button
        type="button"
        aria-expanded={open}
        aria-haspopup="dialog"
        onClick={() => setOpen((prev) => !prev)}
        className={cn(
          "relative z-10 h-9 px-3.5 rounded-xl text-xs font-extrabold transition-transform active:scale-95",
          isLight ? "text-stone-700" : "text-[#D8D0C5]"
        )}
      >
        {triggerLabel}
      </button>

      {/* Crisp Unfiltered Liquid-Extruded Popover Controls */}
      <div
        role="dialog"
        aria-hidden={!open}
        style={{
          transform: open
            ? "translate3d(0, -54px, 0) scale(1)"
            : "translate3d(0, -8px, 0) scale(0.82)",
          opacity: open ? 1 : 0,
          transition:
            "transform 360ms cubic-bezier(0.22, 1.25, 0.36, 1), opacity 200ms ease"
        }}
        className={cn(
          "absolute left-0 z-30 h-11 w-[178px] px-1.5 rounded-2xl border border-[#C8A252]/40 shadow-[0_14px_30px_rgba(0,0,0,0.65)] flex items-center justify-between gap-1.5",
          open ? "pointer-events-auto" : "pointer-events-none"
        )}
      >
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="flex-1 h-8 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold transition-colors"
        >
          {cancelLabel}
        </button>
        <button
          type="button"
          onClick={() => {
            setOpen(false);
            onConfirm?.();
          }}
          className="flex-1 h-8 rounded-xl bg-[#C8A252] text-[#09090A] text-xs font-extrabold transition-transform active:scale-95"
        >
          {confirmLabel}
        </button>
      </div>
    </div>
  );
}