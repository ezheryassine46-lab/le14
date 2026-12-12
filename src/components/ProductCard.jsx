import React, { useRef, useState } from "react";
import { cn } from "../utils/cn";
import ProductVisual from "./ProductVisual";
import PriceFlow from "./PriceFlow";

export default function ProductCard({
  title,
  subtitle,
  price,
  currency = "د.م.",
  badge,
  addedQty = 0,
  item,
  disabled = false,
  isLight = false,
  onClick,
  onLongPress
}) {
  const cardRef = useRef(null);
  const longPressTimer = useRef(null);
  const longPressFired = useRef(false);
  const startPoint = useRef({ x: 0, y: 0 });
  const [pressing, setPressing] = useState(false);
  const [justAddedPulse, setJustAddedPulse] = useState(false);

  const clearLongPress = () => {
    if (longPressTimer.current) {
      clearTimeout(longPressTimer.current);
      longPressTimer.current = null;
    }
  };

  const handlePointerDown = (e) => {
    if (disabled) return;
    setPressing(true);
    longPressFired.current = false;
    startPoint.current = { x: e.clientX, y: e.clientY };

    if (onLongPress) {
      longPressTimer.current = setTimeout(() => {
        longPressFired.current = true;
        setPressing(false);
        onLongPress(item);
      }, 420);
    }
  };

  const handlePointerMove = (e) => {
    if (!longPressTimer.current) return;
    const dx = Math.abs(e.clientX - startPoint.current.x);
    const dy = Math.abs(e.clientY - startPoint.current.y);
    if (dx > 10 || dy > 10) {
      clearLongPress();
      setPressing(false);
    }
  };

  const handlePointerUp = () => {
    clearLongPress();
    setPressing(false);
  };

  const handleClick = () => {
    if (disabled) return;
    if (longPressFired.current) {
      longPressFired.current = false;
      return;
    }
    setJustAddedPulse(true);
    setTimeout(() => setJustAddedPulse(false), 320);

    const rect = cardRef.current?.getBoundingClientRect() || null;
    onClick?.(rect);
  };

  return (
    <button
      ref={cardRef}
      type="button"
      disabled={disabled}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerLeave={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onContextMenu={(e) => {
        if (onLongPress) e.preventDefault();
      }}
      onClick={handleClick}
      style={{
        transform: pressing
          ? "translate3d(0, 2px, 0) scale(0.95)"
          : justAddedPulse
          ? "translate3d(0, -3px, 0) scale(1.015)"
          : "translate3d(0, 0, 0) scale(1)",
        transition: pressing
          ? "transform 110ms cubic-bezier(0.2, 0, 0, 1)"
          : "transform 420ms cubic-bezier(0.22, 1.35, 0.36, 1)",
        willChange: "transform"
      }}
      className={cn(
        "group w-full flex flex-col text-start focus:outline-none select-none",
        disabled ? "opacity-55 cursor-not-allowed" : "cursor-pointer"
      )}
    >
      {/* Framed Image Container */}
      <div
        className={cn(
          "relative w-full overflow-hidden rounded-2xl border transition-all duration-300",
          pressing || justAddedPulse
            ? "border-[#C8A252] shadow-[0_0_26px_rgba(200,162,82,0.34)]"
            : addedQty > 0
            ? isLight
              ? "border-[#9A7832] shadow-[0_10px_28px_rgba(154,120,50,0.2)]"
              : "border-[#C8A252]/65 shadow-[0_12px_32px_rgba(0,0,0,0.65)]"
            : isLight
            ? "border-stone-200/95 bg-white shadow-sm"
            : "border-white/[0.09] bg-[#141312] shadow-[0_10px_26px_rgba(0,0,0,0.45)]"
        )}
      >
        <div
          className={cn(
            "transition-transform duration-500 ease-out",
            pressing ? "scale-[1.05]" : "group-hover:scale-[1.03]"
          )}
        >
          <ProductVisual item={item} variant="grid" />
        </div>

        {/* Champagne Signature Badge */}
        {badge && (
          <span
            className={cn(
              "absolute top-2.5 left-2.5 z-20 px-2.5 py-0.5 rounded-full text-[10px] font-bold tracking-wider uppercase border transition-all duration-300",
              isLight
                ? "bg-[#FAF7F2]/95 border-[#C8A252]/40 text-[#7C5E22] shadow-sm"
                : "bg-[#0D0C0B]/88 border-[#C8A252]/35 text-[#E3C888]"
            )}
          >
            {badge}
          </span>
        )}

        {/* Obsidian & Gold Selected Counter Pill with Spring Pop */}
        <span
          dir="ltr"
          style={{
            transform:
              addedQty > 0
                ? justAddedPulse
                  ? "translate3d(0, 0, 0) scale(1.16)"
                  : "translate3d(0, 0, 0) scale(1)"
                : "translate3d(0, 8px, 0) scale(0.7)",
            opacity: addedQty > 0 ? 1 : 0,
            transition:
              "transform 340ms cubic-bezier(0.22, 1.35, 0.36, 1), opacity 200ms ease"
          }}
          className={cn(
            "absolute bottom-2.5 right-2.5 z-20 px-2.5 py-1 rounded-full text-xs font-extrabold flex items-center gap-1 border shadow-lg tabular-nums pointer-events-none",
            isLight
              ? "bg-stone-900 text-[#F5E6C4] border-[#C8A252]/50"
              : "bg-[#0D0C0B]/95 text-[#F5E6C4] border-[#C8A252]/55"
          )}
        >
          <span className="text-[#C8A252]">✓</span>
          <span>×{addedQty}</span>
        </span>
      </div>

      {/* Title + Bespoke Obsidian & Champagne Price Plaque */}
      <div className="mt-3 px-0.5 w-full">
        <div className="flex items-center justify-between gap-2">
          <h3
            className={cn(
              "text-[15px] font-bold leading-snug tracking-tight truncate transition-opacity duration-200",
              isLight ? "text-stone-900" : "text-[#F5F1E8]"
            )}
          >
            {title}
          </h3>

          <span
            dir="ltr"
            style={{
              boxShadow: isLight
                ? "inset 0 1px 0 rgba(255,255,255,0.9), 0 2px 8px rgba(28,25,23,0.06)"
                : "inset 0 1px 0 rgba(245,222,175,0.16), 0 4px 12px rgba(0,0,0,0.45)"
            }}
            className={cn(
              "shrink-0 px-2.5 py-1 rounded-lg border text-xs font-extrabold tabular-nums tracking-wide",
              isLight
                ? "bg-gradient-to-b from-[#FFFDF9] to-[#F3ECE0] border-[#C8A252]/45 text-[#7A5B1E]"
                : "bg-gradient-to-b from-[#1E1B17] to-[#110F0D] border-[#C8A252]/38 text-[#E8CFA0]"
            )}
          >
            <PriceFlow value={price} suffix={currency} />
          </span>
        </div>

        {subtitle && (
          <p
            className={cn(
              "font-luxury text-[13px] mt-1 truncate",
              isLight ? "text-stone-500" : "text-[#8E867B]"
            )}
          >
            {subtitle}
          </p>
        )}
      </div>
    </button>
  );
}