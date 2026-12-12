import React, { useRef, useState } from "react";
import { cn } from "../../utils/cn";

export default function GlassCard({
  children,
  className = "",
  radius = 24,
  isLight = false,
  interactive = true
}) {
  const cardRef = useRef(null);
  const [spot, setSpot] = useState({ x: 50, y: 0, active: false });

  const handlePointerMove = (e) => {
    if (!interactive || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 100;
    const y = ((e.clientY - rect.top) / Math.max(1, rect.height)) * 100;
    setSpot({ x, y, active: true });
  };

  return (
    <div
      ref={cardRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={() => setSpot((s) => ({ ...s, active: false }))}
      style={{
        borderRadius: `${radius}px`,
        boxShadow: isLight
          ? "inset 0 1px 0 rgba(255,255,255,0.95), inset 0 -1px 0 rgba(200,162,82,0.18), 0 14px 34px rgba(28,25,23,0.08)"
          : "inset 0 1px 0 rgba(255,255,255,0.16), inset 0 -1px 0 rgba(200,162,82,0.16), 0 18px 42px rgba(0,0,0,0.68)"
      }}
      className={cn(
        "relative overflow-hidden border transition-colors duration-300",
        isLight
          ? "bg-[#FAF7F2]/88 border-stone-300/85 backdrop-blur-xl"
          : "bg-[#131210]/86 border-white/[0.12] backdrop-blur-xl",
        className
      )}
    >
      {/* Top Specular Rim Refraction Line */}
      <div
        aria-hidden="true"
        style={{
          background: isLight
            ? "linear-gradient(90deg, transparent 5%, rgba(255,255,255,0.9) 35%, rgba(200,162,82,0.45) 50%, rgba(255,255,255,0.9) 65%, transparent 95%)"
            : "linear-gradient(90deg, transparent 5%, rgba(255,255,255,0.28) 35%, rgba(232,207,160,0.45) 50%, rgba(255,255,255,0.28) 65%, transparent 95%)"
        }}
        className="pointer-events-none absolute inset-x-0 top-0 h-[1px]"
      />

      {/* Pointer Specular Sweep */}
      {interactive && (
        <div
          aria-hidden="true"
          style={{
            opacity: spot.active ? 1 : 0,
            background: `radial-gradient(240px circle at ${spot.x}% ${spot.y}%, rgba(200,162,82,0.14), transparent 70%)`,
            transition: "opacity 280ms ease"
          }}
          className="pointer-events-none absolute inset-0"
        />
      )}

      <div className="relative z-10">{children}</div>
    </div>
  );
}