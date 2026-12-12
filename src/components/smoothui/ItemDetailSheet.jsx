import React, { useEffect, useState } from "react";
import { cn } from "../../utils/cn";
import {
  UI_TEXT,
  CATEGORY_TRANSLATIONS,
  getLocalizedItemName,
  getLocalizedItemSubtitle
} from "../../data/translations";
import ProductVisual from "../ProductVisual";
import PriceFlow from "../PriceFlow";
import MaskRevealUp from "./MaskRevealUp";

const ITEM_NOTES = {
  espresso: {
    ar: "استخلاص إيطالي مركز من حبوب أرابيكا محمصة بعناية، بكريما ذهبية غنية وقوام مخملي دافئ.",
    fr: "Extraction italienne intense 100% Arabica torréfié avec soin, crema dorée onctueuse et notes cacaotées.",
    en: "Rich Italian extraction from carefully roasted Arabica beans with a velvety golden crema.",
    it: "Estrazione italiana intensa di pregiata Arabica tostata con crema dorata e vellutata."
  },
  italiano: {
    ar: "مزيج إسبريسو ناعم ومتوازن بطابع إيطالي أصيل يناسب عشاق القهوة الهادئة.",
    fr: "Assemblage espresso doux et équilibré à l'italienne, aromatique et long en bouche.",
    en: "Smooth, balanced Italian-style espresso blend with a refined aromatic finish.",
    it: "Miscela espresso morbida ed equilibrata dal carattere autentico italiano."
  },
  noss_noss: {
    ar: "الكلاسيكية المغربية الأصيلة: نصف قهوة مركزة ونصف حليب ساخن برغوة ناعمة.",
    fr: "Le grand classique marocain : moitié café corsé, moitié lait chaud velouté.",
    en: "Authentic Moroccan classic: half rich espresso, half steamed velvety milk.",
    it: "Il grande classico marocchino: metà caffè intenso, metà latte caldo vellutato."
  },
  atay: {
    ar: "شاي مغربي أخضر محضر بالنعناع الطازج على الطريقة التقليدية الأصيلة.",
    fr: "Thé vert marocain infusé à la menthe fraîche selon la tradition du salon.",
    en: "Traditional Moroccan green tea infused with fresh garden mint leaves.",
    it: "Tè verde marocchino tradizionale infuso con foglie di menta fresca."
  },
  zaazaa: {
    ar: "تحلية ملكية بالأفوكادو الكريمي، الفواكه الجافة، العسل ولمسة شوكولاتة فاخرة.",
    fr: "Dessert signature à l'avocat onctueux, fruits secs croquants, miel et touche chocolatée.",
    en: "Royal signature avocado blend topped with crunchy nuts, honey, and rich chocolate.",
    it: "Specialità reale con avocado cremoso, frutta secca croccante, miele e cioccolato."
  }
};

function getItemDescription(item, lang) {
  if (!item) return "";
  if (item.description && typeof item.description === "object") {
    return item.description[lang] || item.description.ar || "";
  }
  if (typeof item.description === "string" && item.description.trim()) {
    return item.description;
  }
  const preset = ITEM_NOTES[item.id];
  if (preset) return preset[lang] || preset.ar;

  const fallbacks = {
    ar: "يُحضّر طازجاً عند الطلب بمكونات مختارة بعناية في Café Le 14 ليمنحك تجربة مذاق راقية.",
    fr: "Préparé à la minute avec des ingrédients sélectionnés avec soin au Café Le 14.",
    en: "Freshly crafted to order with carefully selected ingredients at Café Le 14.",
    it: "Preparato al momento con ingredienti selezionati con cura al Café Le 14."
  };
  return fallbacks[lang] || fallbacks.ar;
}

const ADD_BTN_TEXT = {
  ar: "أضف إلى الطلب",
  fr: "Ajouter à la commande",
  en: "Add to Order",
  it: "Aggiungi all'ordine"
};

