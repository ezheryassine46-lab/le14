import React, { useEffect, useMemo, useRef, useState, useCallback } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { cn } from "../../../utils/cn";
import { resolveItemImage } from "../../DishTabBar";
import { RollingNumber } from "../../ui/RollingNumber";
import {
  getLocalizedItemName,
  getLocalizedItemSubtitle
} from "../../../data/translations";

function wrap(min, max, v) {
  const rangeSize = max - min;
  return ((((v - min) % rangeSize) + rangeSize) % rangeSize) + min;
}

const breakpoints = {
  "2xl": 1536,
  xl: 1280,
  lg: 1024,
  md: 768,
  sm: 640
};

const DEFAULT_CARD_WIDTH = 228;
const DEFAULT_ASPECT_RATIO = 1.46;

const BASE_BADGE_FONT_SIZE = 11;
const BASE_BADGE_PADDING_X = 11;
const BASE_BADGE_PADDING_Y = 3;
const BASE_BADGE_ICON_SIZE = 13;
const BASE_TITLE_FONT_SIZE = 16;
const BASE_SUBTITLE_FONT_SIZE = 11;
const BASE_CONTENT_PADDING = 16;
const BASE_BADGE_TOP = 14;
const BASE_BADGE_LEFT = 14;
const BASE_BADGE_GAP = 6;
const BASE_LINE_HEIGHT = 1.35;
const BADGE_PADDING_Y_SCALE_FACTOR = 0.7;

const ADDED_LABEL = {
  ar: "تمت الإضافة",
  fr: "Ajouté",
  en: "Added",
  it: "Aggiunto"
};

const SECTION_HINT = {
  ar: "الأكثر طلباً • اضغط مطولاً للتفاصيل",
  fr: "Les nouveautés • Appui long pour détails",
  en: "Featured • Long press for details",
  it: "Novità • Tieni premuto per dettagli"
};

function CrownIcon({ size = 13 }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.1"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="shrink-0"
    >
      <path d="M11.562 3.266a.5.5 0 0 1 .876 0L15.39 8.87a1 1 0 0 0 1.516.294L21.183 5.5a.5.5 0 0 1 .798.519l-2.834 10.246a1 1 0 0 1-.956.734H5.81a1 1 0 0 1-.957-.734L2.02 6.02a.5.5 0 0 1 .798-.519l4.276 3.664a1 1 0 0 0 1.516-.294z" />
      <path d="M5 21h14" />
    </svg>
  );
}

function PlusIcon({ className }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M12 5v14M5 12h14" />
    </svg>
  );
}

function CheckIcon({ className }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M5 13l4 4L19 7" />
    </svg>
  );
}

function formatSize(size) {
  return typeof size === "number" ? `${size}px` : size;
}

function getInitialSize(size, defaultValue) {
  if (!size) return formatSize(defaultValue);
  if (typeof size === "number" || typeof size === "string") return formatSize(size);
  if (size.base !== undefined) return formatSize(size.base);
  return formatSize(defaultValue);
}

function getSizeForBreakpoint(size, width) {
  if (width >= breakpoints["2xl"]) return size["2xl"] ?? size.xl ?? size.lg ?? size.md ?? size.sm ?? size.base;
  if (width >= breakpoints.xl) return size.xl ?? size.lg ?? size.md ?? size.sm ?? size.base;
  if (width >= breakpoints.lg) return size.lg ?? size.md ?? size.sm ?? size.base;
  if (width >= breakpoints.md) return size.md ?? size.sm ?? size.base;
  if (width >= breakpoints.sm) return size.sm ?? size.base;
  return size.base;
}

function useResponsiveSize(size, defaultValue) {
  const [currentSize, setCurrentSize] = useState(() => getInitialSize(size, defaultValue));

  useEffect(() => {
    if (!size || typeof size === "number" || typeof size === "string") return;
    const updateSize = () => {
      const selected = getSizeForBreakpoint(size, window.innerWidth);
      if (selected !== undefined) setCurrentSize(formatSize(selected));
    };
    updateSize();
    window.addEventListener("resize", updateSize);
    return () => window.removeEventListener("resize", updateSize);
  }, [size]);

  return currentSize;
}

