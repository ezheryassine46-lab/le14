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
  interval = 3400,
  onSelect,
  onLongPress
}) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const longPressTimer = useRef(null);
  const longPressTriggered = useRef(false);
  const startPos = useRef({ x: 0, y: 0 });
  const stageStartPos = useRef({ x: 0, y: 0 });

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

  const goNext = () => setActiveIndex((prev) => (prev + 1) % count);
  const goPrev = () => setActiveIndex((prev) => (prev - 1 + count) % count);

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

  const handleCardPointerUp = (e, item, idx, isCenter) => {
    if (longPressTimer.current) {
      clearTimeout(longPressTimer.current);
      longPressTimer.current = null;
    }
    setTimeout(() => setPaused(false), 1400);

    const endX = e?.clientX ?? startPos.current.x;
    const endY = e?.clientY ?? startPos.current.y;
    const dx = endX - startPos.current.x;
    const dy = endY - startPos.current.y;

    // Horizontal swipe gesture
    if (Math.abs(dx) > 34 && Math.abs(dx) > Math.abs(dy)) {
      if (dx < 0) goNext();
      else goPrev();
      return;
    }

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
    <section className="mb-5 select-none [-webkit-touch-callout:none]">
      <div className="px-4 flex items-center justify-between mb-2">
        <div>
          <h2 className="text-[15px] font-extrabold tracking-tight">
            {t.featuredTitle}
          </h2>
          <p
            className={cn(
              "text-[11px]",
              isLight ? "text-stone-500" : "text-[#9C9386]"
            )}
          >
            {DEMANDED_SUBTITLE[lang] || DEMANDED_SUBTITLE.ar}
          </p>
        </div>

        <span
          dir="ltr"
          className={cn(
            "px-2.5 py-0.5 rounded-full text-[11px] font-bold tabular-nums border",
            isLight
              ? "bg-white/70 border-stone-300 text-stone-700"
              : "bg-white/[0.06] border-white/15 text-[#D9C39E]"
          )}
        >
          {(activeIndex % count) + 1} / {count}
        </span>
      </div>

      <div
        dir="ltr"
        onPointerDown={(e) => {
          stageStartPos.current = { x: e.clientX, y: e.clientY };
        }}
        onPointerUp={(e) => {
          const dx = e.clientX - stageStartPos.current.x;
          const dy = e.clientY - stageStartPos.current.y;
          if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) {
            if (dx < 0) goNext();
            else goPrev();
          }
        }}
        className="relative h-[268px] w-full flex items-center justify-center overflow-hidden touch-pan-y"
      >
        {items.map((item, idx) => {
          const offset = getRelativeOffset(idx);
          if (Math.abs(offset) > 2) return null;

          const isCenter = offset === 0;
          const translateX = offset * 126;
          const translateY = Math.abs(offset) * 12;
          const scale = isCenter ? 1 : Math.abs(offset) === 1 ? 0.83 : 0.68;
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
              onPointerUp={(e) => handleCardPointerUp(e, item, idx, isCenter)}
              onPointerCancel={() => {
                if (longPressTimer.current) clearTimeout(longPressTimer.current);
                setPaused(false);
              }}
              onContextMenu={(e) => e.preventDefault()}
              style={{
                transform: `translate3d(${translateX}px, ${translateY}px, 0) scale(${scale}) rotate(${rotate}deg)`,
                opacity,
                zIndex,
                boxShadow: isCenter
                  ? "0 24px 48px rgba(0,0,0,0.82), inset 0 1.5px 1px rgba(255,255,255,0.45)"
                  : "0 16px 34px rgba(0,0,0,0.65)",
                transition:
                  "transform 500ms cubic-bezier(0.22, 1.12, 0.36, 1), opacity 360ms ease",
                willChange: "transform, opacity"
              }}
              className={cn(
                "absolute w-[204px] h-[252px] rounded-[26px] overflow-hidden border cursor-pointer select-none [-webkit-touch-callout:none]",
                isCenter
                  ? "border-[#C8A252]/75 ring-1 ring-[#C8A252]/30"
                  : isLight
                  ? "border-stone-300"
                  : "border-white/15"
              )}
            >
              <div className="absolute inset-0 pointer-events-none">
                <ProductVisual item={item} variant="hero" />
              </div>

              <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/38 to-black/15 pointer-events-none" />

              <div className="absolute top-2.5 inset-x-2.5 flex items-center justify-between gap-1 pointer-events-none">
                <span className="px-2.5 py-0.5 rounded-full text-[9.5px] font-bold bg-black/60 border border-white/20 text-[#E8CFA0] backdrop-blur-md truncate">
                  {catLabel}
                </span>
              </div>

              <div
                dir={lang === "ar" ? "rtl" : "ltr"}
                className="absolute inset-x-0 bottom-0 p-3 text-start pointer-events-none"
              >
                <p className="text-[13.5px] font-extrabold text-[#F5F1E8] leading-snug truncate">
                  {title}
                </p>
                {subtitle && (
                  <p className="font-luxury text-[10.5px] text-[#C5BEB2] leading-tight truncate mt-0.5">
                    {subtitle}
                  </p>
                )}

                <div className="mt-2 flex items-center justify-between gap-1.5">
                  <span
                    dir="ltr"
                    className="px-2.5 py-1 rounded-lg bg-[#14120F]/95 border border-[#C8A252]/50 text-[#E8CFA0] text-xs font-extrabold tabular-nums"
                  >
                    <PriceFlow value={item.price} suffix={t.currency} />
                  </span>

                  {isCenter && (
                    <span className="w-6 h-6 rounded-lg bg-white/18 border border-white/30 text-[#F5F1E8] font-extrabold text-sm flex items-center justify-center backdrop-blur-md shrink-0">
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
        <div dir="ltr" className="flex items-center justify-center gap-1.5 mt-1.5">
          {items.map((entry, idx) => {
            const active = idx === activeIndex % count;
            return (
              <button
                key={entry.id || idx}
                type="button"
                aria-label={`Featured ${idx + 1}`}
                onClick={() => setActiveIndex(idx)}
                className={cn(
                  "h-[3.5px] rounded-full transition-all duration-300",
                  active
                    ? "w-5 bg-[#C8A252]"
                    : isLight
                    ? "w-1.5 bg-stone-300"
                    : "w-1.5 bg-white/25"
                )}
              />
            );
          })}
        </div>
      )}
    </section>
  );
}