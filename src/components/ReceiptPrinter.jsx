import React, { useState, useEffect, useRef } from "react";
import { cn } from "../utils/cn";
import {
  UI_TEXT,
  getLocalizedItemName,
  formatTableLabel
} from "../data/translations";
import { playAddItem } from "../utils/soundEffects";

const TICKET_COPY = {
  ar: {
    printing: "جاري طباعة التذكرة...",
    acceptedHeader: "تم قبول الطلب • قيد التحضير ✓",
    tear: "تمزيق ×",
    swipeHint: "اسحب التذكرة للأسفل لتمزيقها ↓",
    total: "المجموع",
    pendingStamp: "في انتظار تأكيد البارمان",
    confirmedStamp: "مؤكدة • قيد التحضير",
    footer: "شكراً لزيارتكم • Café Le 14"
  },
  fr: {
    printing: "Impression du ticket...",
    acceptedHeader: "Commande acceptée • Préparation ✓",
    tear: "Déchirer ×",
    swipeHint: "Glissez le ticket vers le bas pour déchirer ↓",
    total: "Total",
    pendingStamp: "En attente de validation barman",
    confirmedStamp: "Confirmée • Préparation au bar",
    footer: "Merci de votre visite • Café Le 14"
  },
  en: {
    printing: "Printing ticket...",
    acceptedHeader: "Order accepted • Preparing ✓",
    tear: "Tear ×",
    swipeHint: "Swipe ticket down to tear off ↓",
    total: "Total",
    pendingStamp: "Awaiting barman confirmation",
    confirmedStamp: "Confirmed • Preparing at bar",
    footer: "Thank you for your visit • Café Le 14"
  },
  it: {
    printing: "Stampa scontrino...",
    acceptedHeader: "Ordine accettato • Preparazione ✓",
    tear: "Strappa ×",
    swipeHint: "Scorri lo scontrino verso il basso per strappare ↓",
    total: "Totale",
    pendingStamp: "In attesa di conferma barman",
    confirmedStamp: "Confermato • In preparazione",
    footer: "Grazie della visita • Café Le 14"
  }
};

const TEAR_THRESHOLD_PX = 105;

