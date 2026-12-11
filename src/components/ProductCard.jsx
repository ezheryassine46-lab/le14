import React from "react";
import { cn } from "../utils/cn";
import ProductVisual from "./ProductVisual";
import PriceFlow from "./PriceFlow";
import DynamicText from "./DynamicText";

export default function ProductCard({
  title,
  subtitle,
  price,
  currency = "د.م.",
  badge,
  addedQty = 0,
  addedLabel = "تمت الإضافة",
  item,
  disabled = false,
  isLight = false,
  onClick
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "group w-full flex flex-col text-start transition-transform duration-300 ease-out active:scale-[0.96] focus:outline-none",
        disabled ? "opacity-55 cursor-not-allowed" : "cursor-pointer"
      )}
    >
      {/* Clean Full-Bleed Image Container */}
      <div
        className={cn(
          "relative w-full overflow-hidden rounded-2xl border transition-all duration-300",
          addedQty > 0
            ? "border-[#C8A252] ring-1 ring-[#C8A252]/40"
            : isLight
            ? "border-stone-200 bg-white"
            : "border-white/[0.08] bg-[#141312]"
        )}
      >
        <div className="transition-transform duration-700 ease-out group-hover:scale-[1.04]">
          <ProductVisual item={item} variant="grid" />
        </div>

        {badge && addedQty === 0 && (
          <span
            className={cn(
              "absolute top-2.5 left-2.5 z-20 px-2.5 py-0.5 rounded-lg text-[11px] font-bold tracking-wide backdrop-blur-md border",
              isLight
                ? "bg-[#FAF7F2]/90 border-stone-300 text-stone-900"
                : "bg-[#09090A]/85 border-[#C8A252]/40 text-[#C8A252]"
            )}
          >
            {badge}
          </span>
        )}

        {/* Added-to-Order Live Badge */}
        {addedQty > 0 && (
          <span className="absolute bottom-2.5 inset-x-2.5 z-20 py-1 px-2.5 rounded-xl bg-[#C8A252] text-[#09090A] text-xs font-extrabold flex items-center justify-between shadow-lg">
            <span>✓ {addedLabel}</span>
            <span className="tabular-nums px-1.5 rounded bg-[#09090A]/15">
              ×{addedQty}
            </span>
          </span>
        )}
      </div>

      {/* DynamicText Title + PriceFlow */}
      <div className="mt-2.5 w-full">
        <div className="flex items-start justify-between gap-2">
          <h3
            className={cn(
              "text-base font-extrabold leading-snug transition-colors",
              isLight
                ? "text-stone-900 group-hover:text-[#9A7225]"
                : "text-[#F5F1E8] group-hover:text-[#C8A252]"
            )}
          >
            <DynamicText text={title} />
          </h3>

          <span
            className={cn(
              "shrink-0 px-2 py-0.5 rounded-lg text-sm font-extrabold border tabular-nums",
              isLight
                ? "bg-[#C8A252]/15 border-[#C8A252]/40 text-[#8A641B]"
                : "bg-[#C8A252]/15 border-[#C8A252]/35 text-[#C8A252]"
            )}
          >
            <PriceFlow value={price} suffix={currency} />
          </span>
        </div>

        {subtitle && (
          <p
            className={cn(
              "font-luxury text-sm mt-0.5 truncate",
              isLight ? "text-stone-500" : "text-[#9C9386]"
            )}
          >
            {subtitle}
          </p>
        )}
      </div>
    </button>
  );
}