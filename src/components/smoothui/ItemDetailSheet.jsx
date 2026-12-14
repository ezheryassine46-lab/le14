import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import NumberFlow from "@number-flow/react";
import {
  UI_TEXT,
  getLocalizedItemName,
  getLocalizedItemSubtitle
} from "../../data/translations";
import { resolveItemImage } from "../DishTabBar";
import { APPLE_SPRING, TACTILE_SPRING } from "../motion/CafeMotionSystem";
import { cn } from "../../utils/cn";

const ADD_BTN_COPY = {
  ar: "أضف إلى الصحن",
  fr: "Ajouter au plateau",
  en: "Add to Dish",
  it: "Aggiungi al piatto"
};

export default function ItemDetailSheet({
  item,
  lang = "ar",
  isLight = false,
  disabled = false,
  onClose,
  onAdd
}) {
  const t = UI_TEXT[lang] || UI_TEXT.ar;
  const isRtl = lang === "ar";
  const [zoom, setZoom] = useState(false);
  useEffect(() => { setZoom(false); }, [item]);
  useEffect(() => {
    if (!zoom) return;
    const close = (e) => { if (e.key === "Escape") setZoom(false); };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [zoom]);

  return (
    <AnimatePresence>
      {item && (
        <>
          <motion.div
            key="detail-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={onClose}
            className="fixed inset-0 z-[90] bg-black/70 backdrop-blur-sm"
          />

          <div
            dir={isRtl ? "rtl" : "ltr"}
            className="fixed inset-x-0 bottom-4 z-[95] px-4 flex justify-center pointer-events-none"
          >
            <motion.div
              key="detail-card"
              initial={{ opacity: 0, y: 40, scale: 0.94 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 30, scale: 0.95 }}
              transition={APPLE_SPRING}
              className={cn(
                "pointer-events-auto relative w-full max-w-[390px] max-h-[85dvh] overflow-y-auto rounded-[28px] border shadow-[0_24px_60px_rgba(0,0,0,0.85)]",
                isLight
                  ? "bg-[#FAF6EE] border-stone-300 text-stone-900"
                  : "bg-[#15110E] border-white/25 text-[#F5F1E8]"
              )}
            >
              <div className="relative w-full h-56 bg-[#1F1711] overflow-hidden">
                {resolveItemImage(item) && (
                  <button type="button" className="block w-full h-full cursor-zoom-in" onClick={() => setZoom(true)} aria-label={getLocalizedItemName(item, lang)}>
                    <img src={resolveItemImage(item)} alt={getLocalizedItemName(item, lang)} className="w-full h-full object-contain" />
                  </button>
                )}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#15110E] via-transparent to-black/30"
                />

                <motion.button
                  type="button"
                  aria-label="Close"
                  whileTap={{ scale: 0.88 }}
                  transition={TACTILE_SPRING}
                  onClick={onClose}
                  className="absolute top-3 end-3 w-9 h-9 rounded-full bg-black/65 border border-white/15 text-white flex items-center justify-center text-sm font-bold backdrop-blur-md"
                >
                  ✕
                </motion.button>
              </div>

              <AnimatePresence>
                {zoom && <motion.button type="button" aria-label="Close photo" onClick={() => setZoom(false)} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 z-50 bg-black flex items-center justify-center cursor-zoom-out">
                  <motion.img initial={{ scale: 0.9 }} animate={{ scale: 1 }} exit={{ scale: 0.9 }} transition={APPLE_SPRING} src={resolveItemImage(item)} alt={getLocalizedItemName(item, lang)} className="w-full h-full object-contain" />
                </motion.button>}
              </AnimatePresence>
              <div className="p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="text-lg font-extrabold leading-snug">
                      {getLocalizedItemName(item, lang)}
                    </h3>
                    {getLocalizedItemSubtitle(item, lang) && (
                      <p
                        className={cn(
                          "text-xs mt-0.5",
                          isLight ? "text-stone-600" : "text-[#C9B99F]"
                        )}
                      >
                        {getLocalizedItemSubtitle(item, lang)}
                      </p>
                    )}
                  </div>

                  <span className="px-3 py-1 rounded-xl bg-[#D7B363]/20 border border-white/25 text-sm font-extrabold text-[#F5F2EB] shrink-0 tabular-nums">
                    <NumberFlow
                      value={Number(item.price) || 0}
                      suffix={` ${t.currency}`}
                    />
                  </span>
                </div>

                {item.description && (
                  <p
                    className={cn(
                      "text-xs leading-relaxed mt-3",
                      isLight ? "text-stone-700" : "text-[#CFC3B0]"
                    )}
                  >
                    {item.description}
                  </p>
                )}

                <motion.button
                  type="button"
                  disabled={disabled}
                  whileTap={{ scale: 0.96 }}
                  transition={TACTILE_SPRING}
                  onClick={(e) => {
                    onAdd?.(item, e);
                    onClose?.();
                  }}
                  className="mt-5 w-full py-3.5 rounded-2xl bg-gradient-to-b from-[#E8C574] to-[#C2933E] text-[#231409] font-extrabold text-sm shadow-[0_10px_24px_rgba(200,162,82,0.35)] disabled:opacity-50"
                >
                  {ADD_BTN_COPY[lang] || ADD_BTN_COPY.ar}
                </motion.button>
              </div>
            </motion.div>
          </div>
        </>
      )}
    </AnimatePresence>
  );
}
