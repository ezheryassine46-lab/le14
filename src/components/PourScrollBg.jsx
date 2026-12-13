import React, { useEffect, useRef } from "react";

const LERP = 0.065;
const MIN_H = 12;
const MAX_H = 74;

const WAVE_CREMA =
  "M0,64 C120,20 240,20 360,56 C480,92 600,92 720,56 C840,20 960,20 1080,64 L1080,120 L0,120 Z";
const WAVE_ESPRESSO =
  "M0,72 C180,30 300,96 480,60 C660,24 780,90 960,54 C1020,44 1050,50 1080,60 L1080,120 L0,120 Z";

export function PourScrollBg({ isLight = false }) {
  const rootRef = useRef(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let target = 0;
    let current = 0;
    let raf = null;

    const measure = () => {
      const doc = document.documentElement;
      const max = doc.scrollHeight - window.innerHeight;
      target = max > 0 ? Math.min(Math.max(window.scrollY / max, 0), 1) : 0;
    };

    const tick = () => {
      current = reduced ? target : current + (target - current) * LERP;
      root.style.setProperty("--pour-h", `${(MIN_H + current * (MAX_H - MIN_H)).toFixed(2)}%`);
      raf = requestAnimationFrame(tick);
    };

    measure();
    current = target;
    window.addEventListener("scroll", measure, { passive: true });
    window.addEventListener("resize", measure);
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", measure);
      window.removeEventListener("resize", measure);
    };
  }, []);

  return (
    <div ref={rootRef} className="pour-bg" aria-hidden="true">
      {/* موجة الكريما الخفيفة */}
      <div className="pour-liquid pour-liquid--crema">
        <svg viewBox="0 0 1080 120" preserveAspectRatio="none">
          <path d={WAVE_CREMA} fill={isLight ? "rgba(200, 162, 82, 0.22)" : "rgba(200, 162, 82, 0.12)"} />
        </svg>
      </div>

      {/* سائل الإسبريسو */}
      <div
        className="pour-liquid pour-liquid--espresso"
        style={{
          background: isLight
            ? "linear-gradient(180deg, rgba(138, 90, 51, 0.14) 0%, rgba(43, 26, 18, 0.26) 100%)"
            : "linear-gradient(180deg, rgba(68, 40, 22, 0.18) 0%, rgba(28, 16, 10, 0.38) 100%)"
        }}
      >
        <svg viewBox="0 0 1080 120" preserveAspectRatio="none" className="-mt-12">
          <path d={WAVE_ESPRESSO} fill={isLight ? "rgba(110, 63, 34, 0.18)" : "rgba(59, 33, 18, 0.35)"} />
        </svg>
      </div>
    </div>
  );
}

export default PourScrollBg;