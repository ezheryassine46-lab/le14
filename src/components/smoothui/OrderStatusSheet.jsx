import React, { useEffect, useState } from "react";
import { cn } from "../../utils/cn";import GlassCard from './GlassCard';
import MaskRevealUp from "./MaskRevealUp";

const NOTICE_COPY = {
  rejected: {
    ar: {
      eyebrow: "تنبيه من البار • Café Le 14",
      title: "تعذّر قبول هذا الطلب حالياً",
      body: "اعتذر البارمان عن تنفيذ هذا الطلب (قد يكون أحد الأصناف غير متوفر حالياً أو يحتاج تأكيداً من الطاولة). يمكنك تعديل طلبك أو التوجه للبارمان.",
      primaryBtn: "تعديل وإعادة الطلب",
      secondaryBtn: "حسناً"
    },
    fr: {
      eyebrow: "Message du Bar • Café Le 14",
      title: "Commande non validée par le barman",
      body: "Le barman n'a pas pu valider cette commande pour le moment (article indisponible ou vérification requise). Vous pouvez composer une nouvelle sélection.",
      primaryBtn: "Commander à nouveau",
      secondaryBtn: "Compris"
    },
    en: {
      eyebrow: "Bar Notice • Café Le 14",
      title: "Order could not be confirmed",
      body: "The barman was unable to fulfill this order right now (an item may be unavailable or require table verification). You can adjust and order again.",
      primaryBtn: "Order Again",
      secondaryBtn: "Got it"
    },
    it: {
      eyebrow: "Avviso dal Bar • Café Le 14",
      title: "Ordine non confermato dal barman",
      body: "Il barman non ha potuto confermare questo ordine al momento. Puoi modificare la tua scelta e ordinare di nuovo.",
      primaryBtn: "Ordina di nuovo",
      secondaryBtn: "Ho capito"
    }
  },
  too_many_cancels: {
    ar: {
      eyebrow: "خدمة الزبناء • Café Le 14",
      title: "يبدو أن هناك مشكلاً في طلبات هذه الطاولة",
      body: "لاحظنا تعدد محاولات الإلغاء أو تعذّر التأكيد على طاولتك. لضمان خدمتك بأفضل شكل، يُرجى التوجه مباشرة إلى البارمان لتسجيل طلبك بكل سرور.",
      primaryBtn: "فهمت، سأتوجه للبارمان",
      secondaryBtn: null
    },
    fr: {
      eyebrow: "Service Table • Café Le 14",
      title: "Un souci semble survenir sur cette table",
      body: "Plusieurs annulations ou refus ont été enregistrés récemment. Afin de vous servir dans les meilleures conditions, merci de vous adresser directement au barman.",
      primaryBtn: "Compris",
      secondaryBtn: null
    },
    en: {
      eyebrow: "Table Concierge • Café Le 14",
      title: "There seems to be an issue with this table",
      body: "We noticed multiple cancellations or unconfirmed orders on your table. Please step up to the barman counter so we can assist you right away.",
      primaryBtn: "Understood",
      secondaryBtn: null
    },
    it: {
      eyebrow: "Servizio Tavolo • Café Le 14",
      title: "Sembra esserci un problema con questo tavolo",
      body: "Abbiamo rilevato diverse cancellazioni recenti. Per servirti al meglio, ti invitiamo a rivolgerti direttamente al barman.",
      primaryBtn: "Ho capito",
      secondaryBtn: null
    }
  }
};

export default function OrderStatusSheet({
  notice, // { type: "rejected" | "too_many_cancels", table?: string } | null
  lang = "ar",
  isLight = false,
  onClose,
  onReorder
}) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!notice) {
      setVisible(false);
      return;
    }
    const raf = requestAnimationFrame(() => setVisible(true));
    return () => cancelAnimationFrame(raf);
  }, [notice]);

  if (!notice) return null;

  const isRtl = lang === "ar";
  const group = NOTICE_COPY[notice.type] || NOTICE_COPY.rejected;
  const copy = group[lang] || group.ar;

  const dismiss = (callback) => {
    setVisible(false);
    setTimeout(() => {
      onClose?.();
      callback?.();
    }, 220);
  };

  return (
    <div
      dir={isRtl ? "rtl" : "ltr"}
      onClick={() => dismiss()}
      style={{
        opacity: visible ? 1 : 0,
        transition: "opacity 240ms ease"
      }}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 p-4 select-none"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          transform: visible
            ? "translate3d(0, 0, 0) scale(1)"
            : "translate3d(0, 44px, 0) scale(0.96)",
          opacity: visible ? 1 : 0,
          transition:
            "transform 380ms cubic-bezier(0.22, 1.12, 0.36, 1), opacity 220ms ease",
          willChange: "transform, opacity"
        }}
        className="w-full max-w-sm"
      >
        <GlassCard radius={28} isLight={isLight} className="p-6">
          {/* Refined Champagne Emblem Badge */}
          <div className="flex items-center justify-between mb-4">
            <span className="px-3 py-1 rounded-full text-[11px] font-extrabold tracking-wide bg-[#C8A252]/15 border border-[#C8A252]/40 text-[#C8A252]">
              {copy.eyebrow}
            </span>

            <button
              type="button"
              onClick={() => dismiss()}
              aria-label="Close"
              className={cn(
                "w-8 h-8 rounded-full border flex items-center justify-center text-xs font-bold transition-transform active:scale-90",
                isLight
                  ? "bg-white border-stone-200 text-stone-600"
                  : "bg-white/[0.06] border-white/10 text-[#D8D0C5]"
              )}
            >
              ✕
            </button>
          </div>

          <MaskRevealUp as="h3" className="text-xl font-extrabold leading-snug">
            {copy.title}
          </MaskRevealUp>

          <MaskRevealUp
            delay={90}
            className={cn(
              "mt-3 text-sm leading-relaxed",
              isLight ? "text-stone-600" : "text-[#C5BEB2]"
            )}
          >
            {copy.body}
          </MaskRevealUp>

          <div className="mt-6 flex flex-col gap-2.5">
            <button
              type="button"
              onClick={() => dismiss(onReorder)}
              className="w-full py-3.5 rounded-2xl bg-gradient-to-b from-[#D7B363] to-[#B8903D] text-[#09090A] font-extrabold text-sm tracking-wide active:scale-[0.98] transition-transform shadow-[0_10px_24px_rgba(200,162,82,0.32)]"
            >
              {copy.primaryBtn}
            </button>

            {copy.secondaryBtn && (
              <button
                type="button"
                onClick={() => dismiss()}
                className={cn(
                  "w-full py-3 rounded-2xl border text-xs font-extrabold transition-transform active:scale-[0.98]",
                  isLight
                    ? "bg-white border-stone-200 text-stone-700"
                    : "bg-white/[0.04] border-white/10 text-[#B8B0A4]"
                )}
              >
                {copy.secondaryBtn}
              </button>
            )}
          </div>
        </GlassCard>
      </div>
    </div>
  );
}