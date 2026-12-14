import React from "react";
import { motion, useReducedMotion } from "motion/react";
import { cn } from "../../utils/cn";

export const SPRING = {
  type: "spring",
  stiffness: 500,
  damping: 38,
  mass: 0.7
};

export const APPLE_SPRING = SPRING;
export const TACTILE_SPRING = SPRING;

export function MorphingDishIcon({ isOpen = false, className }) {
  const prefersReduced = useReducedMotion();

  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.1"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <motion.g
        initial={false}
        animate={
          prefersReduced
            ? { y: 0, rotate: 0 }
            : { y: isOpen ? -2.8 : 0, rotate: isOpen ? -7 : 0 }
        }
        transition={SPRING}
        style={{ originX: "12px", originY: "15px" }}
      >
        <path d="M12 4v2" />
        <path d="M5 15a7 7 0 0 1 14 0" />
      </motion.g>
      <path d="M3 15h18" />
      <path d="M5 18.5h14" />
    </svg>
  );
}

export function AnimatedCategoryTabs({
  categories = [],
  activeId = "all",
  onSelect,
  isLight = false,
  isRtl = false
}) {
  const prefersReduced = useReducedMotion();

  if (!Array.isArray(categories) || categories.length === 0) return null;

  return (
    <div
      dir={isRtl ? "rtl" : "ltr"}
      role="tablist"
      className="flex items-center gap-2 overflow-x-auto overscroll-x-contain snap-x snap-proximity pb-3 mb-4 no-scrollbar"
    >
      {categories.map((cat) => {
        const active = cat.id === activeId;
        return (
          <button
            key={cat.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onSelect?.(cat.id)}
            className={cn(
              "relative px-3.5 py-1.5 rounded-full text-xs font-extrabold whitespace-nowrap transition-colors shrink-0 snap-start select-none",
              active
                ? "text-[#231409]"
                : isLight
                ? "bg-stone-200/80 text-stone-700 hover:bg-stone-300/80"
                : "bg-white/[0.06] text-[#D8CCB8] hover:bg-white/[0.11]"
            )}
          >
            {active && (
              <motion.span
                layoutId={prefersReduced ? undefined : "le14-category-pill"}
                transition={SPRING}
                className="absolute inset-0 rounded-full bg-gradient-to-b from-[#E8C574] to-[#C2933E] shadow-[0_4px_12px_rgba(200,162,82,0.3)]"
              />
            )}
            <span className="relative z-10">{cat.label}</span>
          </button>
        );
      })}
    </div>
  );
}
