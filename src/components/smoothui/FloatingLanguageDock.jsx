import React, { useState, useRef, useEffect } from "react";
import { cn } from "../../utils/cn";
import { LANGUAGES } from "../../data/translations";

export default function FloatingLanguageDock({
  lang = "ar",
  isLight = false,
  onSelectLang
}) {
  const [open, setOpen] = useState(false);
  const dockRef = useRef(null);

  const currentLang =
    LANGUAGES.find((item) => item.code === lang) || LANGUAGES[0];

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e) => {
      if (dockRef.current && !dockRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener("pointerdown", handleOutside);
    return () => document.removeEventListener("pointerdown", handleOutside);
  }, [open]);

  return (
    <div
      ref={dockRef}
      dir="ltr"
      className="fixed right-2.5 top-[34%] -translate-y-1/2 z-40 select-none"
    >
      <div
        style={{
          boxShadow: isLight
            ? "0 12px 30px rgba(28, 25, 23, 0.14), inset 0 1px 0 rgba(255,255,255,0.9)"
            : "0 16px 38px rgba(0, 0, 0, 0.8), inset 0 1px 0 rgba(255, 255, 255, 0.14)"
        }}
        className={cn(
          "backdrop-blur-2xl border overflow-hidden",
          "transition-all duration-300 ease-[cubic-bezier(0.22,1.18,0.36,1)]",
          open ? "w-[104px] rounded-[22px] p-1.5" : "w-10 rounded-full p-1",
          isLight
            ? "bg-[#FAF7F2]/92 border-stone-300/90 text-stone-900"
            : "bg-[#11100E]/92 border-[#C8A252]/40 text-[#F5F1E8]"
        )}
      >
        {!open ? (
          <button
            type="button"
            aria-label="Change Language"
            onClick={() => setOpen(true)}
            className="w-8 py-2.5 flex flex-col items-center justify-center gap-1.5 active:scale-90 transition-transform"
          >
            <span className="w-1.5 h-1.5 rounded-full bg-[#C8A252]" />
            <span className="text-[11px] font-extrabold tracking-tight leading-none">
              {currentLang.label}
            </span>
          </button>
        ) : (
          <div className="flex flex-col gap-1">
            {LANGUAGES.map((item) => {
              const active = item.code === lang;
              return (
                <button
                  key={item.code}
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    onSelectLang?.(item.code);
                  }}
                  className={cn(
                    "w-full px-2.5 py-2 rounded-2xl text-xs font-extrabold flex items-center justify-between transition-all duration-200 active:scale-95",
                    active
                      ? "bg-gradient-to-b from-[#D7B363] to-[#B8903D] text-[#09090A] shadow-sm"
                      : isLight
                      ? "text-stone-600 hover:bg-stone-200/60"
                      : "text-[#B8B0A4] hover:bg-white/[0.06]"
                  )}
                >
                  <span>{item.label}</span>
                  {active && <span className="text-[10px]">✓</span>}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}