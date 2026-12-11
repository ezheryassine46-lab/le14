import React, { useState, useEffect, useRef } from "react";
import ProductVisual from "./ProductVisual";
import PriceFlow from "./PriceFlow";
import { cn } from "../utils/cn";
import {
  UI_TEXT,
  SUGAR_TRANSLATIONS,
  EXTRAS_TRANSLATIONS,
  CATEGORY_TRANSLATIONS,
  getLocalizedItemName,
  formatTableLabel
} from "../data/translations";

const LAST_SUGAR_KEY = "le14_last_sugar_idx";

export default function QuickOrderSheet({
  item,
  table,
  lang = "ar",
  isLight = false,
  onClose,
  onOrderNow
}) {
  const t = UI_TEXT[lang] || UI_TEXT.ar;
  const sugarList = SUGAR_TRANSLATIONS[lang] || SUGAR_TRANSLATIONS.ar;
  const extrasList = EXTRAS_TRANSLATIONS[lang] || EXTRAS_TRANSLATIONS.ar;

  const [selectedOption, setSelectedOption] = useState(null);
  const [sugarIdx, setSugarIdx] = useState(() =>
    Number(localStorage.getItem(LAST_SUGAR_KEY) || 0)
  );
  const [selectedExtras, setSelectedExtras] = useState([]);
  const [customNote, setCustomNote] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [btnState, setBtnState] = useState("idle");

  const [dragY, setDragY] = useState(0);
  const startYRef = useRef(null);

  useEffect(() => {
    if (item) {
      setSelectedOption(item.options && item.options.length > 0 ? item.options[0] : null);
      setSugarIdx(Number(localStorage.getItem(LAST_SUGAR_KEY) || 0));
      setSelectedExtras([]);
      setCustomNote("");
      setQuantity(1);
      setBtnState("idle");
      setDragY(0);
    }
  }, [item]);

  if (!item) return null;

  const toggleExtra = (extra) => {
    setSelectedExtras((prev) =>
      prev.includes(extra) ? prev.filter((e) => e !== extra) : [...prev, extra]
    );
  };

  const unitPrice = selectedOption ? selectedOption.price : item.price;
  const totalPrice = (unitPrice || 0) * quantity;

  const handleTouchStart = (e) => {
    startYRef.current = e.touches[0].clientY;
  };

  const handleTouchMove = (e) => {
    if (startYRef.current === null) return;
    const delta = e.touches[0].clientY - startYRef.current;
    if (delta > 0) setDragY(delta);
  };

  const handleTouchEnd = () => {
    if (dragY > 95) onClose();
    else setDragY(0);
    startYRef.current = null;
  };

  const handleSubmit = () => {
    if (btnState !== "idle") return;
    setBtnState("sending");

    if (item.askSugar) {
      localStorage.setItem(LAST_SUGAR_KEY, String(sugarIdx));
    }

    // Send Arabic sugar label to barman POS while keeping localized note
    const barmanSugar = SUGAR_TRANSLATIONS.ar[sugarIdx] || "عادي";
    const notesParts = [];
    if (item.askSugar) notesParts.push(`سكر: ${barmanSugar}`);
    if (selectedExtras.length > 0) notesParts.push(selectedExtras.join(" + "));
    if (customNote.trim()) notesParts.push(customNote.trim());

    const entry = {
      id: item.id,
      name: item.name,
      subtitle: item.subtitle,
      optionLabel: selectedOption ? selectedOption.label : null,
      sugar: notesParts.length > 0 ? notesParts.join(" • ") : null,
      quantity,
      unitPrice: unitPrice || 0,
      subtotal: totalPrice
    };

    setTimeout(() => setBtnState("done"), 180);
    setTimeout(() => {
      onOrderNow(entry);
    }, 400);
  };

  const displayName = getLocalizedItemName(item, lang);
  const displayCat =
    CATEGORY_TRANSLATIONS[item.category]?.[lang] || item.category;
  const displayTable = formatTableLabel(table, lang);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        dir={lang === "ar" ? "rtl" : "ltr"}
        onClick={(e) => e.stopPropagation()}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        style={{
          transform: `translateY(${dragY}px)`,
          transition: dragY > 0 ? "none" : "transform 280ms cubic-bezier(0.22, 1, 0.36, 1)"
        }}
        className={cn(
          "w-full max-w-md max-h-[88vh] flex flex-col rounded-t-3xl border-t border-[#C8A252]/45 shadow-2xl",
          isLight
            ? "bg-[#FAF7F2] text-stone-900"
            : "bg-[#141312] text-[#F5F1E8]"
        )}
      >
        {/* Header */}
        <div
          className={cn(
            "px-5 pt-3.5 pb-3 border-b shrink-0",
            isLight ? "border-stone-200" : "border-white/[0.08]"
          )}
        >
          <div className="w-11 h-1 bg-current opacity-20 rounded-full mx-auto mb-3.5" />
          <div className="flex items-center gap-3.5">
            <div className="w-16 h-16 shrink-0 overflow-hidden rounded-2xl">
              <ProductVisual item={item} variant="sheet" />
            </div>

            <div className="flex-1 min-w-0">
              <span className="text-xs font-semibold text-[#C8A252] block">
                {displayCat}
              </span>
              <h3 className="text-lg font-extrabold mt-0.5 truncate">{displayName}</h3>
              <div className="flex items-center gap-2 text-xs opacity-75 mt-0.5">
                <PriceFlow
                  value={totalPrice}
                  suffix={t.currency}
                  className="font-extrabold text-sm text-[#C8A252]"
                />
                <span>•</span>
                <span>{displayTable}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="w-9 h-9 shrink-0 rounded-full bg-current/10 flex items-center justify-center text-xs active:scale-90"
            >
              ✕
            </button>
          </div>
        </div>

        {/* Scrollable Middle Options */}
        <div className="px-5 py-4 overflow-y-auto space-y-5 flex-1">
          {item.options && item.options.length > 0 && (
            <div>
              <label className="block text-xs font-bold mb-2">{t.sizeLabel}</label>
              <div className="grid grid-cols-2 gap-2">
                {item.options.map((opt) => {
                  const active = selectedOption?.label === opt.label;
                  return (
                    <button
                      key={opt.label}
                      type="button"
                      onClick={() => setSelectedOption(opt)}
                      className={cn(
                        "py-2.5 px-3 rounded-xl text-xs font-bold border transition-all active:scale-95 flex items-center justify-between",
                        active
                          ? "bg-[#C8A252]/20 border-[#C8A252]"
                          : isLight
                          ? "bg-white border-stone-200 text-stone-600"
                          : "bg-white/[0.03] border-white/[0.08] text-[#9C9386]"
                      )}
                    >
                      <span>{opt.label}</span>
                      <span className="text-[#C8A252] tabular-nums">
                        {opt.price} {t.currency}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {item.askSugar && (
            <div>
              <label className="block text-xs font-bold mb-2">{t.sugarLabel}</label>
              <div className="grid grid-cols-4 gap-2">
                {sugarList.map((sugar, idx) => {
                  const active = sugarIdx === idx;
                  return (
                    <button
                      key={sugar}
                      type="button"
                      onClick={() => setSugarIdx(idx)}
                      className={cn(
                        "py-2 px-1.5 rounded-xl text-xs border text-center transition-all active:scale-95",
                        active
                          ? "bg-[#C8A252] text-[#09090A] border-[#C8A252] font-extrabold"
                          : isLight
                          ? "bg-white border-stone-200 text-stone-600"
                          : "bg-white/[0.03] border-white/[0.08] text-[#9C9386]"
                      )}
                    >
                      {sugar}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-bold mb-2">{t.extrasLabel}</label>
            <div className="flex flex-wrap gap-2 mb-2.5">
              {extrasList.map((extra) => {
                const active = selectedExtras.includes(extra);
                return (
                  <button
                    key={extra}
                    type="button"
                    onClick={() => toggleExtra(extra)}
                    className={cn(
                      "px-3 py-1.5 rounded-full text-xs border transition-all active:scale-95",
                      active
                        ? "bg-[#C8A252]/20 border-[#C8A252] text-[#C8A252] font-bold"
                        : isLight
                        ? "bg-white border-stone-200 text-stone-600"
                        : "bg-white/[0.03] border-white/[0.08] text-[#9C9386]"
                    )}
                  >
                    {active ? `✓ ${extra}` : `+ ${extra}`}
                  </button>
                );
              })}
            </div>
            <input
              type="text"
              value={customNote}
              onChange={(e) => setCustomNote(e.target.value)}
              placeholder={t.notePlaceholder}
              className={cn(
                "w-full px-3.5 py-2.5 rounded-xl border text-xs outline-none focus:border-[#C8A252]",
                isLight
                  ? "bg-white border-stone-200 text-stone-900 placeholder:text-stone-400"
                  : "bg-[#09090A] border-white/[0.1] text-[#F5F1E8] placeholder:text-[#9C9386]/60"
              )}
            />
          </div>

          <div
            className={cn(
              "flex items-center justify-between border rounded-2xl px-4 py-2.5",
              isLight ? "bg-white border-stone-200" : "bg-white/[0.03] border-white/[0.08]"
            )}
          >
            <span className="text-xs font-bold">{t.qtyLabel}</span>
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="w-8 h-8 rounded-full border border-[#C8A252]/50 text-[#C8A252] font-bold flex items-center justify-center active:scale-90"
              >
                −
              </button>
              <PriceFlow value={quantity} className="font-extrabold text-base w-5 justify-center" />
              <button
                type="button"
                onClick={() => setQuantity((q) => q + 1)}
                className="w-8 h-8 rounded-full bg-[#C8A252] text-[#09090A] font-extrabold flex items-center justify-center active:scale-90"
              >
                +
              </button>
            </div>
          </div>
        </div>

        {/* Fixed Thumb-Zone CTA */}
        <div
          className={cn(
            "px-5 py-4 border-t shrink-0",
            isLight ? "border-stone-200 bg-[#FAF7F2]" : "border-white/[0.08] bg-[#141312]"
          )}
        >
          <button
            type="button"
            disabled={btnState !== "idle"}
            onClick={handleSubmit}
            className={cn(
              "w-full py-3.5 rounded-2xl font-extrabold text-sm tracking-wide transition-all duration-300 flex items-center justify-center gap-2",
              btnState === "done"
                ? "bg-[#1A5F63] text-[#F5F1E8]"
                : "bg-[#C8A252] text-[#09090A] active:scale-[0.98]"
            )}
          >
            {btnState === "sending" && (
              <span className="w-4 h-4 border-2 border-[#09090A]/30 border-t-[#09090A] rounded-full animate-spin" />
            )}
            {btnState === "done" && <span>{t.sentDone}</span>}
            {btnState === "idle" && (
              <>
                <span>
                  {t.orderNowTo} {displayTable}
                </span>
                <span>•</span>
                <PriceFlow value={totalPrice} suffix={t.currency} />
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}