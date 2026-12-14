import React from "react";
import { cn } from "../../utils/cn";

export function GlassCardLite({
  children,
  className,
  blur = 10,
  refraction = 0,
  interactive = false,
  specular = false,
  radius = 28,
  rimWidth = 1,
  shadow = false,
  isLight = false,
  disableBlur = false,
  style,
  ...rest
}) {
  const isLite =
    typeof document !== "undefined" &&
    document.documentElement.dataset.perfTier === "lite";

  const useBlur = blur > 0 && !disableBlur && !isLite;

  const surfaceBg = isLight
    ? useBlur
      ? "rgba(250, 248, 244, 0.90)"
      : "rgba(250, 248, 244, 0.98)"
    : useBlur
    ? "rgba(20, 19, 17, 0.86)"
    : "rgba(20, 19, 17, 0.97)";

  return (
    <div
      data-refraction={refraction}
      data-interactive={interactive}
      data-specular={specular}
      style={{
        borderRadius: radius,
        backgroundColor: surfaceBg,
        backdropFilter: useBlur ? `blur(${blur}px) saturate(120%)` : "none",
        WebkitBackdropFilter: useBlur
          ? `blur(${blur}px) saturate(120%)`
          : "none",
        border:
          rimWidth > 0
            ? isLight
              ? "1px solid rgba(24, 22, 19, 0.12)"
              : "1px solid rgba(255, 255, 255, 0.10)"
            : "none",
        boxShadow: shadow
          ? "0 16px 36px rgba(0, 0, 0, 0.45)"
          : "0 8px 24px rgba(0, 0, 0, 0.32)",
        ...style
      }}
      className={cn("relative overflow-hidden", className)}
      {...rest}
    >
      {children}
    </div>
  );
}

export default GlassCardLite;
