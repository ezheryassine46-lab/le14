import { getPrinterAudio } from "../utils/soundEffects";
import React, { useMemo, useState, useEffect, useRef } from "react";
import { motion, useMotionValue, useTransform, useReducedMotion, animate } from "motion/react";
import { getLocalizedItemName } from "../data/translations";
import { APPLE_SPRING } from "./motion/CafeMotionSystem";

function formatCommaPrice(amount) {
  const num = Number(amount) || 0;
  return `${num.toFixed(2).replace(".", ",")} DH`;
}

function formatPosDateTime(timestamp) {
  const d = timestamp ? new Date(timestamp) : new Date();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  const yy = String(d.getFullYear()).slice(-2);
  const hh = String(d.getHours()).padStart(2, "0");
  const min = String(d.getMinutes()).padStart(2, "0");
  return `${mm}/${dd}/${yy} ${hh}:${min}`;
}

function buildOrderCode(order) {
  const raw = String(order?.orderNumber || order?.id || "");
  const digits = raw.replace(/\D/g, "");
  const suffix = digits ? digits.slice(-3).padStart(3, "0") : "960";
  return `05-${suffix}`;
}

function buildReceiptSerial(order) {
  const raw = String(order?.id || "");
  const digits = raw.replace(/\D/g, "");
  const suffix = digits ? digits.slice(-5).padStart(5, "0") : "10958";
  return `#5-${suffix}`;
}

function SerratedEdge({ flip = false }) {
  return (
    <div
      aria-hidden="true"
      className="w-full h-2.5 overflow-hidden leading-none select-none"
      style={{
        backgroundImage: flip
          ? "radial-gradient(circle at 6px 10px, transparent 5px, #FAF8F5 5.5px)"
          : "radial-gradient(circle at 6px 0px, transparent 5px, #FAF8F5 5.5px)",
        backgroundSize: "12px 10px",
        backgroundRepeat: "repeat-x"
      }}
    />
  );
}

const TEAR_HINT = {
  ar: "اسحب التذكرة للأسفل لتمزيقها ↓",
  fr: "Glissez le ticket vers le bas pour le déchirer ↓",
  en: "Pull ticket down to tear ↓",
  it: "Trascina il ticket verso il basso per strapparlo ↓"
};

const STATUS_BADGE = {
  ar: { pending: "في انتظار البارمان...", confirmed: "تم قبول الطلب ✓" },
  fr: { pending: "En attente du barman...", confirmed: "Commande acceptée ✓" },
  en: { pending: "Awaiting barman...", confirmed: "Order accepted ✓" },
  it: { pending: "In attesa del barman...", confirmed: "Ordine accettato ✓" }
};

let lastPrintedTrigger = 0;