function parseSize(size) {
  const num = Number.parseFloat(size);
  return Number.isNaN(num) ? 0 : num;
}

function calculateHeightFromWidth(width, aspectRatio) {
  const widthNum = parseSize(width);
  if (widthNum === 0) return width;
  return `${Math.round(widthNum * aspectRatio)}px`;
}

export default function AppleInvites({
  events = [],
  items,
  interval = 3400,
  className = "",
  cardClassName = "",
  activeIndex: controlledIndex,
  onChange,
  onSelect,
  onLongPress,
  lang = "ar",
  currency = "DH",
  isRtl = false,
  isLight = false,
  getItemQty,
  cardWidth = DEFAULT_CARD_WIDTH,
  cardHeight,
  aspectRatio = DEFAULT_ASPECT_RATIO
}) {
  const list = useMemo(() => {
    const raw = Array.isArray(items) && items.length > 0 ? items : events;
    return Array.isArray(raw) ? raw : [];
  }, [items, events]);

  const shouldReduceMotion = useReducedMotion();
  const [internalPage, setInternalPage] = useState(0);
  const [direction, setDirection] = useState(0);
  const [addedId, setAddedId] = useState(null);
  const [isPaused, setIsPaused] = useState(false);

  const addedTimerRef = useRef(null);
  const longPressTimerRef = useRef(null);
  const lastClickTsRef = useRef(0);
  const longPressedRef = useRef(false);

  const isLite =
    typeof document !== "undefined" &&
    document.documentElement.dataset.perfTier === "lite";

  const responsiveWidth = useResponsiveSize(cardWidth, DEFAULT_CARD_WIDTH);
  const explicitHeight = useResponsiveSize(
    cardHeight,
    calculateHeightFromWidth(responsiveWidth, aspectRatio)
  );
  const [calculatedHeight, setCalculatedHeight] = useState(() =>
    calculateHeightFromWidth(responsiveWidth, aspectRatio)
  );

  useEffect(() => {
    if (cardHeight === undefined) {
      setCalculatedHeight(calculateHeightFromWidth(responsiveWidth, aspectRatio));
    }
  }, [responsiveWidth, aspectRatio, cardHeight]);

  useEffect(() => {
    return () => {
      if (addedTimerRef.current) clearTimeout(addedTimerRef.current);
      if (longPressTimerRef.current) clearTimeout(longPressTimerRef.current);
    };
  }, []);

  const responsiveHeight =
    cardHeight === undefined ? calculatedHeight : explicitHeight;

  const cardWidthNum = parseSize(responsiveWidth);
  const scaleFactor = cardWidthNum / DEFAULT_CARD_WIDTH;

  const badgeFontSize = Math.max(10, Math.round(BASE_BADGE_FONT_SIZE * scaleFactor));
  const badgePaddingX = Math.max(8, Math.round(BASE_BADGE_PADDING_X * scaleFactor));
  const badgePaddingY = Math.max(
    1,
    Math.round(BASE_BADGE_PADDING_Y * scaleFactor * BADGE_PADDING_Y_SCALE_FACTOR)
  );
  const badgeIconSize = Math.max(11, Math.round(BASE_BADGE_ICON_SIZE * scaleFactor));
  const titleFontSize = Math.max(14, Math.round(BASE_TITLE_FONT_SIZE * scaleFactor));
  const subtitleFontSize = Math.max(10, Math.round(BASE_SUBTITLE_FONT_SIZE * scaleFactor));
  const contentPadding = Math.max(12, Math.round(BASE_CONTENT_PADDING * scaleFactor));
  const badgeTop = Math.max(10, Math.round(BASE_BADGE_TOP * scaleFactor));
  const badgeLeft = Math.max(10, Math.round(BASE_BADGE_LEFT * scaleFactor));
  const badgeGap = Math.max(4, Math.round(BASE_BADGE_GAP * scaleFactor));

  const variants = useMemo(
    () => ({
      center: {
        opacity: 1,
        rotate: 0,
        scale: 1,
        transition: shouldReduceMotion
          ? { duration: 0 }
          : {
              damping: 30,
              duration: 0.25,
              stiffness: 300,
              type: "spring"
            },
        x: "-50%", y: "-50%",
        zIndex: 3
      },
      hidden: {
        opacity: 0,
        transition: shouldReduceMotion ? { duration: 0 } : { duration: 0.25 },
        y: "-50%",
        zIndex: 1
      },
      left: {
        opacity: 0.78,
        rotate: -12,
        scale: 0.9,
        transition: shouldReduceMotion
          ? { duration: 0 }
          : {
              damping: 30,
              duration: 0.25,
              stiffness: 300,
              type: "spring"
            },
        x: "-128%", y: "-50%",
        zIndex: 2
      },
      right: {
        opacity: 0.78,
        rotate: 12,
        scale: 0.9,
        transition: shouldReduceMotion
          ? { duration: 0 }
          : {
              damping: 30,
              duration: 0.25,
              stiffness: 300,
              type: "spring"
            },
        x: "28%", y: "-50%",
        zIndex: 2
      }
    }),
    [shouldReduceMotion]
  );

  const page = controlledIndex === undefined ? internalPage : controlledIndex;
  const setPage = useCallback(
    (val, dir) => {
      setInternalPage(val);
      setDirection(dir);
      if (list.length > 0) {
        onChange?.(wrap(0, list.length, val));
      }
    },
    [list.length, onChange]
  );

  const setPageRef = useRef(setPage);
  useEffect(() => {
    setPageRef.current = setPage;
  });

  useEffect(() => {
    if (list.length <= 1 || isPaused) return;
    const timer = setInterval(() => {
      setPageRef.current(page + 1, 1);
    }, interval);
    return () => clearInterval(timer);
  }, [page, interval, list.length, isPaused]);

  if (list.length === 0) return null;

  const activeIndex = wrap(0, list.length, page);

  const visibleEvents = [-1, 0, 1].map((offset) => ({
    item: list[wrap(0, list.length, activeIndex + offset)],
    slotOffset: offset
  }));

  const getVariant = (index) => {
    if (index === 1) return "center";
    if (index === 0) return "left";
    return "right";
  };

  const triggerAddItem = (item) => {
    const now = Date.now();
    if (now - lastClickTsRef.current < 220) return;
    lastClickTsRef.current = now;

    onSelect?.(item);
    setAddedId(item.id);
    if (addedTimerRef.current) clearTimeout(addedTimerRef.current);
    addedTimerRef.current = setTimeout(() => {
      setAddedId(null);
    }, 750);
  };

  return (
    <section
      aria-label="Featured items"
      className={cn("w-full select-none", className)}
    >
      <div
        dir="ltr"
        className="flex items-center justify-between px-1 mb-2.5 text-[11px]"
      >
        <span
          className={cn(
            "px-2.5 py-0.5 rounded-full border font-bold tabular-nums",
            isLight
              ? "border-stone-900/15 bg-stone-900/5 text-stone-800"
              : "border-white/15 bg-white/[0.04] text-[#F5F2EB]"
          )}
        >
          {activeIndex + 1} / {list.length}
        </span>

        <span
          className={cn(
            "font-medium",
            isLight ? "text-stone-600" : "text-[#9E988E]"
          )}
        >
          {SECTION_HINT[lang] || SECTION_HINT.ar}
        </span>
      </div>

      <div
        dir="ltr"
        style={{ height: `calc(${responsiveHeight} + 34px)` }}
        className="relative flex w-full items-center justify-center overflow-hidden"
      >
        <AnimatePresence custom={direction} initial={false}>
          {visibleEvents.map(({ item, slotOffset }, index) => {
            const isCenter = index === 1;
            const title = item.title || getLocalizedItemName(item, lang);
            const subtitle = item.subtitle || getLocalizedItemSubtitle(item, lang);
            const badgeText =
              item.badge ||
              item.categoryLabels?.[lang] ||
              item.categoryLabels?.ar ||
              "";
            const imgSrc = resolveItemImage(item);
            const qty = typeof getItemQty === "function" ? getItemQty(item.id) : 0;
            const isThisAdded = addedId === item.id;

            return (
              <motion.div
                key={`${item.id}_${slotOffset}`}
                animate={getVariant(index)}
                className={cn(
                  "absolute top-1/2 left-1/2 origin-center -translate-y-1/2 cursor-pointer",
                  cardClassName
                )}
                custom={direction}
                exit="hidden"
                initial="hidden"
                style={{
                  height: responsiveHeight,
                  width: responsiveWidth,
                  touchAction: "pan-y"
                }}
                variants={variants}
                drag={isCenter && !shouldReduceMotion ? "x" : false}
                dragConstraints={{ left: 0, right: 0 }}
                dragElastic={0.22}
                onDragStart={() => setIsPaused(true)}
                onDragEnd={(_, info) => {
                  setTimeout(() => setIsPaused(false), 1200);
                  if (info.offset.x < -38 || info.velocity.x < -350) {
                    setPage(page + 1, 1);
                  } else if (info.offset.x > 38 || info.velocity.x > 350) {
                    setPage(page - 1, -1);
                  }
                }}
                onPointerDown={() => {
                  if (!isCenter) return;
                  longPressedRef.current = false;
                  if (longPressTimerRef.current) clearTimeout(longPressTimerRef.current);
                  longPressTimerRef.current = setTimeout(() => {
                    longPressedRef.current = true;
                    onLongPress?.(item);
                  }, 480);
                }}
                onPointerUp={() => {
                  if (longPressTimerRef.current) clearTimeout(longPressTimerRef.current);
                }}
                onPointerCancel={() => {
                  if (longPressTimerRef.current) clearTimeout(longPressTimerRef.current);
                }}
                onClick={() => {
                  if (longPressedRef.current) {
                    longPressedRef.current = false;
                    return;
                  }
                  if (slotOffset === -1) {
                    setPage(page - 1, -1);
                  } else if (slotOffset === 1) {
                    setPage(page + 1, 1);
                  } else {
                    triggerAddItem(item);
                  }
                }}
              >
                <div className="relative h-full w-full overflow-hidden rounded-3xl border border-white/20 bg-[#151412] shadow-[0_14px_34px_rgba(0,0,0,0.55)]">
                  {imgSrc && (
                    <img
                      alt={title}
                      className={cn(
                        "h-full w-full object-cover pointer-events-none transition-transform duration-300",
                        isThisAdded && !shouldReduceMotion && "scale-105"
                      )}
                      draggable={false}
                      src={imgSrc}
                    />
                  )}

                  {badgeText && (
                    <div
                      className="absolute z-10"
                      style={{
                        left: `${badgeLeft}px`,
                        top: `${badgeTop}px`
                      }}
                    >
                      <span
                        className="flex flex-row items-center rounded-full bg-black/45 border border-white/15 font-medium text-[#F5F2EB] backdrop-blur-md"
                        style={{
                          fontSize: `${badgeFontSize}px`,
                          gap: `${badgeGap}px`,
                          paddingBottom: `${badgePaddingY}px`,
                          paddingLeft: `${badgePaddingX}px`,
                          paddingRight: `${badgePaddingX}px`,
                          paddingTop: `${badgePaddingY}px`
                        }}
                      >
                        <CrownIcon size={badgeIconSize} />
                        <span className="truncate max-w-[125px]">{badgeText}</span>
                      </span>
                    </div>
                  )}

                  {qty > 0 && (
                    <span
                      style={{ top: `${badgeTop}px`, right: `${badgeLeft}px` }}
                      className="absolute z-10 min-w-[24px] h-[24px] px-1.5 rounded-full bg-[#F5F2EB] text-[#11100E] text-[11px] font-extrabold flex items-center justify-center tabular-nums shadow"
                    >
                      <RollingNumber value={qty} />
                    </span>
                  )}

                  <div
                    dir={isRtl ? "rtl" : "ltr"}
                    className="absolute bottom-0 z-10 w-full rounded-b-3xl text-[#F5F2EB]"
                    style={{ padding: `${contentPadding}px` }}
                  >
                    <p
                      className="line-clamp-1 font-bold"
                      style={{
                        fontSize: `${titleFontSize}px`,
                        lineHeight: BASE_LINE_HEIGHT
                      }}
                    >
                      {title}
                    </p>

                    {subtitle && (
                      <p
                        className="line-clamp-1 text-[#D6CFC2]/85 mt-0.5"
                        style={{
                          fontSize: `${subtitleFontSize}px`,
                          lineHeight: BASE_LINE_HEIGHT
                        }}
                      >
                        {subtitle}
                      </p>
                    )}

                    <div className="mt-2.5 flex items-center justify-between gap-2">
                      <span className="px-3 py-1 rounded-xl border border-white/35 bg-black/30 backdrop-blur-md text-xs font-extrabold text-[#F5F2EB] tabular-nums">
                        {Number(item.price) || 0} {currency}
                      </span>

                      <button
                        type="button"
                        aria-label={title}
                        onClick={(e) => {
                          e.stopPropagation();
                          triggerAddItem(item);
                        }}
                        className="w-8 h-8 rounded-xl border border-white/30 bg-white/15 backdrop-blur-md text-[#F5F2EB] flex items-center justify-center active:scale-90 transition-transform"
                      >
                        <PlusIcon className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <AnimatePresence>
                    {isThisAdded && (
                      <motion.div
                        key="invite-full-added"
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
                          transition={{
                            type: "spring",
                            stiffness: 340,
                            damping: 26
                          }}
                          className="flex flex-col items-center gap-1.5"
                        >
                          <span className="w-11 h-11 rounded-full bg-[#F5F2EB] text-[#11100E] flex items-center justify-center shadow">
                            <CheckIcon className="w-5 h-5" />
                          </span>
                          <span className="text-xs font-extrabold tracking-wide text-[#F5F2EB]">
                            {ADDED_LABEL[lang] || ADDED_LABEL.ar}
                          </span>
                        </motion.div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  <div className="pointer-events-none absolute inset-x-0 bottom-0 isolate z-[2] h-1/2">
                    <div className="gradient-mask-t-0 absolute inset-0 overflow-hidden rounded-3xl bg-gradient-to-t from-black/75 via-black/30 to-transparent" />
                    {!isLite && (
                      <>
                        <div className="gradient-mask-t-0 absolute inset-0 overflow-hidden rounded-3xl backdrop-blur-[1px]" />
                        <div className="gradient-mask-t-0 absolute inset-0 overflow-hidden rounded-3xl backdrop-blur-[3px]" />
                        <div className="gradient-mask-t-0 absolute inset-0 overflow-hidden rounded-3xl backdrop-blur-[8px]" />
                      </>
                    )}
                  </div>
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>

      {list.length > 1 && (
        <div
          dir="ltr"
          className="flex items-center justify-center gap-1.5 mt-2 mb-1"
        >
          {list.map((it, idx) => {
            const active = idx === activeIndex;
            return (
              <button
                key={it.id || idx}
                type="button"
                aria-label={`Slide ${idx + 1}`}
                onClick={() => setPage(idx, idx > activeIndex ? 1 : -1)}
                className={cn(
                  "h-1.5 rounded-full transition-all duration-200",
                  active
                    ? "w-5 bg-[#F5F2EB]"
                    : isLight
                    ? "w-1.5 bg-stone-900/25"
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

