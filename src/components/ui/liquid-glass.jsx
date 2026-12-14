import React from "react";
import { cn } from "../../utils/cn";

export function LiquidGlass({
  children,
  className,
  borderRadius = 24,
  isLight = false,
  style,
  ...rest
}) {
  return (
    <div
      style={{ borderRadius, ...style }}
      className={cn(
        "relative overflow-hidden backdrop-blur-xl border transition-colors duration-200",
        isLight
          ? "bg-white/80 border-stone-300/85 shadow-[0_10px_28px_rgba(25,18,10,0.08)]"
          : "bg-[#14100C]/80 border-white/25 shadow-[0_14px_34px_rgba(0,0,0,0.55)]",
        className
      )}
      {...rest}
    >
      {children}
    </div>
  );
}

export default LiquidGlass;