export default function ReceiptPrinter({
  order,
  lang = "ar",
  printTrigger = 0,
  onMinimize,
  onTearComplete
}) {
  const reduced = useReducedMotion();
  const [printing, setPrinting] = useState(() => printTrigger > 0 && printTrigger !== lastPrintedTrigger && !reduced);
  const audioRef = useRef(null);
  const tearRef = useRef(null);
  const [tearing, setTearing] = useState(false);
  useEffect(() => {
    if (!printing) return;
    
    const audio = getPrinterAudio();
    if (!audio) return;
    audio.pause();
    audio.currentTime = 0;
    audio.muted = false;
  
    audio.loop = true;
    audio.volume = 0.35;
    audioRef.current = audio;
    const sync = () => {
      if (document.hidden) audio.pause();
      else audio.play().catch(error => {
      console.warn("[LE14 PRINTER AUDIO]", error);
    });
    };
    sync();
    document.addEventListener("visibilitychange", sync);
    return () => {
      document.removeEventListener("visibilitychange", sync);
      audio.pause();
      audio.currentTime = 0;
      audioRef.current = null;
    };
  }, [printing]);
  useEffect(() => () => tearRef.current?.stop(), []);
  const finishPrint = () => {
    lastPrintedTrigger = printTrigger;
    audioRef.current?.pause();
    setPrinting(false);
  };
  const dragY = useMotionValue(0);
  const receiptRotate = useTransform(dragY, [0, 180], [0, 2.2]);
  const receiptOpacity = useTransform(dragY, [0, 210], [1, 0.25]);

  const items = Array.isArray(order?.items) ? order.items : [];
  const totalAmount = Number(order?.total) || 0;
  const orderCode = useMemo(() => buildOrderCode(order), [order]);
  const serialCode = useMemo(() => buildReceiptSerial(order), [order]);
  const formattedTime = useMemo(
    () => formatPosDateTime(order?.createdAt),
    [order?.createdAt]
  );

  const isConfirmed = order?.status === "confirmed";
  const statusCopy = STATUS_BADGE[lang] || STATUS_BADGE.ar;

  if (!order) return null;

  return (
    <div className="fixed inset-0 z-[85] flex flex-col items-center overflow-y-auto pt-14 pb-10 justify-start pt-14 px-4 bg-black/70 backdrop-blur-sm select-none">
      {/* Thermal Printer Slot Bar */}
      <div data-printing={printing ? "true" : "false"} className="le14-thermal-pro w-full max-w-[348px] relative shrink-0 z-20">
        <span className="le14-thermal-display flex items-center gap-2 text-[10px] font-semibold">
          <span
            className={`w-1.5 h-1.5 rounded-full ${
              isConfirmed ? "bg-emerald-400" : "bg-amber-400 animate-pulse"
            }`}
          />
          {isConfirmed ? statusCopy.confirmed : statusCopy.pending}
        </span>

        <button
          type="button"
          disabled={printing || tearing}
          onClick={() => onMinimize?.()}
          className="text-[10px] font-bold text-stone-300 hover:text-white px-1.5"
        >
          ✕
        </button>
      </div>

      {/* Thermal Paper Feeding Out of the Slot */}
      <motion.div
        className="le14-thermal-paper w-full max-w-[300px] -mt-2 z-10"
        initial={printing ? { height: 0 } : false}
        animate={{ height: "auto" }}
        transition={{ duration: printing ? Math.min(8, 4.3 + items.length * 0.13) : 0, ease: [0.25, 0.1, 0.25, 1] }}
        onAnimationComplete={() => { if (printing) finishPrint(); }}
        style={{ overflow: printing ? "hidden" : "visible", flexShrink: 0 }}
      >
        <motion.div
          key={printTrigger}
          drag={printing || tearing ? false : "y"}
          dragConstraints={{ top: 0, bottom: 240 }}
          dragElastic={{ top: 0.04, bottom: 0.35 }}
          style={{ y: dragY, rotate: receiptRotate, opacity: receiptOpacity }}
          initial={false}
          dragMomentum={false}
          onDragEnd={(_, info) => {
            if (info.offset.y > 105 || info.velocity.y > 520) {
              if (printing || tearing) return;
              setTearing(true);
              tearRef.current = animate(dragY, 650, {
                duration: reduced ? 0 : 0.42,
                ease: "easeIn",
                onComplete: () => {
                  onTearComplete?.();
                  dragY.set(0);
                  setTearing(false);
                }
              });
            } else {
              tearRef.current = animate(dragY, 0, { type: "spring", stiffness: 320, damping: 30 });
            }
          }}
          className="w-full cursor-grab active:cursor-grabbing drop-shadow-[0_22px_36px_rgba(0,0,0,0.82)]"
        >
          <SerratedEdge flip={true} />

          {/* Main White Thermal Paper Body */}
          <div
            dir="ltr"
            className="bg-[#FAF8F5] text-[#1A1A1A] px-5 pt-4 pb-5 font-mono text-[12px] leading-[1.45]"
          >
            {/* 1. Centered Cafe Header (Exact match to photo) */}
            <div className="text-center space-y-0.5 pb-3">
              <h3 className="text-[15px] font-bold tracking-tight text-[#111111]">
                Cafe Le 14
              </h3>
              <p className="text-[11px] text-[#2B2B2B]">
                Lot Ouled Zaer, Ain El Aouda
              </p>
              <p className="text-[11px] text-[#2B2B2B]">
                Tel: 0537746082
              </p>
            </div>

            {/* 2. Right-Aligned POS Metadata Block */}
            <div
              dir="rtl"
              className="text-right text-[11px] text-[#222222] space-y-0.5 py-1.5"
            >
              <p>
                <span className="font-semibold">الطلب:</span>{" "}
                <span dir="ltr" className="inline-block font-semibold">
                  {orderCode}
                </span>
              </p>
              <p>
                <span className="font-semibold">الموظف:</span> المالك
                {order?.table ? ` (${order.table})` : ""}
              </p>
              <p>
                <span className="font-semibold">نقطة بيع:</span>{" "}
                <span dir="ltr" className="inline-block">
                  Cafe Le 14 POS
                </span>
              </p>
            </div>

            {/* Dotted Separator */}
            <div className="my-2 border-b border-dotted border-[#8C8C8C]" />

            {/* 3. Itemized Lines (2-line POS format: Name on top, qty x price & total below) */}
            <div className="space-y-2 py-1">
              {items.map((entry, idx) => {
                const qty = Number(entry.quantity) || 1;
                const unitPrice = Number(entry.unitPrice ?? entry.price) || 0;
                const rowSubtotal =
                  entry.subtotal !== undefined
                    ? Number(entry.subtotal)
                    : qty * unitPrice;
                const title = getLocalizedItemName(entry, lang);

                return (
                  <div key={`${entry.id}_${idx}`} className="space-y-0.5">
                    <div
                      dir="rtl"
                      className="text-right font-semibold text-[12px] text-[#141414]"
                    >
                      {title}
                      {entry.sugar ? (
                        <span className="text-[10px] font-normal text-[#555555] mr-1.5">
                          ({entry.sugar})
                        </span>
                      ) : null}
                    </div>
                    <div className="flex items-center justify-between text-[11.5px] text-[#222222] tabular-nums">
                      <span>{formatCommaPrice(rowSubtotal)}</span>
                      <span>
                        {qty} x {formatCommaPrice(unitPrice)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Dotted Separator */}
            <div className="my-2.5 border-b border-dotted border-[#8C8C8C]" />

            {/* 4. Totals & Cash Line (Exact match to photo) */}
            <div className="space-y-1.5 py-0.5">
              <div className="flex items-baseline justify-between">
                <span className="text-[19px] font-extrabold tracking-tight text-[#111111] tabular-nums">
                  {formatCommaPrice(totalAmount)}
                </span>
                <span
                  dir="rtl"
                  className="text-[16px] font-extrabold text-[#111111]"
                >
                  الإجمالي
                </span>
              </div>

              <div className="flex items-center justify-between text-[11.5px] text-[#2A2A2A] tabular-nums">
                <span>{formatCommaPrice(totalAmount)}</span>
                <span>Cash</span>
              </div>
            </div>

            {/* Dotted Separator */}
            <div className="my-2.5 border-b border-dotted border-[#8C8C8C]" />

            {/* 5. Centered WiFi Block */}
            <div className="text-center text-[11px] text-[#222222] space-y-0.5 py-1">
              <p>WiFi: 14_2.4G</p>
              <p>Mot de pass: 123456789</p>
            </div>

            {/* 6. Bottom Serial & Timestamp */}
            <div className="mt-3 pt-1 flex items-center justify-between text-[10.5px] text-[#333333] tabular-nums">
              <span>{serialCode}</span>
              <span>{formattedTime}</span>
            </div>
          </div>

          <SerratedEdge flip={false} />

          {/* Tear Instruction Pill Below Receipt */}
          <motion.p
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ ...APPLE_SPRING, delay: 0.25 }}
            className="mt-3 text-center text-[11px] font-bold text-[#F5E2B8] drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)]"
          >
            {TEAR_HINT[lang] || TEAR_HINT.ar}
          </motion.p>
        </motion.div>
      </motion.div>
    </div>
  );
}
