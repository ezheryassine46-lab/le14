import React, { useRef, useState, useEffect, useCallback, memo } from "react";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";
import { resolveItemImage } from "../../DishTabBar";
import { RollingNumber } from "../../ui/RollingNumber";
import { cn } from "../../../utils/cn";

const OVERLAY_SPRING = {
  type: "spring",
  stiffness: 340,
  damping: 26
};

const ADDED_LABEL = {
  ar: "تمت الإضافة",
  fr: "Ajouté",
  en: "Added",
  it: "Aggiunto"
};

function CheckIcon() {
  return (
    <svg
      aria-hidden="true"
      className="h-5 w-5 shrink-0"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.6}
      viewBox="0 0 24 24"
    >
      <path d="M5 13l4 4L19 7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function ProductCardInner({
  item,
  title,
  subtitle,
  price,
  currency = "DH",
  lang = "ar",
  badge = null,
  addedQty = 0,
  disabled = false,
  isLight = false,
  onSelect,
  onLongPress
}) {
  const shouldReduceMotion = useReducedMotion();
  const [imgLoaded, setImgLoaded] = useState(false);
  const [isAdded, setIsAdded] = useState(false);

  const addedTimerRef = useRef(null);
  const longPressTimerRef = useRef(null);
  const lastClickTsRef = useRef(0);
  const longPressedRef = useRef(false);
  const startPosRef = useRef({ x: 0, y: 0 });

  const imgSrc = resolveItemImage(item);

  useEffect(() => {
    return () => {
      if (addedTimerRef.current) clearTimeout(addedTimerRef.current);
      if (longPressTimerRef.current) clearTimeout(longPressTimerRef.current);
    };
  }, []);

  const clearLongPress = useCallback(() => {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  }, []);

  const triggerSingleAdd = useCallback(() => {
    if (disabled) return;
    const now = Date.now();
    if (now - lastClickTsRef.current < 220) return;
    lastClickTsRef.current = now;

    onSelect?.(item);

    setIsAdded(true);
    if (addedTimerRef.current) clearTimeout(addedTimerRef.current);
    addedTimerRef.current = setTimeout(() => {
      setIsAdded(false);
    }, 750);
  }, [disabled, item, onSelect]);

  return (
    <motion.article
      aria-label={`${title} - ${price} ${currency}`}
      style={{ touchAction: "pan-y" }}
      whileTap={shouldReduceMotion || disabled ? undefined : { scale: 0.97 }}
      transition={OVERLAY_SPRING}
      onPointerDown={(e) => {
        if (disabled) return;
        longPressedRef.current = false;
        startPosRef.current = { x: e.clientX, y: e.clientY };
        clearLongPress();
        longPressTimerRef.current = setTimeout(() => {
          longPressedRef.current = true;
          onLongPress?.(item);
        }, 480);
      }}
      onPointerMove={(e) => {
        const dx = Math.abs(e.clientX - startPosRef.current.x);
        const dy = Math.abs(e.clientY - startPosRef.current.y);
        if (dx > 10 || dy > 10) {
          clearLongPress();
        }
      }}
      onPointerUp={clearLongPress}
      onPointerCancel={clearLongPress}
      onClick={() => {
        if (longPressedRef.current) {
          longPressedRef.current = false;
          return;
        }
        triggerSingleAdd();
      }}
      className={cn(
        "group relative flex w-full flex-col bg-transparent select-none cursor-pointer",
        disabled && "opacity-55 pointer-events-none"
      )}
    >
      {/* Full Rounded Image Zone (Transforms completely into Added overlay on tap) */}
      <div
        className={cn(
          "relative aspect-[4/4.3] w-full overflow-hidden rounded-[22px] border transition-colors duration-200",
          isLight
            ? "bg-stone-200/70 border-stone-900/12"
            : "bg-white/[0.04] border-white/[0.12]"
        )}
      >
        {imgSrc && (
          <img
            alt={title}
            src={imgSrc}
            loading="lazy"
            decoding="async"
            draggable={false}
            onLoad={() => setImgLoaded(true)}
            className={cn(
              "h-full w-full object-cover pointer-events-none transition-transform duration-300 ease-out [@media(hover:hover)_and_(pointer:fine)]:group-hover:scale-105",
              imgLoaded ? "opacity-100" : "opacity-0",
              isAdded && !shouldReduceMotion && "scale-105"
            )}
          />
        )}

        {/* Subtle bottom vignette for depth */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-black/45 to-transparent"
        />

        {/* Top-Start Subtle Badge */}
        {badge && (
          <span
            role="status"
            className="absolute top-2.5 start-2.5 z-10 rounded-full bg-[#11100E]/70 backdrop-blur-md border border-white/15 px-2.5 py-0.5 text-[10px] font-semibold text-[#F5F2EB]"
          >
            {badge}
          </span>
        )}

        {/* Top-End White Quantity Counter Pill */}
        {addedQty > 0 && (
          <span className="absolute top-2.5 end-2.5 z-10 min-w-[26px] h-[26px] px-1.5 rounded-full bg-[#F5F2EB] text-[#11100E] text-xs font-extrabold flex items-center justify-center shadow-sm tabular-nums">
            <RollingNumber value={addedQty} />
          </span>
        )}

        {/* Full-Image SmoothUI "Added" Overlay */}
        <AnimatePresence>
          {isAdded && (
            <motion.div
              key="full-image-added"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16 }}
              className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-2 bg-[#11100E]/78 backdrop-blur-[4px] text-[#F5F2EB]"
            >
              <motion.div
                initial={
                  shouldReduceMotion
                    ? { opacity: 0 }
                    : { scale: 0.65, opacity: 0 }
                }
                animate={{ scale: 1, opacity: 1 }}
                exit={
                  shouldReduceMotion
                    ? { opacity: 0 }
                    : { scale: 0.85, opacity: 0 }
                }
                transition={OVERLAY_SPRING}
                className="flex flex-col items-center gap-1.5"
              >
                <span className="w-11 h-11 rounded-full bg-[#F5F2EB] text-[#11100E] flex items-center justify-center shadow">
                  <CheckIcon />
                </span>
                <span className="text-xs font-extrabold tracking-wide text-[#F5F2EB]">
                  {ADDED_LABEL[lang] || ADDED_LABEL.ar}
                </span>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Transparent Footer: Title/Subtitle + Crisp White Price Pill */}
      <div className="flex items-start justify-between gap-2 pt-2.5 px-0.5">
        <div className="min-w-0 flex-1">
          <h3
            className={cn(
              "line-clamp-1 font-bold text-[13px] sm:text-sm tracking-tight leading-snug",
              isLight ? "text-[#141311]" : "text-[#F5F2EB]"
            )}
          >
            {title}
          </h3>

          {subtitle && (
            <p
              className={cn(
                "line-clamp-1 text-[11px] mt-0.5",
                isLight ? "text-stone-600" : "text-[#9E988E]"
              )}
            >
              {subtitle}
            </p>
          )}
        </div>

        {/* White Price Pill */}
        <span
          className={cn(
            "shrink-0 px-2.5 py-1 rounded-xl border text-xs font-extrabold tabular-nums tracking-tight",
            isLight
              ? "border-stone-900/20 bg-stone-900/[0.04] text-[#141311]"
              : "border-white/25 bg-white/[0.04] text-[#F5F2EB]"
          )}
        >
          {Number(price) || 0} {currency}
        </span>
      </div>
    </motion.article>
  );
}

export const ProductCard = memo(ProductCardInner, (prev, next) => {
  return (
    prev.item.id === next.item.id &&
    prev.title === next.title &&
    prev.subtitle === next.subtitle &&
    prev.price === next.price &&
    prev.currency === next.currency &&
    prev.lang === next.lang &&
    prev.badge === next.badge &&
    prev.addedQty === next.addedQty &&
    prev.disabled === next.disabled &&
    prev.isLight === next.isLight &&
    prev.onSelect === next.onSelect &&
    prev.onLongPress === next.onLongPress
  );
});

export default ProductCard;
