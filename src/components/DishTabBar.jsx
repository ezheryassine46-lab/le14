import React, { useState, useEffect, useLayoutEffect, useRef, useCallback } from "react";
import {
  motion,
  AnimatePresence,
  animate,
  useMotionValue,
  useSpring,
  useTransform,
  useReducedMotion
} from "motion/react";
import { getLocalizedItemName, getLocalizedItemSubtitle } from "../data/translations";
import { SPRING, MorphingDishIcon } from "./motion/CafeMotionSystem";
import { GlassCardLite } from "./ui/GlassCardLite";
import { RollingNumber } from "./ui/RollingNumber";
import { cn } from "../utils/cn";

const EASE_OUT = [0.23, 1, 0.32, 1];
const EASE_IN_OUT = [0.65, 0, 0.35, 1];
const HEIGHT = 76;
const INSET = 7;
const THUMB = HEIGHT - INSET * 2;
const COMMIT_AT = 0.9;
const FLICK_SPEED = 900;
const FLICK_FROM = 0.45;
const OVERDRAG = 8;
const TAP_SLOP = 4;


const MORPH_SPRING = {
  type: "spring",
  stiffness: 320,
  damping: 27,
  mass: 0.85
};

const COPY = {
  ar: {
    dishTitle: "اختياراتك في الصحن",
    activeTitle: "حالة طلبك الحالي",
    slideLabel: (total, cur) => `اسحب للطلب • ${total} ${cur}`,
    confirmingLabel: "جاري الإرسال",
    doneLabel: "تم الإرسال",
    confirmClearBtn: "مسح الكل",
    deleteRow: "حذف",
    close: "إغلاق",
    swipeHint: "اسحب لليسار لحذف صنف",
    pendingStatus: "في انتظار البارمان",
    confirmedStatus: "قيد التحضير الآن",
    viewTicket: "عرض التذكرة",
    holdCancel: "إلغاء",
    holdingCancel: "استمر...",
    itemsLabel: (n) => (n === 1 ? "صنف واحد" : n === 2 ? "صنفان" : `${n} أصناف`)
  },
  fr: {
    dishTitle: "Votre sélection",
    activeTitle: "Suivi de commande",
    slideLabel: (total, cur) => `Glisser • ${total} ${cur}`,
    confirmingLabel: "Envoi",
    doneLabel: "Envoyé",
    confirmClearBtn: "Tout vider",
    deleteRow: "Supprimer",
    close: "Fermer",
    swipeHint: "Glisser à gauche pour supprimer",
    pendingStatus: "En attente du barman",
    confirmedStatus: "En préparation",
    viewTicket: "Voir ticket",
    holdCancel: "Annuler",
    holdingCancel: "Maintenir...",
    itemsLabel: (n) => `${n} article${n > 1 ? "s" : ""}`
  },
  en: {
    dishTitle: "Your Dish",
    activeTitle: "Live Order",
    slideLabel: (total, cur) => `Slide to order • ${total} ${cur}`,
    confirmingLabel: "Sending",
    doneLabel: "Sent",
    confirmClearBtn: "Clear all",
    deleteRow: "Delete",
    close: "Close",
    swipeHint: "Swipe left to remove",
    pendingStatus: "Awaiting barman",
    confirmedStatus: "Preparing now",
    viewTicket: "View ticket",
    holdCancel: "Cancel",
    holdingCancel: "Hold...",
    itemsLabel: (n) => `${n} item${n > 1 ? "s" : ""}`
  },
  it: {
    dishTitle: "Il tuo piatto",
    activeTitle: "Ordine attivo",
    slideLabel: (total, cur) => `Scorri • ${total} ${cur}`,
    confirmingLabel: "Invio",
    doneLabel: "Inviato",
    confirmClearBtn: "Svuota",
    deleteRow: "Elimina",
    close: "Chiudi",
    swipeHint: "Scorri a sinistra per eliminare",
    pendingStatus: "In attesa del barman",
    confirmedStatus: "In preparazione",
    viewTicket: "Vedi ticket",
    holdCancel: "Annulla",
    holdingCancel: "Tieni...",
    itemsLabel: (n) => `${n} articol${n > 1 ? "i" : "o"}`
  }
};

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function band(raw, max) {
  if (raw > max) {
    return max + OVERDRAG * (1 - Math.exp(-(raw - max) / 40));
  }
  if (raw < 0) {
    return -OVERDRAG * (1 - Math.exp(raw / 40));
  }
  return raw;
}

