import React, { useEffect, useRef } from "react";
import { cn } from "../utils/cn";

export default function PriceFlow({ value, suffix = "", className = "" }) {
  const prevRef = useRef(value);
  const numRef = useRef(null);

  useEffect(() => {
    const el = numRef.current;
    if (value !== prevRef.current && el && typeof el.animate === "function") {
      const dir = value > prevRef.current ? 1 : -1;
      el.animate(
        [
          { opacity: 0.25, transform: `translateY(${dir * 7}px)` },
          { opacity: 1, transform: "translateY(0)" }
        ],
        { duration: 320, easing: "cubic-bezier(0.22, 1, 0.36, 1)" }
      );
    }
    prevRef.current = value;
  }, [value]);

  return (
    <span
      dir="ltr"
      className={cn("inline-flex items-baseline tabular-nums", className)}
    >
      <span ref={numRef} className="inline-block">
        {value ?? 0}
      </span>
      {suffix && <span className="ml-1 text-[0.82em]">{suffix}</span>}
    </span>
  );
}