export default function ItemDetailSheet({
  item,
  lang = "ar",
  isLight = false,
  disabled = false,
  onClose,
  onAdd
}) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!item) {
      setVisible(false);
      return;
    }
    const raf = requestAnimationFrame(() => setVisible(true));
    return () => cancelAnimationFrame(raf);
  }, [item]);

  if (!item) return null;

  const t = UI_TEXT[lang] || UI_TEXT.ar;
  const isRtl = lang === "ar";
  const title = getLocalizedItemName(item, lang);
  const subtitle = getLocalizedItemSubtitle(item, lang);
  const categoryLabel =
    CATEGORY_TRANSLATIONS[item.category]?.[lang] || item.category;
  const description = getItemDescription(item, lang);

  const handleDismiss = () => {
    setVisible(false);
    setTimeout(() => onClose?.(), 220);
  };

  const handleAddAction = () => {
    setVisible(false);
    setTimeout(() => {
      onClose?.();
      onAdd?.(item);
    }, 140);
  };

  return (
    <div
      dir={isRtl ? "rtl" : "ltr"}
      onClick={handleDismiss}
      style={{
        opacity: visible ? 1 : 0,
        transition: "opacity 240ms ease"
      }}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 p-3 sm:p-4 select-none"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          transform: visible
            ? "translate3d(0, 0, 0) scale(1)"
            : "translate3d(0, 48px, 0) scale(0.96)",
          opacity: visible ? 1 : 0,
          transition:
            "transform 360ms cubic-bezier(0.22, 1.12, 0.36, 1), opacity 220ms ease",
          willChange: "transform, opacity"
        }}
        className={cn(
          "w-full max-w-sm rounded-[28px] overflow-hidden border shadow-[0_30px_70px_rgba(0,0,0,0.88)]",
          isLight
            ? "bg-[#FAF7F2] border-stone-300 text-stone-900"
            : "bg-[#121110] border-[#C8A252]/40 text-[#F5F1E8]"
        )}
      >
        {/* Product Hero Visual */}
        <div className="relative h-60 w-full overflow-hidden">
          <ProductVisual item={item} variant="hero" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-black/25 pointer-events-none" />

          <button
            type="button"
            onClick={handleDismiss}
            aria-label="Close"
            className="absolute top-3.5 right-3.5 z-20 w-9 h-9 rounded-full bg-black/65 border border-white/15 text-white flex items-center justify-center text-sm font-bold backdrop-blur-md active:scale-90"
          >
            ✕
          </button>

          <span className="absolute bottom-3.5 start-4 z-20 px-3 py-1 rounded-full text-[11px] font-bold bg-black/65 border border-[#C8A252]/40 text-[#E8CFA0] backdrop-blur-md">
            {categoryLabel}
          </span>
        </div>

        {/* Luxury Details Body */}
        <div className="p-5">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <MaskRevealUp as="h3" className="text-xl font-extrabold leading-snug">
                {title}
              </MaskRevealUp>
              {subtitle && (
                <p
                  className={cn(
                    "font-luxury text-sm mt-0.5",
                    isLight ? "text-stone-500" : "text-[#9C9386]"
                  )}
                >
                  {subtitle}
                </p>
              )}
            </div>

            <span
              dir="ltr"
              className={cn(
                "shrink-0 px-3 py-1.5 rounded-xl border text-sm font-extrabold tabular-nums",
                isLight
                  ? "bg-[#F3ECE0] border-[#C8A252]/45 text-[#7A5B1E]"
                  : "bg-[#1B1815] border-[#C8A252]/40 text-[#E8CFA0]"
              )}
            >
              <PriceFlow value={item.price} suffix={t.currency} />
            </span>
          </div>

          <MaskRevealUp
            delay={90}
            className={cn(
              "mt-3.5 text-sm leading-relaxed",
              isLight ? "text-stone-600" : "text-[#C5BEB2]"
            )}
          >
            {description}
          </MaskRevealUp>

          <button
            type="button"
            disabled={disabled}
            onClick={handleAddAction}
            className="mt-5 w-full py-3.5 rounded-2xl bg-gradient-to-b from-[#D7B363] to-[#B8903D] text-[#09090A] font-extrabold text-sm tracking-wide active:scale-[0.98] transition-transform shadow-[0_10px_24px_rgba(200,162,82,0.35)] disabled:opacity-50"
          >
            + {ADD_BTN_TEXT[lang] || ADD_BTN_TEXT.ar}
          </button>
        </div>
      </div>
    </div>
  );
}