export function resolveItemImage(item) {
  if (!item) return "";
  return (
    item.image ||
    item.img ||
    item.imageUrl ||
    item.photo ||
    item.picture ||
    item.thumbnail ||
    ""
  );
}

function triggerHaptic(ms = 10) {
  if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
    try {
      navigator.vibrate(ms);
    } catch {}
  }
}

function ArrowRightIcon({ className }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="m9 5 7 7-7 7" />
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

function TrashIcon({ className }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.1"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M3 6h18" />
      <path d="M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2" />
      <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
      <path d="M10 11v6M14 11v6" />
    </svg>
  );
}

function LiquidSwipeRow({
  entry,
  lang,
  t,
  isLight,
  isLiveMode,
  deleteLabel,
  onRemove
}) {
  const prefersReduced = useReducedMotion();
  const x = useMotionValue(0);
  const springX = useSpring(x, SPRING);

  const actionOpacity = useTransform(x, [-88, -12, 0], [1, 0.35, 0]);
  const actionScale = useTransform(x, [-96, -24, 0], [1, 0.88, 0.8]);

  const localizedTitle = getLocalizedItemName(entry, lang);
  const localizedSub = getLocalizedItemSubtitle(entry, lang);
  const imgSrc = resolveItemImage(entry);
  const qty = entry.quantity || 1;
  const rowTotal =
    entry.subtotal ?? Number(entry.unitPrice || entry.price || 0) * qty;

  const commitDelete = useCallback(() => {
    triggerHaptic(14);
    x.set(-340);
    setTimeout(() => onRemove?.(entry.draftKey), 140);
  }, [entry.draftKey, onRemove, x]);

  return (
    <motion.div
      layout={prefersReduced ? false : "position"}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, height: 0, marginBottom: 0 }}
      transition={SPRING}
      className="relative mb-2 last:mb-0 rounded-2xl overflow-hidden shrink-0"
    >
      {!isLiveMode && (
        <motion.div
          dir="ltr"
          style={{ opacity: actionOpacity }}
          className="absolute inset-0 flex items-center justify-end pe-1 rounded-2xl"
        >
          <motion.button
            type="button"
            onClick={commitDelete}
            style={{ scale: actionScale }}
            className="w-[76px] h-[calc(100%-4px)] rounded-xl bg-[#24221F] border border-white/15 text-[#F5F2EB] flex flex-col items-center justify-center gap-0.5 font-bold text-[11px] active:brightness-90 origin-right"
          >
            <TrashIcon className="w-4 h-4" />
            <span>{deleteLabel}</span>
          </motion.button>
        </motion.div>
      )}

      <motion.div
        drag={!isLiveMode ? "x" : false}
        dragDirectionLock
        dragConstraints={{ left: -175, right: 12 }}
        dragElastic={{ left: 0.25, right: 0.1 }}
        onDrag={(_, info) => {
          x.set(info.offset.x);
        }}
        onDragEnd={(_, info) => {
          const offset = info.offset.x;
          const velocity = info.velocity.x;
          if (offset < -138 || (offset < -78 && velocity < -580)) {
            commitDelete();
          } else if (offset < -52) {
            x.set(-86);
          } else {
            x.set(0);
          }
        }}
        style={{ x: springX, touchAction: "pan-y" }}
        className={cn(
          "relative z-10 flex items-center justify-between gap-2.5 p-2 rounded-2xl border select-none",
          isLight
            ? "bg-white/95 border-stone-200/90"
            : "bg-[#1A1916]/95 border-white/[0.08]"
        )}
      >
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <div
            style={{ width: 48, height: 48, minWidth: 48, minHeight: 48 }}
            className="relative w-12 h-12 rounded-xl overflow-hidden shrink-0 border border-white/10 bg-[#22201C] flex items-center justify-center"
          >
            {imgSrc ? (
              <img
                src={imgSrc}
                alt={localizedTitle}
                loading="lazy"
                decoding="async"
                onError={(e) => {
                  e.currentTarget.style.display = "none";
                }}
                style={{ width: "100%", height: "100%", objectFit: "cover" }}
                className="block w-full h-full object-cover pointer-events-none"
              />
            ) : (
              <MorphingDishIcon isOpen={false} className="w-5 h-5 text-[#F5F2EB]" />
            )}
          </div>

          <div className="min-w-0 flex-1">
            <p className="text-[13px] font-semibold truncate leading-snug">
              {localizedTitle}
            </p>
            {(entry.sugar || localizedSub) && (
              <p
                className={cn(
                  "text-[11px] truncate mt-0.5",
                  isLight ? "text-stone-600" : "text-[#9E988E]"
                )}
              >
                {entry.sugar || localizedSub}
              </p>
            )}
          </div>
        </div>

        <div className="flex flex-col items-end shrink-0 gap-1">
          <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-white/10 text-[#F5F2EB] tabular-nums">
            ×{qty}
          </span>
          <div className="text-xs font-bold text-[#D6CFC2] tabular-nums">
            <RollingNumber value={rowTotal} suffix={` ${t.currency}`} />
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}

