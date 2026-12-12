import React, { useState, useEffect, useLayoutEffect, useRef } from "react";
import { cn } from "../utils/cn";
import { UI_TEXT, getLocalizedItemName } from "../data/translations";
import { playAddItem } from "../utils/soundEffects";

const SUGAR_STEPS = [0.5, 1, 1.5, 2];

function SugarCube3D({ half = false, index = 0, isLight = false }) {
  const cubeRef = useRef(null);

  useEffect(() => {
    const el = cubeRef.current;
    if (!el || typeof el.animate !== "function") return;
    el.animate(
      [
        {
          opacity: 0,
          transform: "translateY(-28px) scale(0.75) rotate(-6deg)"
        },
        {
          opacity: 1,
          transform: "translateY(3px) scale(1.04) rotate(2deg)",
          offset: 0.65
        },
        {
          opacity: 1,
          transform: "translateY(0px) scale(1) rotate(0deg)"
        }
      ],
      {
        duration: 420,
        delay: index * 70,
        easing: "cubic-bezier(0.22, 1, 0.36, 1)",
        fill: "both"
      }
    );
  }, [half, index]);

  return (
    <div
      ref={cubeRef}
      className={cn(
        "relative flex items-center justify-center transition-transform",
        half ? "w-14 h-16" : "w-20 h-20"
      )}
    >
      <svg
        viewBox={half ? "0 0 80 100" : "0 0 110 100"}
        className="w-full h-full drop-shadow-[0_12px_18px_rgba(0,0,0,0.45)]"
      >
        <defs>
          <linearGradient id={`topFace-${index}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="100%" stopColor="#F1EFEA" />
          </linearGradient>
          <linearGradient id={`leftFace-${index}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#EAE6DF" />
            <stop offset="100%" stopColor="#D8D2C7" />
          </linearGradient>
          <linearGradient id={`rightFace-${index}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#DCD6CC" />
            <stop offset="100%" stopColor="#C4BDB0" />
          </linearGradient>
        </defs>

        {half ? (
          <g>
            <polygon
              points="40,12 68,26 40,40 12,26"
              fill={`url(#topFace-${index})`}
              stroke={isLight ? "#D6D3D1" : "#FFFFFF"}
              strokeWidth="0.8"
            />
            <polygon
              points="12,26 40,40 40,84 12,70"
              fill={`url(#leftFace-${index})`}
            />
            <polygon
              points="68,26 40,40 40,84 68,70"
              fill={`url(#rightFace-${index})`}
            />
            <circle cx="32" cy="24" r="1.3" fill="#FFFFFF" opacity="0.9" />
            <circle cx="48" cy="27" r="1.1" fill="#FFFFFF" opacity="0.85" />
            <circle cx="25" cy="48" r="1.2" fill="#FFFFFF" opacity="0.6" />
          </g>
        ) : (
          <g>
            <polygon
              points="55,10 98,30 55,50 12,30"
              fill={`url(#topFace-${index})`}
              stroke={isLight ? "#D6D3D1" : "#FFFFFF"}
              strokeWidth="0.9"
            />
            <polygon
              points="12,30 55,50 55,92 12,72"
              fill={`url(#leftFace-${index})`}
            />
            <polygon
              points="98,30 55,50 55,92 98,72"
              fill={`url(#rightFace-${index})`}
            />
            <circle cx="45" cy="26" r="1.5" fill="#FFFFFF" opacity="0.95" />
            <circle cx="66" cy="31" r="1.3" fill="#FFFFFF" opacity="0.9" />
            <circle cx="54" cy="37" r="1.2" fill="#FFFFFF" opacity="0.85" />
            <circle cx="32" cy="54" r="1.3" fill="#FFFFFF" opacity="0.65" />
            <circle cx="74" cy="56" r="1.2" fill="#FFFFFF" opacity="0.55" />
          </g>
        )}
      </svg>
    </div>
  );
}

export default function EspressoSugarModal({
  item,
  originRect = null,
  lang = "ar",
  isLight = false,
  onClose,
  onConfirmEspresso
}) {
  const [sugarAmount, setSugarAmount] = useState(1);
  const [closing, setClosing] = useState(false);
  const cardRef = useRef(null);
  const backdropRef = useRef(null);

  // FLIP Morph: Expand directly from the tapped Espresso card's coordinates
  useLayoutEffect(() => {
    if (!item) return;
    setSugarAmount(1);
    setClosing(false);

    const card = cardRef.current;
    const backdrop = backdropRef.current;
    if (!card || typeof card.animate !== "function") return;

    if (backdrop && typeof backdrop.animate === "function") {
      backdrop.animate([{ opacity: 0 }, { opacity: 1 }], {
        duration: 280,
        easing: "ease-out",
        fill: "forwards"
      });
    }

    if (originRect) {
      const target = card.getBoundingClientRect();
      const dx = originRect.left - target.left;
      const dy = originRect.top - target.top;
      const sx = Math.max(0.25, originRect.width / Math.max(1, target.width));
      const sy = Math.max(0.25, originRect.height / Math.max(1, target.height));

      card.style.transformOrigin = "top left";
      card.animate(
        [
          {
            transform: `translate3d(${dx}px, ${dy}px, 0) scale(${sx}, ${sy})`,
            borderRadius: "16px",
            opacity: 0.85
          },
          {
            transform: "translate3d(0, 0, 0) scale(1, 1)",
            borderRadius: "24px",
            opacity: 1
          }
        ],
        {
          duration: 440,
          easing: "cubic-bezier(0.22, 1.12, 0.36, 1)",
          fill: "forwards"
        }
      );
    } else {
      card.animate(
        [
          { opacity: 0, transform: "translateY(28px) scale(0.92)" },
          { opacity: 1, transform: "translateY(0) scale(1)" }
        ],
        {
          duration: 380,
          easing: "cubic-bezier(0.22, 1.12, 0.36, 1)",
          fill: "forwards"
        }
      );
    }
  }, [item, originRect]);

  if (!item) return null;

  const t = UI_TEXT[lang] || UI_TEXT.ar;
  const isRtl = lang === "ar";
  const displayName = getLocalizedItemName(item, lang);

  // Morph smoothly back to origin card (on cancel) or down into the "Safi" bar (on confirm)
  const animateExitAndRun = (destination, callback) => {
    if (closing) return;
    setClosing(true);

    const card = cardRef.current;
    const backdrop = backdropRef.current;

    if (backdrop && typeof backdrop.animate === "function") {
      backdrop.animate([{ opacity: 1 }, { opacity: 0 }], {
        duration: 240,
        easing: "ease-in",
        fill: "forwards"
      });
    }

    if (!card || typeof card.animate !== "function") {
      callback();
      return;
    }

    const current = card.getBoundingClientRect();

    if (destination === "cart") {
      // Visual Continuity: Shrink smoothly into the bottom "صافي" order bar
      const targetX = window.innerWidth / 2 - current.left - current.width * 0.15;
      const targetY = window.innerHeight - 44 - current.top;
      card.style.transformOrigin = "top left";
      const anim = card.animate(
        [
          {
            transform: "translate3d(0, 0, 0) scale(1, 1)",
            opacity: 1
          },
          {
            transform: `translate3d(${targetX}px, ${targetY}px, 0) scale(0.3, 0.14)`,
            opacity: 0.15
          }
        ],
        {
          duration: 320,
          easing: "cubic-bezier(0.32, 0, 0.67, 0)",
          fill: "forwards"
        }
      );
      anim.onfinish = callback;
    } else if (originRect) {
      // Return directly back into its Espresso grid card slot
      const dx = originRect.left - current.left;
      const dy = originRect.top - current.top;
      const sx = Math.max(0.25, originRect.width / Math.max(1, current.width));
      const sy = Math.max(0.25, originRect.height / Math.max(1, current.height));
      card.style.transformOrigin = "top left";
      const anim = card.animate(
        [
          {
            transform: "translate3d(0, 0, 0) scale(1, 1)",
            opacity: 1
          },
          {
            transform: `translate3d(${dx}px, ${dy}px, 0) scale(${sx}, ${sy})`,
            opacity: 0
          }
        ],
        {
          duration: 280,
          easing: "cubic-bezier(0.32, 0, 0.67, 0)",
          fill: "forwards"
        }
      );
      anim.onfinish = callback;
    } else {
      callback();
    }
  };

  const handleCycleSugar = () => {
    const idx = SUGAR_STEPS.indexOf(sugarAmount);
    const next = SUGAR_STEPS[(idx + 1) % SUGAR_STEPS.length];
    playAddItem(0.95 + next * 0.12);
    setSugarAmount(next);
  };

  const handleSelectStep = (val) => {
    playAddItem(0.95 + val * 0.12);
    setSugarAmount(val);
  };

  const handleZeroSugarImmediate = () => {
    animateExitAndRun("cart", () => onConfirmEspresso(item, 0));
  };

  const handleConfirmSelectedSugar = () => {
    animateExitAndRun("cart", () => onConfirmEspresso(item, sugarAmount));
  };

  const handleDismiss = () => {
    animateExitAndRun("origin", onClose);
  };

  const fullCubesCount = Math.floor(sugarAmount);
  const hasHalfCube = sugarAmount % 1 !== 0;

  return (
    <div
      ref={backdropRef}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md p-4"
      onClick={handleDismiss}
    >
      <div
        ref={cardRef}
        dir={isRtl ? "rtl" : "ltr"}
        onClick={(e) => e.stopPropagation()}
        className={cn(
          "w-full max-w-sm rounded-3xl border border-[#C8A252]/55 p-5 shadow-[0_28px_70px_rgba(0,0,0,0.85)] will-change-transform",
          isLight
            ? "bg-[#FAF7F2] text-stone-900"
            : "bg-[#141312] text-[#F5F1E8]"
        )}
      >
        <div className="flex items-center justify-between mb-2">
          <div>
            <span className="text-[11px] font-bold text-[#C8A252] uppercase tracking-wider">
              {displayName}
            </span>
            <h3 className="text-lg font-extrabold">{t.sugarPromptTitle}</h3>
          </div>
          <button
            type="button"
            onClick={handleDismiss}
            className="w-8 h-8 rounded-full bg-current/10 flex items-center justify-center text-xs active:scale-90"
          >
            ✕
          </button>
        </div>

        {/* Interactive Animated Sugar Cube Stage */}
        <button
          type="button"
          onClick={handleCycleSugar}
          className={cn(
            "w-full my-3 py-5 px-4 rounded-2xl border flex flex-col items-center justify-center relative overflow-hidden active:scale-[0.97] transition-transform",
            isLight
              ? "bg-stone-900 text-[#F5F1E8] border-stone-800"
              : "bg-[#09090A] text-[#F5F1E8] border-white/[0.08]"
          )}
        >
          <div className="absolute w-32 h-32 rounded-full bg-[#C8A252]/15 blur-2xl pointer-events-none" />

          <div className="relative z-10 h-24 flex items-center justify-center gap-1">
            {Array.from({ length: fullCubesCount }).map((_, idx) => (
              <SugarCube3D
                key={`full-${sugarAmount}-${idx}`}
                half={false}
                index={idx}
                isLight={isLight}
              />
            ))}
            {hasHalfCube && (
              <SugarCube3D
                key={`half-${sugarAmount}`}
                half={true}
                index={fullCubesCount}
                isLight={isLight}
              />
            )}
          </div>

          <div className="relative z-10 mt-2 flex items-center gap-2">
            <span className="text-2xl font-extrabold text-[#C8A252] tabular-nums">
              {sugarAmount}
            </span>
            <span className="text-xs font-bold text-[#9C9386]">
              {t.sugarCubeUnit}
            </span>
          </div>
        </button>

        {/* Progressive Steps: 0.5 / 1 / 1.5 / 2 */}
        <div dir="ltr" className="grid grid-cols-4 gap-2 mb-3">
          {SUGAR_STEPS.map((val) => {
            const active = sugarAmount === val;
            return (
              <button
                key={val}
                type="button"
                onClick={() => handleSelectStep(val)}
                className={cn(
                  "py-2.5 rounded-xl text-sm font-extrabold border tabular-nums transition-all active:scale-95",
                  active
                    ? "bg-[#C8A252] text-[#09090A] border-[#C8A252] shadow-md"
                    : isLight
                    ? "bg-white border-stone-200 text-stone-700 hover:border-[#C8A252]"
                    : "bg-[#09090A] border-white/[0.08] text-[#9C9386] hover:text-[#F5F1E8]"
                )}
              >
                {val}
              </button>
            );
          })}
        </div>

        {/* Confirm Chosen Sugar Amount */}
        <button
          type="button"
          onClick={handleConfirmSelectedSugar}
          className="w-full py-3.5 rounded-2xl bg-[#C8A252] text-[#09090A] font-extrabold text-sm tracking-wide active:scale-[0.98] transition-transform shadow-lg mb-2.5"
        >
          ✓ {t.confirmSugarBtn} ({sugarAmount})
        </button>

        {/* Standalone "0" Button: Instant No-Sugar Validation */}
        <button
          type="button"
          onClick={handleZeroSugarImmediate}
          className={cn(
            "w-full py-3 rounded-2xl border text-sm font-extrabold flex items-center justify-center gap-2 active:scale-[0.98] transition-all",
            isLight
              ? "bg-white border-stone-300 text-stone-900 hover:border-[#C8A252]"
              : "bg-white/[0.04] border-white/[0.14] text-[#F5F1E8] hover:border-[#C8A252]"
          )}
        >
          <span className="w-6 h-6 rounded-full bg-[#C8A252]/20 text-[#C8A252] font-extrabold text-xs flex items-center justify-center tabular-nums">
            0
          </span>
          <span>{t.zeroSugarInstantBtn}</span>
        </button>
      </div>
    </div>
  );
}