export default function ReceiptPrinter({
  order,
  lang = "ar",
  printTrigger = 0,
  onMinimize,
  onTearComplete
}) {
  const [feedProgress, setFeedProgress] = useState(0);
  const [dragY, setDragY] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [tearing, setTearing] = useState(false);

  const dragStartYRef = useRef(0);
  const hasTornRef = useRef(false);

  const t = UI_TEXT[lang] || UI_TEXT.ar;
  const copy = TICKET_COPY[lang] || TICKET_COPY.ar;
  const isRtl = lang === "ar";

  const isConfirmed = order?.status === "confirmed";

  useEffect(() => {
    if (!order) return;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    const prevBodyOverflow = document.body.style.overflow;
    const prevBodyTouch = document.body.style.touchAction;

    document.documentElement.style.overflow = "hidden";
    document.body.style.overflow = "hidden";
    document.body.style.touchAction = "none";

    return () => {
      document.documentElement.style.overflow = prevHtmlOverflow;
      document.body.style.overflow = prevBodyOverflow;
      document.body.style.touchAction = prevBodyTouch;
    };
  }, [order]);

  useEffect(() => {
    if (!order) return;
    hasTornRef.current = false;
    setTearing(false);
    setDragY(0);
    setFeedProgress(0);

    const frame1 = requestAnimationFrame(() => {
      const frame2 = requestAnimationFrame(() => {
        setFeedProgress(100);
      });
      return () => cancelAnimationFrame(frame2);
    });
    return () => cancelAnimationFrame(frame1);
  }, [order?.id, printTrigger]);

  if (!order) return null;

  const items = Array.isArray(order.items)
    ? order.items
    : Object.values(order.items || {});
  const shortId = String(order.id || "")
    .replace(/^opt_/, "")
    .slice(-4)
    .toUpperCase();
  const displayTable = formatTableLabel(order.table || "1", lang);
  const timeStr = new Date(order.createdAt || Date.now()).toLocaleTimeString(
    [],
    { hour: "2-digit", minute: "2-digit" }
  );

  const triggerTearOff = () => {
    if (hasTornRef.current) return;
    hasTornRef.current = true;
    playAddItem(1.25);
    setTearing(true);
    setDragY(340);
    setTimeout(() => {
      setTearing(false);
      setDragY(0);
      onTearComplete?.();
    }, 320);
  };

  const handlePointerDown = (e) => {
    if (tearing) return;
    dragStartYRef.current = e.clientY;
    setIsDragging(true);
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };

  const handlePointerMove = (e) => {
    if (!isDragging || tearing) return;
    const delta = e.clientY - dragStartYRef.current;
    const clamped = delta < 0 ? delta * 0.18 : Math.min(240, delta);
    setDragY(clamped);
  };

  const handlePointerUp = () => {
    if (!isDragging) return;
    setIsDragging(false);
    if (dragY >= TEAR_THRESHOLD_PX) {
      triggerTearOff();
    } else {
      setDragY(0);
    }
  };

  const tearRatio = Math.min(1, Math.max(0, dragY / TEAR_THRESHOLD_PX));
  const tiltDeg = tearing ? 7 : tearRatio * 3.8;

  return (
    <div
      dir={isRtl ? "rtl" : "ltr"}
      onWheel={(e) => e.preventDefault()}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center px-4 bg-black/75 backdrop-blur-md select-none touch-none overflow-hidden"
    >
      <div className="w-full max-w-[340px] flex flex-col items-center">
        {/* Metallic Thermal Printer Slot Housing (No dot indicator) */}
        <div
          className={cn(
            "relative z-20 w-full rounded-2xl px-4 pt-2.5 pb-3 border shadow-[0_18px_40px_rgba(0,0,0,0.85)] transition-colors duration-300",
            isConfirmed
              ? "bg-gradient-to-b from-[#134742] to-[#0C2F2C] border-teal-400/30"
              : "bg-gradient-to-b from-[#1E1C1A] to-[#11100F] border-white/15"
          )}
        >
          <div className="w-10 h-1 rounded-full bg-white/20 mx-auto mb-2.5" />

          <div className="flex items-center justify-between gap-2">
            <span
              className={cn(
                "text-xs font-extrabold truncate",
                isConfirmed ? "text-teal-200" : "text-[#E8CFA0]"
              )}
            >
              {isConfirmed ? copy.acceptedHeader : copy.printing}
            </span>

            <div dir="ltr" className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                aria-label="Minimize Ticket"
                onClick={() => onMinimize?.()}
                className="w-7 h-7 rounded-full bg-white/12 hover:bg-white/25 text-[#F5F1E8] text-xs font-extrabold flex items-center justify-center active:scale-90 transition-transform"
              >
                ↓
              </button>

              <button
                type="button"
                onClick={triggerTearOff}
                className="px-2.5 h-7 rounded-full bg-white/12 hover:bg-white/25 text-[#F5F1E8] text-[11px] font-extrabold active:scale-90 transition-transform"
              >
                {copy.tear}
              </button>
            </div>
          </div>

          {/* Dark Paper Exit Slot */}
          <div className="mt-2.5 h-2 w-[94%] mx-auto rounded-full bg-black/90 border-b border-white/10 shadow-inner" />
        </div>

        {/* Thermal Paper Feed Mask + Swipe-to-Tear Receipt */}
        <div className="relative z-10 w-[90%] -mt-1.5 overflow-visible">
          <div
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            style={{
              transform:
                feedProgress === 0
                  ? "translate3d(0, -102%, 0)"
                  : `translate3d(0, ${dragY}px, 0) rotate(${tiltDeg}deg)`,
              opacity: tearing ? 0 : feedProgress === 0 ? 0.15 : 1,
              transition: isDragging
                ? "none"
                : tearing
                ? "transform 320ms cubic-bezier(0.22, 1, 0.36, 1), opacity 280ms ease"
                : "transform 680ms cubic-bezier(0.16, 1, 0.3, 1), opacity 220ms ease",
              willChange: "transform, opacity"
            }}
            className="cursor-grab active:cursor-grabbing touch-none drop-shadow-[0_24px_38px_rgba(0,0,0,0.85)]"
          >
            {/* Perforated Tear Line at Top of Paper */}
            <div
              className={cn(
                "h-2 w-full bg-[#F6F1EA] border-b border-dashed transition-colors",
                tearRatio > 0.35 ? "border-red-400" : "border-stone-300"
              )}
            />

            {/* Thermal Paper Receipt Body */}
            <div className="bg-[#F6F1EA] text-[#1C1917] px-5 pt-4 pb-4">
              <div className="text-center pb-3 border-b border-dashed border-stone-300">
                <h3 className="font-luxury text-lg font-bold tracking-[0.14em] text-stone-900">
                  CAFÉ LE 14
                </h3>
                <p
                  dir="ltr"
                  className="text-xs font-extrabold text-stone-700 mt-1 tabular-nums"
                >
                  {displayTable} • #{shortId}
                </p>
                <p
                  dir="ltr"
                  className="text-[11px] font-mono text-stone-400 mt-0.5"
                >
                  {timeStr}
                </p>
              </div>

              {/* Ordered Items */}
              <div className="py-3 space-y-2 border-b border-dashed border-stone-300">
                {items.map((item, idx) => (
                  <div
                    key={`${item.name}-${idx}`}
                    className="flex items-start justify-between gap-2 text-xs"
                  >
                    <div>
                      <p className="font-extrabold text-stone-900">
                        <span dir="ltr" className="inline-block mr-1">
                          {item.quantity}×
                        </span>
                        {getLocalizedItemName(item, lang)}
                      </p>
                      {item.sugar && (
                        <p className="text-[11px] text-stone-500 mt-0.5">
                          • {item.sugar}
                        </p>
                      )}
                    </div>

                    <span
                      dir="ltr"
                      className="font-extrabold text-stone-900 tabular-nums shrink-0"
                    >
                      {item.subtotal} {t.currency}
                    </span>
                  </div>
                ))}
              </div>

              {/* Total */}
              <div className="py-2.5 flex items-center justify-between text-base font-extrabold text-stone-900">
                <span>{copy.total}</span>
                <span dir="ltr" className="tabular-nums">
                  {order.total || 0} {t.currency}
                </span>
              </div>

              {/* Status Stamp */}
              <div
                className={cn(
                  "w-full py-2 px-3 rounded-xl border text-[11px] font-extrabold text-center",
                  isConfirmed
                    ? "bg-teal-900/10 border-teal-700/25 text-teal-900"
                    : "bg-amber-900/10 border-amber-700/25 text-amber-900"
                )}
              >
                {isConfirmed ? `✓ ${copy.confirmedStamp}` : copy.pendingStamp}
              </div>

              {/* Barcode & Footer */}
              <div className="mt-3.5 pt-1 flex flex-col items-center">
                <div
                  aria-hidden="true"
                  className="h-5 w-36 opacity-75"
                  style={{
                    backgroundImage:
                      "repeating-linear-gradient(90deg, #1c1917 0 2px, transparent 2px 4px, #1c1917 4px 5px, transparent 5px 8px, #1c1917 8px 11px, transparent 11px 13px)"
                  }}
                />
                <p className="text-[10px] font-semibold text-stone-500 mt-1.5">
                  {copy.footer}
                </p>
              </div>
            </div>

            {/* Serrated Zig-Zag Bottom Edge */}
            <div
              aria-hidden="true"
              className="h-3 w-full"
              style={{
                background:
                  "linear-gradient(-45deg, transparent 8px, #F6F1EA 0) right, linear-gradient(45deg, transparent 8px, #F6F1EA 0) left",
                backgroundSize: "16px 12px",
                backgroundRepeat: "repeat-x"
              }}
            />
          </div>
        </div>

        {/* Swipe Down Hint Below Ticket */}
        <p className="mt-4 text-[11px] font-extrabold text-[#E8CFA0]/85 tracking-wide text-center animate-pulse">
          {copy.swipeHint}
        </p>
      </div>
    </div>
  );
}