function HoldToCancelButton({ label, holdingLabel, onConfirmCancel }) {
  const [holding, setHolding] = useState(false);
  const timerRef = useRef(null);

  const startHold = () => {
    setHolding(true);
    triggerHaptic(10);
    timerRef.current = setTimeout(() => {
      setHolding(false);
      triggerHaptic(20);
      onConfirmCancel?.();
    }, 1100);
  };

  const cancelHold = () => {
    setHolding(false);
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  useEffect(() => () => cancelHold(), []);

  return (
    <button
      type="button"
      onPointerDown={startHold}
      onPointerUp={cancelHold}
      onPointerLeave={cancelHold}
      onPointerCancel={cancelHold}
      className="relative overflow-hidden h-10 px-3.5 rounded-full text-xs font-semibold border border-white/15 bg-[#1D1C19] text-[#F5F2EB]/90 select-none touch-none shrink-0 cursor-pointer"
    >
      <span
        aria-hidden="true"
        style={{
          transform: holding ? "scaleX(1)" : "scaleX(0)",
          transition: holding ? "transform 1.1s linear" : "transform 0.15s ease-out"
        }}
        className="absolute inset-0 origin-left bg-white/20 pointer-events-none"
      />
      <span className="relative z-10 tracking-wide">
        {holding ? holdingLabel : label}
      </span>
    </button>
  );
}

export default function DishTabBar({
  isRtl,
  isLight,
  lang,
  t,
  displayTable,
  showDraftBar,
  draftItems,
  draftTotal,
  sendingOrder,
  dishRef,
  impactTrigger = 0,
  isCollapsedPastSix = false,
  onRemoveItem,
  onClearAll,
  onSubmitOrder,
  showLiveDock,
  liveOrder,
  isOrderPending,
  isOrderConfirmed,
  ticketHidden,
  onShowTicket,
  onCancelOrder
}) {
  const copy = COPY[lang] || COPY.ar;
  const reduceMotion = useReducedMotion();
  const [panelOpen, setPanelOpen] = useState(false);
  const [dockHover, setDockHover] = useState(false);

  const [phase, setPhase] = useState("idle");
  const [armed, setArmed] = useState(false);
  const trackRef = useRef(null);
  const dragRef = useRef({ pointer: 0, from: 0, moved: false });
  const runRef = useRef(0);
  const confirmRef = useRef(onSubmitOrder);
  confirmRef.current = onSubmitOrder;

  const isVisible = Boolean(showDraftBar || showLiveDock);
  const isLiveMode = Boolean(showLiveDock && liveOrder);
  const activeItems = isLiveMode ? liveOrder?.items || [] : draftItems;
  const activeCount = Array.isArray(activeItems)
    ? activeItems.reduce((sum, item) => sum + (item.quantity || 1), 0)
    : 0;
  const activeTotal = isLiveMode ? liveOrder?.total || 0 : draftTotal;
  const compactMode = Boolean(
      isCollapsedPastSix && !dockHover &&
      !isLiveMode &&
      phase === "idle" &&
      !sendingOrder
    );

  const x = useMotionValue(0);
  const width = useMotionValue(0);
  const cover = useMotionValue(0);

  const max = useCallback(
    () => Math.max(0, width.get() - THUMB - INSET * 2),
    [width]
  );

  const fillClip = useTransform(
    [x, width, cover],
    ([value, total, covered]) =>
      `inset(0px ${(1 - covered) * Math.max(0, total - value - INSET - THUMB / 2)}px 0px 0px round ${HEIGHT}px)`
  );
  const fillOpacity = useTransform(x, (value) => Math.min(1, value / 20));
  const labelOpacity = useTransform([x, width], ([value, total]) => {
    const progress = value / Math.max(1, total - THUMB - INSET * 2);
    return Math.max(0, 1 - progress * 0.55);
  });

  useLayoutEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const observer = new ResizeObserver(() => {
      const before = width.get();
      width.set(track.offsetWidth);
      if (before > 0 && x.get() >= before - THUMB - INSET * 2) {
        x.set(track.offsetWidth - THUMB - INSET * 2);
      }
    });
    observer.observe(track);
    return () => observer.disconnect();
  }, [width, x, compactMode, isVisible, isLiveMode]);

  useEffect(() => {
    if (!isVisible || activeItems.length === 0) {
      setPanelOpen(false);
    }
    x.set(0);
    cover.set(0);
    setArmed(false);
    setPhase("idle");
  }, [isVisible, activeItems.length, x, cover]);

  useEffect(
    () => () => {
      runRef.current += 1;
    },
    []
  );

  const spring = (velocity = 0) =>
    reduceMotion
      ? { duration: 0.15, ease: EASE_OUT }
      : { type: "spring", stiffness: 520, damping: 42, velocity };

  const settleBack = (velocity = 0) => {
    setArmed(false);
    setPhase("idle");
    animate(cover, 0, { duration: reduceMotion ? 0 : 0.3, ease: EASE_OUT });
    animate(x, 0, spring(velocity));
  };

  const rewind = () => {
    setArmed(false);
    setPhase("idle");
    const duration = reduceMotion ? 0 : 0.6;
    animate(cover, 0, { duration: duration * 0.6, ease: EASE_OUT });
    animate(x, 0, { duration, ease: EASE_IN_OUT });
  };

  const commit = async (velocity, glide = false) => {
    const run = ++runRef.current;
    const alive = () => runRef.current === run;
    setPhase("confirming");
    setArmed(true);
    triggerHaptic(18);

    const landing = animate(
      x,
      max(),
      glide && !reduceMotion
        ? { duration: 0.42, ease: EASE_IN_OUT }
        : spring(velocity)
    );
    const flooding = animate(cover, 1, {
      duration: reduceMotion ? 0 : 0.36,
      ease: EASE_OUT
    });

    try {
      await Promise.all([
        Promise.resolve(confirmRef.current?.()),
        wait(650),
        landing,
        flooding
      ]);
    } catch {
      if (alive()) {
        settleBack();
      }
      return;
    }

    if (!alive()) return;
    setPhase("done");
    await wait(900);
    if (alive()) {
      rewind();
    }
  };

  const onThumbPointerDown = (event) => {
    if (compactMode) {
      event.stopPropagation();
      return;
    }
    if (sendingOrder || phase !== "idle" || event.button !== 0 || max() <= 0) return;
    event.stopPropagation();
    event.currentTarget.setPointerCapture(event.pointerId);
    x.stop();
    dragRef.current = { pointer: event.clientX, from: x.get(), moved: false };
    setPhase("dragging");
  };

  const onThumbPointerMove = (event) => {
    if (phase !== "dragging") return;
    const drag = dragRef.current;
    const delta = event.clientX - drag.pointer;
    if (Math.abs(delta) > TAP_SLOP) {
      drag.moved = true;
    }
    const raw = drag.from + delta;
    x.set(band(raw, max()));
    const isArmed = raw >= max() * COMMIT_AT;
    if (isArmed !== armed) {
      setArmed(isArmed);
    }
  };

  const onThumbPointerUp = () => {
    if (phase !== "dragging") return;
    if (!dragRef.current.moved) {
      setPhase("idle");
      return;
    }
    const velocity = x.getVelocity();
    const progress = x.get() / Math.max(1, max());
    const flicked = velocity > FLICK_SPEED && progress > FLICK_FROM;
    if (progress >= COMMIT_AT || flicked) {
      commit(velocity);
    } else {
      settleBack(velocity);
    }
  };

  const onThumbClick = (event) => {
    if (compactMode) {
      event.stopPropagation();
      setPanelOpen(true);
      return;
    }
    event.stopPropagation();
    if (sendingOrder || phase !== "idle") return;
    if (event.detail === 0) {
      commit(0, true);
      return;
    }
    if (!dragRef.current.moved) {
      triggerHaptic(10);
      setPanelOpen(true);
    }
  };

  const onTrackTapHint = async () => {
    if (compactMode) {
      setPanelOpen(true);
      return;
    }
    if (sendingOrder || phase !== "idle" || reduceMotion) return;
    await animate(x, 26, { duration: 0.18, ease: EASE_OUT });
    if (phase === "idle") {
      animate(x, 0, spring());
    }
  };

  const done = phase === "done";
  useEffect(() => {
    if (!sendingOrder && !isLiveMode && (phase === "confirming" || phase === "done")) {
      const tmr = setTimeout(() => {
        if (!isLiveMode) {
          setArmed(false);
          setPhase("idle");
          animate(cover, 0, { duration: 0.25, ease: EASE_OUT });
          animate(x, 0, { type: "spring", stiffness: 520, damping: 42 });
        }
      }, 350);
      return () => clearTimeout(tmr);
    }
  }, [sendingOrder, isLiveMode, phase, cover, x]);

  const busy = phase === "confirming" || Boolean(sendingOrder);
  const labelText = copy.slideLabel(activeTotal, t.currency);

  let stage = "slide";
  let stageLabel = labelText;
  if (busy) {
    stage = "busy";
    stageLabel = `${copy.confirmingLabel}…`;
  } else if (done) {
    stage = "done";
    stageLabel = copy.doneLabel;
  }

  return (
    <>
      <AnimatePresence>
        {panelOpen && isVisible && (
          <motion.div
            key="dish-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={() => setPanelOpen(false)}
            className="fixed inset-0 z-40 bg-black/45 backdrop-blur-sm"
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {panelOpen && isVisible && (
          <motion.div
            key="selected-orders-panel"
            dir={isRtl ? "rtl" : "ltr"}
            initial={
              reduceMotion ? { opacity: 0 } : { opacity: 0, y: 24, scale: 0.96 }
            }
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={
              reduceMotion ? { opacity: 0 } : { opacity: 0, y: 18, scale: 0.96 }
            }
            transition={MORPH_SPRING}
            style={{ borderRadius: 28, transformOrigin: "bottom center" }}
            className="fixed bottom-6 left-0 right-0 mx-auto w-[92%] max-w-[384px] h-[56svh] max-h-[410px] z-[70]"
          >
            <GlassCardLite
              blur={12}
              radius={28}
              rimWidth={1}
              isLight={isLight}
              className={cn(
                "w-full h-full",
                isLight ? "text-stone-900" : "text-[#F5F2EB]"
              )}
            >
              <div className="relative z-10 w-full h-full flex flex-col p-4">
                <div className="flex items-center justify-between gap-2 pb-2.5 mb-2 border-b border-current/10 shrink-0">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-[15px] font-bold truncate">
                        {isLiveMode ? copy.activeTitle : copy.dishTitle}
                      </span>
                      <span
                        className={cn(
                          "text-[11px] font-semibold px-2.5 py-0.5 rounded-full shrink-0 tabular-nums",
                          isLight
                            ? "bg-stone-200/90 text-stone-700"
                            : "bg-white/10 text-[#D6CFC2]"
                        )}
                      >
                        {copy.itemsLabel(activeCount)}
                      </span>
                    </div>
                    {!isLiveMode ? (
                      <p className="text-[11px] opacity-60 mt-0.5">
                        {copy.swipeHint}
                      </p>
                    ) : (
                      <p className="text-[11px] font-medium text-[#D6CFC2] mt-0.5">
                        {isOrderConfirmed ? copy.confirmedStatus : copy.pendingStatus}
                      </p>
                    )}
                  </div>

                  <motion.button
                    type="button"
                    aria-label={copy.close}
                    whileTap={{ scale: 0.88 }}
                    transition={SPRING}
                    onClick={() => setPanelOpen(false)}
                    className={cn(
                      "w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold shrink-0",
                      isLight
                        ? "bg-stone-200/90 text-stone-800"
                        : "bg-white/10 text-stone-200"
                    )}
                  >
                    ✕
                  </motion.button>
                </div>

                <div
                  style={{ touchAction: "pan-y" }}
                  className="flex-1 min-h-0 overflow-y-auto overscroll-contain pe-0.5"
                >
                  <AnimatePresence initial={false}>
                    {activeItems.map((entry, idx) => (
                      <LiquidSwipeRow
                        key={entry.draftKey || `${entry.id}_${idx}`}
                        entry={entry}
                        lang={lang}
                        t={t}
                        isLight={isLight}
                        isLiveMode={isLiveMode}
                        deleteLabel={copy.deleteRow}
                        onRemove={onRemoveItem}
                      />
                    ))}
                  </AnimatePresence>
                </div>

                <div className="pt-2.5 mt-2 border-t border-current/10 flex items-center justify-between gap-3 shrink-0">
                  <div>
                    <span className="text-[11px] opacity-65 block">
                      {displayTable}
                    </span>
                    <div className="text-lg font-extrabold tabular-nums">
                      <RollingNumber
                        value={activeTotal}
                        suffix={` ${t.currency}`}
                      />
                    </div>
                  </div>

                  {!isLiveMode ? (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setPanelOpen(false);
                          onClearAll?.();
                        }}
                        className="px-3.5 py-2.5 rounded-2xl border border-white/15 bg-white/5 text-xs font-semibold text-[#D6CFC2]"
                      >
                        {copy.confirmClearBtn}
                      </button>
                      <motion.button
                        type="button"
                        disabled={sendingOrder}
                        whileTap={{ scale: 0.95 }}
                        transition={SPRING}
                        onClick={() => {
                          setPanelOpen(false);
                          onSubmitOrder?.();
                        }}
                        className="px-5 py-2.5 rounded-2xl bg-[#C9A65B] text-[#16130E] font-extrabold text-sm disabled:opacity-60"
                      >
                        {t.safiBtn}
                      </motion.button>
                    </div>
                  ) : ticketHidden ? (
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.95 }}
                      transition={SPRING}
                      onClick={() => {
                        setPanelOpen(false);
                        onShowTicket?.();
                      }}
                      className="px-4 py-2.5 rounded-2xl bg-[#C9A65B] text-[#16130E] font-extrabold text-xs"
                    >
                      {copy.viewTicket}
                    </motion.button>
                  ) : null}
                </div>
              </div>
            </GlassCardLite>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.div
        dir="ltr"
        initial={false}
        animate={{
          y: isVisible && !panelOpen ? 0 : 130,
          opacity: isVisible && !panelOpen ? 1 : 0
        }}
        transition={MORPH_SPRING}
        className={cn(
          "fixed bottom-6 left-0 right-0 mx-auto z-[60] flex justify-center px-4",
          isVisible && !panelOpen ? "pointer-events-auto" : "pointer-events-none"
        )}
      >
        {!isLiveMode ? (
<motion.div
              data-compact={compactMode ? "true" : "false"}
              onFocusCapture={() => {}}
              onPointerEnter={() => {
                if (compactMode) setDockHover(true);
              }}
              onPointerLeave={() => setDockHover(false)}
              transition={MORPH_SPRING}
              style={{ borderRadius: 999 }}
              className="le14-unified-dock relative select-none"
              data-phase={phase}
            >
              <motion.div
                ref={trackRef}
                onClick={onTrackTapHint}
                style={{ height: HEIGHT }}
                className={cn(
                  "le14-ios-track relative overflow-hidden rounded-full border",
                  isLight
                    ? "le14-ios-light"
                    : "le14-ios-dark",
                  sendingOrder && "opacity-60"
                )}
              >
                <motion.span
                  aria-hidden
                  style={{ opacity: labelOpacity }}
                  className={cn(
                    "le14-ios-label absolute inset-0 flex items-center justify-center whitespace-nowrap pl-14 font-medium text-[16px] tabular-nums pointer-events-none",
                    isLight ? "text-stone-600" : "text-[#D6CFC2]/80"
                  )}
                >
                  {labelText}
                </motion.span>

                <span className="le14-compact-price">
                  <RollingNumber
                    value={activeTotal}
                    suffix={` ${t.currency}`}
                  />
                </span>

                <motion.div
                  aria-hidden
                  style={{ clipPath: fillClip, opacity: fillOpacity }}
                  className={cn(
                    "absolute inset-0 transition-colors duration-300 ease-out motion-reduce:transition-none pointer-events-none",
                    done ? "bg-emerald-600" : "le14-ios-fill"
                  )}
                >
                  <AnimatePresence initial={false} mode="popLayout">
                    <motion.span
                      key={stage}
                      initial={{ opacity: 0, y: 8, filter: "blur(2px)" }}
                      animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                      exit={{ opacity: 0, y: -8, filter: "blur(2px)" }}
                      transition={
                        reduceMotion
                          ? { duration: 0 }
                          : { duration: 0.26, ease: EASE_OUT }
                      }
                      className={cn(
                        "absolute inset-0 flex items-center justify-center gap-2 whitespace-nowrap font-bold text-[13px] tabular-nums",
                        done ? "text-white" : "text-[#16130E]",
                        phase === "idle" || phase === "dragging"
                          ? "pl-10"
                          : "pr-10"
                      )}
                    >
                      {stageLabel}
                    </motion.span>
                  </AnimatePresence>
                </motion.div>

                <motion.button
                  ref={dishRef}
                  type="button"
                  aria-disabled={sendingOrder || phase !== "idle"}
                  aria-label={`${labelText}. Press Enter to confirm.`}
                  onClick={onThumbClick}
                  onPointerDown={onThumbPointerDown}
                  onPointerMove={onThumbPointerMove}
                  onPointerUp={onThumbPointerUp}
                  onPointerCancel={() => settleBack()}
                  style={{
                    x,
                    left: INSET,
                    top: INSET,
                    width: THUMB,
                    height: THUMB
                  }}
                  className={cn(
                    "le14-ios-thumb absolute flex touch-none items-center justify-center rounded-full outline-none",
                    isLight
                      ? "text-[#252525]"
                      : "text-[#171717]",
                    phase === "idle" && !sendingOrder && "cursor-grab",
                    phase === "dragging" && "cursor-grabbing"
                  )}
                >
                  {!busy && !done && (
                    <span className="absolute -top-0.5 -right-0.5 min-w-[19px] h-[19px] px-1 rounded-full bg-[#141311] border border-white/25 text-[#F5F2EB] text-[10px] font-bold flex items-center justify-center tabular-nums">
                      <RollingNumber value={activeCount} />
                    </span>
                  )}

                  <span className="relative size-5">
                    <ArrowRightIcon
                      className={cn(
                        "absolute inset-0 size-5 transition-[opacity,translate,filter] duration-200 ease-out motion-reduce:transition-none",
                        armed && !busy && !done && "translate-x-0.5",
                        (busy || done) && "translate-x-1.5 opacity-0 blur-[2px]"
                      )}
                    />
                    <CheckIcon
                      className={cn(
                        "absolute inset-0 size-5 text-[#16130E] transition-[opacity,scale,filter] duration-200 ease-out motion-reduce:transition-none",
                        done
                          ? "scale-100 opacity-100"
                          : "scale-50 opacity-0 blur-[2px]"
                      )}
                    />
                    <svg
                      aria-hidden
                      viewBox="0 0 24 24"
                      className={cn(
                        "absolute -inset-0.5 size-6 animate-spin transition-opacity duration-200 [animation-duration:700ms]",
                        busy
                          ? "opacity-100 delay-100"
                          : "opacity-0 [animation-play-state:paused]"
                      )}
                    >
                      <title>Working</title>
                      <circle
                        className="stroke-black/20"
                        cx="12"
                        cy="12"
                        fill="none"
                        r="9"
                        strokeWidth="2.5"
                      />
                      <circle
                        className="stroke-current"
                        cx="12"
                        cy="12"
                        fill="none"
                        r="9"
                        strokeDasharray="14 43"
                        strokeLinecap="round"
                        strokeWidth="2.5"
                      />
                    </svg>
                  </span>
                </motion.button>
              </motion.div>

              <span aria-live="polite" className="sr-only">
                {busy && `${copy.confirmingLabel}…`}
                {done && copy.doneLabel}
              </span>
            </motion.div>
        ) : (
          <GlassCardLite
            blur={12}
            radius={999}
            rimWidth={1}
            isLight={isLight}
            className="w-full max-w-[356px] h-14 flex items-center justify-between gap-2.5 px-1.5"
          >
            <button
              type="button"
              onClick={() => setPanelOpen(true)}
              className="relative w-11 h-11 rounded-full bg-[#C9A65B] text-[#16130E] flex items-center justify-center shrink-0 cursor-pointer"
            >
              <MorphingDishIcon isOpen={panelOpen} className="w-5 h-5" />
              <span className="absolute -top-0.5 -right-0.5 min-w-[19px] h-[19px] px-1 rounded-full bg-[#141311] border border-white/25 text-[#F5F2EB] text-[10px] font-bold flex items-center justify-center tabular-nums">
                {activeCount}
              </span>
            </button>

            <div className="min-w-0 flex-1 flex flex-col justify-center">
              <div className="flex items-center gap-1.5">
                
                <span className="text-xs font-semibold text-[#F5F2EB] truncate">
                  {isOrderConfirmed ? copy.confirmedStatus : copy.pendingStatus}
                </span>
              </div>

              {ticketHidden && (
                <div>
                  <button
                    type="button"
                    onClick={onShowTicket}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-[#9E988E] hover:text-[#F5F2EB] cursor-pointer"
                  >
                    <span>{copy.viewTicket}</span>
                    <span>›</span>
                  </button>
                </div>
              )}
            </div>

            {isOrderPending ? (
              <HoldToCancelButton
                label={copy.holdCancel}
                holdingLabel={copy.holdingCancel}
                onConfirmCancel={onCancelOrder}
              />
            ) : (
              <span className="h-9 w-9 flex items-center justify-center shrink-0 text-[#D6CFC2]">
                <CheckIcon className="w-4 h-4" />
              </span>
            )}
          </GlassCardLite>
        )}
      </motion.div>
    </>
  );
}
