import React, { useState, useEffect, useRef } from "react";
import { cn } from "../utils/cn";
import {
  UI_TEXT,
  CATEGORY_TRANSLATIONS,
  getLocalizedItemName,
  getLocalizedItemSubtitle
} from "../data/translations";
import ProductVisual from "./ProductVisual";
import PriceFlow from "./PriceFlow";
import DynamicText from "./DynamicText";

const ORDER_CTA_I18N = {
  ar: "اطلب الآن",
  fr: "Commander",
  en: "Order",
  it: "Ordina"
};

export default function NouveautesDiapo({
  items = [],
  lang = "ar",
  isLight = false,
  onSelect
}) {
  const [activeIndex, setActiveIndex] = useState(0);
  const cardRef = useRef(null);
  const t = UI_TEXT[lang] || UI_TEXT.ar;
  const isRtl = lang === "ar";

  useEffect(() => {
    if (items.length <= 1) return;
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") {
        setActiveIndex((prev) => (prev + 1) % items.length);
      }
    }, 4500);
    return () => clearInterval(timer);
  }, [items.length]);

  if (!items || items.length === 0) return null;

  const currentItem = items[activeIndex % items.length];
  const title = getLocalizedItemName(currentItem, lang);
  const subtitle = getLocalizedItemSubtitle(currentItem, lang);
  const categoryLabel =
    CATEGORY_TRANSLATIONS[currentItem.category]?.[lang] || currentItem.category;

  const handleCardClick = () => {
    const rect = cardRef.current?.getBoundingClientRect() || null;
    onSelect?.(currentItem, rect);
  };

  return (
    <section className="mb-7">
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-sm font-extrabold tracking-wide flex items-center gap-2">
          <span className="w-1.5 h-1.5 rounded-full bg-[#C8A252]" />
          <span>{t.featuredTitle}</span>
        </h2>

        <span
          dir="ltr"
          className={cn(
            "text-xs font-semibold tabular-nums",
            isLight ? "text-stone-500" : "text-[#8E867B]"
          )}
        >
          {(activeIndex % items.length) + 1} / {items.length}
        </span>
      </div>

      <div
        ref={cardRef}
        onClick={handleCardClick}
        className={cn(
          "relative w-full h-56 rounded-3xl overflow-hidden border cursor-pointer group active:scale-[0.985] transition-transform duration-300",
          isLight
            ? "border-stone-300 bg-stone-900 shadow-lg"
            : "border-white/[0.12] bg-[#141312] shadow-[0_18px_40px_rgba(0,0,0,0.65)]"
        )}
      >
        <div className="absolute inset-0 transition-transform duration-700 ease-out group-hover:scale-105">
          <ProductVisual item={currentItem} variant="hero" />
        </div>

        <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/45 to-black/20 pointer-events-none" />

        {items.length > 1 && (
          <div
            dir="ltr"
            className="absolute top-3 inset-x-4 z-20 flex items-center gap-1.5"
          >
            {items.map((entry, idx) => {
              const active = idx === activeIndex % items.length;
              return (
                <button
                  key={entry.id || idx}
                  type="button"
                  aria-label={`Slide ${idx + 1}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    setActiveIndex(idx);
                  }}
                  className="h-1 flex-1 rounded-full bg-white/25 overflow-hidden"
                >
                  <div
                    className={cn(
                      "h-full rounded-full transition-all duration-500",
                      active ? "w-full bg-[#F5F1E8]" : "w-0 bg-transparent"
                    )}
                  />
                </button>
              );
            })}
          </div>
        )}

        <div
          dir={isRtl ? "rtl" : "ltr"}
          className="absolute inset-x-0 bottom-0 z-20 p-4 pb-5 flex items-end justify-between gap-3"
        >
          <div className="min-w-0 flex-1">
            {categoryLabel && (
              <span className="inline-block mb-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-black/55 border border-white/15 text-[#E5DEC9] backdrop-blur-md">
                {categoryLabel}
              </span>
            )}

            <h3 className="text-xl font-extrabold text-[#F5F1E8] leading-snug truncate">
              <DynamicText text={title} />
            </h3>

            {subtitle && (
              <p className="font-luxury text-sm text-[#B8B0A4] mt-0.5 truncate">
                {subtitle}
              </p>
            )}
          </div>

          <div className="shrink-0 flex flex-col items-end gap-1.5">
            <span className="text-base font-extrabold text-[#F5F1E8] tabular-nums drop-shadow">
              <PriceFlow value={currentItem.price} suffix={t.currency} />
            </span>
            <span className="px-3.5 py-1.5 rounded-full bg-[#F5F1E8] text-[#09090A] text-xs font-extrabold shadow-md">
              {ORDER_CTA_I18N[lang] || ORDER_CTA_I18N.ar}
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}