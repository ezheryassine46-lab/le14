import React, { useState, useEffect, useRef } from "react";
import { cn } from "../../utils/cn";
import {
  UI_TEXT,
  CATEGORY_TRANSLATIONS,
  getLocalizedItemName,
  getLocalizedItemSubtitle
} from "../../data/translations";
import ProductVisual from "../ProductVisual";
import PriceFlow from "../PriceFlow";

const DEMANDED_SUBTITLE = {
  ar: "الأكثر طلباً • اضغط مطولاً للتفاصيل",
  fr: "Les plus demandés • Appui long = détails",
  en: "Most Demanded • Long press for details",
  it: "Più richiesti • Tieni premuto per dettagli"
};

export default function AppleInvites({
  items = [],
  lang = "ar",
  isLight = false,
  interval = 3200,
  onSelect,
  onLongPress
}) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const longPressTimer = useRef(null);
  const longPressTriggered = useRef(false);
  const startPos = useRef({ x: 0, y: 0 });

  const t = UI_TEXT[lang] || UI_TEXT.ar;
  const count = items.length;

  useEffect(() => {
    if (count <= 1 || paused) return;
    const timer = setInterval(() => {
      if (typeof document !== "undefined" && document.visibilityState !== "visible") {
        return;
      }
      setActiveIndex((prev) => (prev + 1) % count);
    }, interval);
    return () => clearInterval(timer);
  }, [count, interval, paused]);

  if (count === 0) return null;

  const getRelativeOffset = (idx) => {
    let diff = idx - (activeIndex % count);
    if (diff > count / 2) diff -= count;
    if (diff < -count / 2) diff += count;
    return diff;
  };

  const handleCardPointerDown = (e, item, isCenter) => {
    setPaused(true);
    longPressTriggered.current = false;
    startPos.current = { x: e.clientX, y: e.clientY };

    if (isCenter && onLongPress) {
      longPressTimer.current = setTimeout(() => {
        longPressTriggered.current = true;
        onLongPress(item);
      }, 420);
    }
  };

  const handleCardPointerMove = (e) => {
    if (!longPressTimer.current) return;
    const dx = Math.abs(e.clientX - startPos.current.x);
    const dy = Math.abs(e.clientY - startPos.current.y);
    if (dx > 10 || dy > 10) {
      clearTimeout(longPressTimer.current);
      longPressTimer.current = null;
    }
  };

  const handleCardPointerUp = (item, idx, isCenter) => {
    if (longPressTimer.current) {
      clearTimeout(longPressTimer.current);
      longPressTimer.current = null;
    }
    setTimeout(() => setPaused(false), 1200);

    if (longPressTriggered.current) {
      longPressTriggered.current = false;
      return;
    }

    if (!isCenter) {
      setActiveIndex(idx);
    } else {
      onSelect?.(item);
    }
  };

  return (
    <section className="mb-4 select-none [-webkit-touch-callout:none]">
      <div className="flex items-center justify-between mb-1.5">
        <div>
          <h2 className="text-sm font-extrabold tracking-tight">
            {t.featuredTitle}
          </h2>
          <p
            className={cn(
              "text-[10px]",
              isLight ? "text-stone-500" : "text-[#8E867B]"
            )}
          >
            {DEMANDED_SUBTITLE[lang] || DEMANDED_SUBTITLE.ar}
          </p>
        </div>

        <span
          dir="ltr"
          className={cn(
            "text-[11px] font-bold tabular-nums",
            isLight ? "text-stone-500" : "text-[#9C9386]"
          )}
        >
          {(activeIndex % count) + 1} / {count}
        </span>
      </div>

      <div
        dir="ltr"
        className="relative h-[206px] w-full flex items-center justify-center overflow-hidden"
      >
        {items.map((item, idx) => {
          const offset = getRelativeOffset(idx);
          if (Math.abs(offset) > 2) return null;

          const isCenter = offset === 0;
          const translateX = offset * 98;
          const translateY = Math.abs(offset) * 10;
          const scale = isCenter ? 1 : Math.abs(offset) === 1 ? 0.84 : 0.7;
          const rotate = offset * 6;
          const opacity = isCenter ? 1 : Math.abs(offset) === 1 ? 0.72 : 0;
          const zIndex = 30 - Math.abs(offset) * 10;

          const title = getLocalizedItemName(item, lang);
          const subtitle = getLocalizedItemSubtitle(item, lang);
          const catLabel =
            CATEGORY_TRANSLATIONS[item.category]?.[lang] || item.category;

          return (
            <div
              key={item.id || idx}
              onPointerDown={(e) => handleCardPointerDown(e, item, isCenter)}
              onPointerMove={handleCardPointerMove}
              onPointerUp={() => handleCardPointerUp(item, idx, isCenter)}
              onPointerCancel={() => {
                if (longPressTimer.current) clearTimeout(longPressTimer.current);
                setPaused(false);
              }}
              onContextMenu={(e) => e.preventDefault()}
              style={{
                transform: `translate3d(${translateX}px, ${translateY}px, 0) scale(${scale}) rotate(${rotate}deg)`,
                opacity,
                zIndex,
                transition:
                  "transform 500ms cubic-bezier(0.22, 1.12, 0.36, 1), opacity 360ms ease",
                willChange: "transform, opacity"
              }}
              className={cn(
                "absolute w-[154px] h-[194px] rounded-[22px] overflow-hidden border cursor-pointer shadow-[0_18px_38px_rgba(0,0,0,0.72)] select-none [-webkit-touch-callout:none]",
                isCenter
                  ? "border-[#C8A252]/65 ring-1 ring-[#C8A252]/25"
                  : isLight
                  ? "border-stone-300"
                  : "border-white/15"
              )}
            >
              <div className="absolute inset-0 pointer-events-none">
                <ProductVisual item={item} variant="hero" />
              </div>

              <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/40 to-black/15 pointer-events-none" />

              <div className="absolute top-2 inset-x-2 flex items-center justify-between gap-1 pointer-events-none">
                <span className="px-2 py-0.5 rounded-full text-[8.5px] font-bold bg-black/65 border border-white/15 text-[#E8CFA0] backdrop-blur-md truncate">
                  {catLabel}
                </span>
              </div>

              <div
                dir={lang === "ar" ? "rtl" : "ltr"}
                className="absolute inset-x-0 bottom-0 p-2.5 text-start pointer-events-none"
              >
                <p className="text-xs font-extrabold text-[#F5F1E8] leading-snug truncate">
                  {title}
                </p>
                {subtitle && (
                  <p className="font-luxury text-[10px] text-[#C5BEB2] leading-tight truncate">
                    {subtitle}
                  </p>
                )}

                <div className="mt-1.5 flex items-center justify-between gap-1.5">
                  <span
                    dir="ltr"
                    className="px-2 py-0.5 rounded-md bg-[#14120F]/95 border border-[#C8A252]/45 text-[#E8CFA0] text-[11px] font-extrabold tabular-nums"
                  >
                    <PriceFlow value={item.price} suffix={t.currency} />
                  </span>

                  {isCenter && (
                    <span className="w-5 h-5 rounded-md bg-white/15 border border-white/25 text-[#F5F1E8] font-extrabold text-xs flex items-center justify-center backdrop-blur-md shrink-0">
                      +
                    </span>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {count > 1 && (
        <div dir="ltr" className="flex items-center justify-center gap-1 mt-1">
          {items.map((entry, idx) => {
            const active = idx === activeIndex % count;
            return (
              <button
                key={entry.id || idx}
                type="button"
                aria-label={`Featured ${idx + 1}`}
                onClick={() => setActiveIndex(idx)}
                className={cn(
                  "h-[3px] rounded-full transition-all duration-300",
                  active
                    ? "w-4 bg-[#C8A252]"
                    : isLight
                    ? "w-1 bg-stone-300"
                    : "w-1 bg-white/20"
                )}
              />
            );
          })}
        </div>
      )}
    </section>
  );
}