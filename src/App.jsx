import React, { useState, useEffect, useMemo, useRef } from "react";
import logoImg from "./assets/logo.png";
import {
  subscribeToMenu,
  createTableOrder,
  subscribeToOrder,
  updateOrderStatus
} from "./services/menuService";
import { cn } from "./utils/cn";
import {
  LANGUAGES,
  UI_TEXT,
  CATEGORY_TRANSLATIONS,
  getLocalizedItemName,
  getLocalizedItemSubtitle,
  formatTableLabel
} from "./data/translations";
import {
  unlockAudio,
  playAddItem,
  playSendOrder,
  playOrderAccepted,
  playOrderRefused
} from "./utils/soundEffects";
import {
  initBgMusicAutoStart,
  toggleBgMusic,
  subscribeBgMusic
} from "./utils/bgMusic";
import ProductCard from "./components/ProductCard";
import EspressoSugarModal from "./components/EspressoSugarModal";
import BarmanView from "./components/BarmanView";
import RevealOnScroll from "./components/RevealOnScroll";
import AmbientBackground from "./components/AmbientBackground";
import NouveautesDiapo from "./components/NouveautesDiapo";
import DynamicIslandHeader from "./components/DynamicIslandHeader";
import ReceiptPrinter from "./components/ReceiptPrinter";
import DynamicText from "./components/DynamicText";
import PullCord from "./components/PullCord";
import PriceFlow from "./components/PriceFlow";
import SocialSelector from "./components/SocialSelector";

const CATEGORIES = [
  "الكل",
  "القهوة والباريستا",
  "أتاي ومشروبات ساخنة",
  "عصائر طازجة",
  "مشروبات باردة وموخيطو",
  "فطور ومخبوزات",
  "تحليات وزعزع"
];

function getTableFromUrl() {
  if (typeof window === "undefined") return "طاولة 1";
  const pathMatch = window.location.pathname.match(/\/table[-_/]?(\d+)/i);
  if (pathMatch && pathMatch[1]) {
    const num = Math.max(1, parseInt(pathMatch[1], 10));
    const canonical = `طاولة ${num}`;
    localStorage.setItem("le14_table", canonical);
    return canonical;
  }
  const params = new URLSearchParams(window.location.search);
  const queryTable = params.get("table") || params.get("t");
  if (queryTable) {
    const num = Math.max(1, parseInt(queryTable.replace(/\D/g, ""), 10) || 1);
    const canonical = `طاولة ${num}`;
    localStorage.setItem("le14_table", canonical);
    return canonical;
  }
  return localStorage.getItem("le14_table") || "طاولة 1";
}

function isEspressoItem(item) {
  if (!item) return false;
  return (
    item.id === "espresso" ||
    /espresso|إسبريسو|اسبريسو/i.test(`${item.id} ${item.name} ${item.subtitle || ""}`)
  );
}

class AppErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }
  static getDerivedStateFromError(error) {
    return { error };
  }
  render() {
    if (this.state.error) {
      return (
        <div className="min-h-screen bg-[#09090A] text-[#F5F1E8] p-6 flex flex-col items-center justify-center text-center">
          <p className="text-[#C8A252] font-bold text-lg mb-2">Café Le 14</p>
          <p className="text-xs text-red-400 font-mono max-w-md break-words">
            {String(this.state.error.message || this.state.error)}
          </p>
        </div>
      );
    }
    return this.props.children;
  }
}

function CafeLe14App() {
  if (typeof window !== "undefined" && window.location.pathname === "/barman") {
    return <BarmanView />;
  }

  const [lang, setLang] = useState(
    () => localStorage.getItem("le14_lang") || "ar"
  );
  const [isLight, setIsLight] = useState(
    () => localStorage.getItem("le14_theme") === "light"
  );
  const [table] = useState(() => getTableFromUrl());
  const [musicPlaying, setMusicPlaying] = useState(false);

  const t = UI_TEXT[lang] || UI_TEXT.ar;
  const isRtl = lang === "ar";

  useEffect(() => {
    initBgMusicAutoStart();
    const unsub = subscribeBgMusic(({ isPlaying }) => {
      setMusicPlaying(isPlaying);
    });
    return () => unsub();
  }, []);

  const handleToggleMusic = () => {
    unlockAudio();
    toggleBgMusic();
  };

  const handleLanguageChange = (code) => {
    unlockAudio();
    playAddItem(1.1);
    setLang(code);
    localStorage.setItem("le14_lang", code);
  };

  const handleThemeToggle = (nextLight) => {
    setIsLight(nextLight);
    localStorage.setItem("le14_theme", nextLight ? "light" : "dark");
  };

  const [menu, setMenu] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState("الكل");
  const [searchQuery, setSearchQuery] = useState("");
  const [espressoPromptItem, setEspressoPromptItem] = useState(null);

  const [draftItems, setDraftItems] = useState([]);
  const [sendingOrder, setSendingOrder] = useState(false);

  const [activeOrderId, setActiveOrderId] = useState(
    () => localStorage.getItem("le14_active_order_id") || null
  );
  const [liveOrder, setLiveOrder] = useState(null);
  const [ticketTorn, setTicketTorn] = useState(false);
  const [reprintTrigger, setReprintTrigger] = useState(0);
  const [toastMsg, setToastMsg] = useState("");

  const prevStatusRef = useRef(null);

  const showToast = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(""), 3000);
  };

  useEffect(() => {
    const unsub = subscribeToMenu((items) => {
      setMenu(items.filter((i) => i.available !== false));
      setLoading(false);
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    if (!activeOrderId) {
      setLiveOrder(null);
      prevStatusRef.current = null;
      return;
    }

    const unsub = subscribeToOrder(activeOrderId, (orderData) => {
      if (!orderData) return;

      const prevStatus = prevStatusRef.current;
      const nextStatus = orderData.status;

      if (prevStatus && prevStatus !== nextStatus) {
        if (nextStatus === "confirmed") {
          playOrderAccepted();
          showToast(t.orderAcceptedToast);
        } else if (nextStatus === "rejected") {
          playOrderRefused();
          showToast(t.orderRefusedToast);
        }
      }
      prevStatusRef.current = nextStatus;

      if (nextStatus === "cancelled" || nextStatus === "completed") {
        localStorage.removeItem("le14_active_order_id");
        setActiveOrderId(null);
        setLiveOrder(null);
        setTicketTorn(false);
      } else if (nextStatus === "rejected") {
        setLiveOrder(orderData);
        setTimeout(() => {
          localStorage.removeItem("le14_active_order_id");
          setActiveOrderId(null);
          setLiveOrder(null);
          setTicketTorn(false);
        }, 4200);
      } else {
        setLiveOrder(orderData);
      }
    });

    return () => unsub();
  }, [activeOrderId, t.orderAcceptedToast, t.orderRefusedToast]);

  const isOrderPending = liveOrder?.status === "pending";

  const appendDraftItem = (item, sugarNote = null) => {
    unlockAudio();
    playAddItem();
    const unitPrice = Number(item.price) || 0;
    const draftKey = sugarNote ? `${item.id}__${sugarNote}` : item.id;

    setDraftItems((prev) => {
      const existing = prev.find((entry) => entry.draftKey === draftKey);
      if (existing) {
        return prev.map((entry) =>
          entry.draftKey === draftKey
            ? {
                ...entry,
                quantity: entry.quantity + 1,
                subtotal: (entry.quantity + 1) * unitPrice
              }
            : entry
        );
      }
      return [
        ...prev,
        {
          draftKey,
          id: item.id,
          name: item.name,
          subtitle: item.subtitle || "",
          sugar: sugarNote,
          quantity: 1,
          unitPrice,
          subtotal: unitPrice
        }
      ];
    });
  };

  const handleSelectMenuItem = (item) => {
    unlockAudio();
    if (isOrderPending) {
      showToast(t.pendingLock);
      return;
    }
    if (isEspressoItem(item)) {
      playAddItem(0.9);
      setEspressoPromptItem(item);
      return;
    }
    appendDraftItem(item, null);
  };

  const handleConfirmEspresso = (item, sugarAmount) => {
    const sugarNote =
      sugarAmount === 0 ? "بلا سكر (0)" : `سكر: ${sugarAmount}`;
    appendDraftItem(item, sugarNote);
    setEspressoPromptItem(null);
  };

  const draftTotal = useMemo(
    () => draftItems.reduce((sum, i) => sum + (i.subtotal || 0), 0),
    [draftItems]
  );

  const draftCount = useMemo(
    () => draftItems.reduce((sum, i) => sum + (i.quantity || 0), 0),
    [draftItems]
  );

  const handleSafiSubmit = async () => {
    if (draftItems.length === 0 || sendingOrder || isOrderPending) return;
    unlockAudio();
    setSendingOrder(true);
    playSendOrder();

    const itemsSnapshot = draftItems.map(({ draftKey, ...rest }) => rest);
    const totalSnapshot = draftTotal;

    const optimisticOrder = {
      id: "opt_" + Date.now(),
      table,
      items: itemsSnapshot,
      total: totalSnapshot,
      status: "pending",
      createdAt: Date.now()
    };

    setDraftItems([]);
    setTicketTorn(false);
    setLiveOrder(optimisticOrder);
    prevStatusRef.current = "pending";

    try {
      const orderId = await createTableOrder({
        table,
        items: itemsSnapshot,
        total: totalSnapshot
      });
      localStorage.setItem("le14_active_order_id", orderId);
      setActiveOrderId(orderId);
    } catch {
      setLiveOrder(null);
      setDraftItems(draftItems);
      showToast(t.orderError);
    } finally {
      setSendingOrder(false);
    }
  };

  const handleCancelOrder = async () => {
    const idToCancel = activeOrderId;
    unlockAudio();
    playOrderRefused();
    localStorage.removeItem("le14_active_order_id");
    setActiveOrderId(null);
    setLiveOrder(null);
    setTicketTorn(false);
    showToast(t.orderCancelled);

    if (idToCancel && !String(idToCancel).startsWith("opt_")) {
      await updateOrderStatus(idToCancel, "cancelled");
    }
  };

  const featuredItems = useMemo(() => menu.filter((i) => i.featured), [menu]);

  const filteredItems = useMemo(() => {
    return menu.filter((item) => {
      const matchCat =
        selectedCategory === "الكل" || item.category === selectedCategory;
      const q = searchQuery.trim().toLowerCase();
      const localizedName = getLocalizedItemName(item, lang).toLowerCase();
      const matchSearch =
        !q ||
        item.name.toLowerCase().includes(q) ||
        localizedName.includes(q) ||
        (item.subtitle && item.subtitle.toLowerCase().includes(q));
      return matchCat && matchSearch;
    });
  }, [menu, selectedCategory, searchQuery, lang]);

  const displayTable = formatTableLabel(table, lang);
  const showSafiBar = draftItems.length > 0 && !liveOrder;

  return (
    <div
      dir={isRtl ? "rtl" : "ltr"}
      onPointerDownCapture={unlockAudio}
      className={cn(
        "relative min-h-screen pb-44 transition-colors duration-500 selection:bg-[#C8A252] selection:text-[#09090A] overflow-x-hidden",
        isLight
          ? "bg-[#F7F3EB] text-stone-900"
          : "bg-[#09090A] text-[#F5F1E8]"
      )}
    >
      {!isLight && <AmbientBackground />}

      {/* Always-Alive Morphing Dynamic Island */}
      <DynamicIslandHeader
        table={table}
        lang={lang}
        isLight={isLight}
        liveOrder={liveOrder}
        draftCount={draftCount}
        draftTotal={draftTotal}
        ticketTorn={ticketTorn}
        musicPlaying={musicPlaying}
        onToggleMusic={handleToggleMusic}
        onShowTicket={() => {
          setTicketTorn(false);
          setReprintTrigger((n) => n + 1);
        }}
        onCancelOrder={handleCancelOrder}
      />

      <div className="relative z-10 max-w-md mx-auto px-4 pt-14">
        <header className="relative pt-2 pb-4">
          <div className="flex items-start justify-between gap-2">
            {/* Left Controls: Language Switcher + Lounge Music Button */}
            <div className="flex items-center gap-2 pt-3">
              <div
                dir="ltr"
                className={cn(
                  "inline-flex items-center p-1 rounded-full border",
                  isLight
                    ? "bg-white border-stone-200"
                    : "bg-[#141312] border-white/[0.08]"
                )}
              >
                {LANGUAGES.map((l) => {
                  const active = lang === l.code;
                  return (
                    <button
                      key={l.code}
                      type="button"
                      onClick={() => handleLanguageChange(l.code)}
                      className={cn(
                        "px-2.5 py-1 rounded-full text-[11px] font-extrabold transition-colors",
                        active
                          ? "bg-[#C8A252] text-[#09090A]"
                          : isLight
                          ? "text-stone-500 hover:text-stone-900"
                          : "text-[#9C9386] hover:text-[#F5F1E8]"
                      )}
                    >
                      {l.label}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={handleToggleMusic}
                aria-label="Toggle Lounge Music"
                className={cn(
                  "w-8 h-8 rounded-full border flex items-center justify-center transition-all active:scale-90",
                  musicPlaying
                    ? "bg-[#C8A252]/15 border-[#C8A252]/60 text-[#C8A252]"
                    : isLight
                    ? "bg-white border-stone-200 text-stone-400"
                    : "bg-[#141312] border-white/[0.08] text-[#9C9386]"
                )}
              >
                {musicPlaying ? (
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-3.5 h-3.5">
                    <path d="M9 18V5l12-2v13" />
                    <circle cx="6" cy="18" r="3" />
                    <circle cx="18" cy="16" r="3" />
                  </svg>
                ) : (
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-3.5 h-3.5">
                    <path d="M9 18V5l12-2v13" />
                    <circle cx="6" cy="18" r="3" />
                    <circle cx="18" cy="16" r="3" />
                    <line x1="2" y1="2" x2="22" y2="22" />
                  </svg>
                )}
              </button>
            </div>

            <div className="-mt-2 -mx-2 shrink-0">
              <PullCord isLight={isLight} onToggle={handleThemeToggle} />
            </div>
          </div>

          <div className="flex flex-col items-center text-center -mt-6">
            <img
              src={logoImg}
              alt="Café Le 14"
              className="w-24 h-24 object-contain select-none"
            />

            <div className="mt-1">
              <DynamicText
                words={[
                  { text: "Café Le 14", lang: "fr" },
                  { text: "Benvenuto", lang: "it" },
                  { text: "Bienvenue", lang: "fr" },
                  { text: "Welcome", lang: "en" },
                  { text: "Élégance", lang: "fr" },
                  { text: "Qualità", lang: "it" }
                ]}
                interval={3400}
                className="font-luxury text-2xl font-bold text-[#C8A252] tracking-wide"
              />
            </div>
            <p
              className={cn(
                "font-luxury text-xs tracking-[0.22em] uppercase mt-0.5",
                isLight ? "text-stone-500" : "text-[#9C9386]"
              )}
            >
              Salon de Thé • Lounge
            </p>
          </div>
        </header>

        {toastMsg && (
          <div
            className={cn(
              "fixed top-16 left-4 right-4 max-w-md mx-auto z-50 rounded-xl border px-4 py-3 text-sm font-bold text-center shadow-2xl",
              isLight
                ? "bg-white border-[#C8A252] text-stone-900"
                : "bg-[#141312] border-[#C8A252]/60 text-[#F5F1E8]"
            )}
          >
            {toastMsg}
          </div>
        )}

        {!loading && featuredItems.length > 0 && (
          <NouveautesDiapo items={featuredItems} onSelect={handleSelectMenuItem} />
        )}

        {/* Sticky Search + Category Bar */}
        <div
          className={cn(
            "sticky top-14 z-30 mb-6 rounded-2xl backdrop-blur-xl border p-3 space-y-2.5",
            isLight
              ? "bg-[#FAF7F2]/92 border-stone-200"
              : "bg-[#141312]/90 border-white/[0.08]"
          )}
        >
          <div className="relative">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t.searchPlaceholder}
              className={cn(
                "w-full py-2.5 rounded-xl border text-sm outline-none focus:border-[#C8A252]",
                isRtl ? "pr-10 pl-8" : "pl-10 pr-8",
                isLight
                  ? "bg-white border-stone-200 text-stone-900 placeholder:text-stone-400"
                  : "bg-[#09090A] border-white/[0.08] text-[#F5F1E8] placeholder:text-[#9C9386]/65"
              )}
            />
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="#C8A252"
              strokeWidth="1.8"
              className={cn(
                "w-4 h-4 absolute top-1/2 -translate-y-1/2 pointer-events-none",
                isRtl ? "right-3.5" : "left-3.5"
              )}
            >
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" />
            </svg>
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className={cn(
                  "absolute top-1/2 -translate-y-1/2 text-sm opacity-70 hover:opacity-100",
                  isRtl ? "left-3" : "right-3"
                )}
              >
                ✕
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 overflow-x-auto snap-x snap-mandatory no-scrollbar">
            {CATEGORIES.map((cat) => {
              const active = selectedCategory === cat;
              const catLabel = CATEGORY_TRANSLATIONS[cat]?.[lang] || cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={cn(
                    "snap-start shrink-0 px-4 py-2 rounded-xl text-sm transition-colors active:scale-95",
                    active
                      ? "bg-[#C8A252] text-[#09090A] font-extrabold"
                      : isLight
                      ? "bg-white text-stone-600 border border-stone-200 hover:text-stone-900"
                      : "bg-[#09090A] text-[#9C9386] border border-white/[0.06] hover:text-[#F5F1E8]"
                  )}
                >
                  {catLabel}
                </button>
              );
            })}
          </div>
        </div>

        {!loading && (
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-extrabold">
              {CATEGORY_TRANSLATIONS[selectedCategory]?.[lang] || selectedCategory}
            </h2>
            <span
              className={cn(
                "text-xs font-semibold tabular-nums",
                isLight ? "text-stone-500" : "text-[#9C9386]"
              )}
            >
              {filteredItems.length} {t.itemsCount}
            </span>
          </div>
        )}

        {loading ? (
          <div className="grid grid-cols-2 gap-4">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div key={idx}>
                <div className="w-full aspect-[4/5] rounded-2xl skeleton-shimmer border border-white/[0.06]" />
                <div className="w-28 h-4 rounded skeleton-shimmer mt-3" />
                <div className="w-20 h-3.5 rounded skeleton-shimmer mt-2" />
              </div>
            ))}
          </div>
        ) : filteredItems.length === 0 ? (
          <div
            className={cn(
              "rounded-2xl border p-10 text-center text-sm",
              isLight
                ? "border-stone-200 bg-white text-stone-500"
                : "border-white/[0.08] bg-[#141312] text-[#9C9386]"
            )}
          >
            {t.noResults}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-x-4 gap-y-7">
            {filteredItems.map((item, index) => {
              const totalQtyForItem = draftItems
                .filter((d) => d.id === item.id)
                .reduce((sum, d) => sum + d.quantity, 0);

              return (
                <RevealOnScroll
                  key={item.id}
                  delay={(index % 2) * 90}
                  className="w-full"
                >
                  <ProductCard
                    item={item}
                    title={getLocalizedItemName(item, lang)}
                    subtitle={getLocalizedItemSubtitle(item, lang)}
                    price={item.price}
                    currency={t.currency}
                    badge={item.featured ? t.signature : null}
                    addedQty={totalQtyForItem}
                    addedLabel={t.addedToOrder}
                    disabled={isOrderPending}
                    isLight={isLight}
                    onClick={() => handleSelectMenuItem(item)}
                  />
                </RevealOnScroll>
              );
            })}
          </div>
        )}

        <SocialSelector />
      </div>

      {/* Single Bottom "صافي" Action Bar */}
      <div
        dir={isRtl ? "rtl" : "ltr"}
        className={cn(
          "fixed bottom-4 left-4 right-4 max-w-md mx-auto z-40 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]",
          showSafiBar
            ? "translate-y-0 opacity-100 pointer-events-auto"
            : "translate-y-28 opacity-0 pointer-events-none"
        )}
      >
        <div
          className={cn(
            "rounded-2xl border p-3 shadow-[0_20px_50px_rgba(0,0,0,0.85)] backdrop-blur-2xl flex items-center gap-3",
            isLight
              ? "bg-[#FAF7F2]/95 border-[#C8A252] text-stone-900"
              : "bg-[#141312]/95 border-[#C8A252]/60 text-[#F5F1E8]"
          )}
        >
          <button
            type="button"
            onClick={() => setDraftItems([])}
            className="px-2.5 py-2 rounded-xl text-xs font-bold opacity-70 hover:opacity-100"
          >
            {t.clearDraft}
          </button>

          <div className="flex-1">
            <span className="text-[11px] opacity-75 block tabular-nums">
              {displayTable} • {draftCount} {t.itemsCount}
            </span>
            <PriceFlow
              value={draftTotal}
              suffix={t.currency}
              className="text-base font-extrabold text-[#C8A252]"
            />
          </div>

          <button
            type="button"
            disabled={sendingOrder}
            onClick={handleSafiSubmit}
            className="px-7 py-3 rounded-xl bg-[#C8A252] text-[#09090A] font-extrabold text-base tracking-wide active:scale-95 transition-transform shadow-lg"
          >
            {t.safiBtn}
          </button>
        </div>
      </div>

      <EspressoSugarModal
        item={espressoPromptItem}
        lang={lang}
        isLight={isLight}
        onClose={() => setEspressoPromptItem(null)}
        onConfirmEspresso={handleConfirmEspresso}
      />

      {liveOrder && !ticketTorn && (
        <ReceiptPrinter
          order={liveOrder}
          lang={lang}
          reprintTrigger={reprintTrigger}
          onCancelConfirmed={handleCancelOrder}
          onTearComplete={() => setTicketTorn(true)}
        />
      )}
    </div>
  );
}

export default function App() {
  return (
    <AppErrorBoundary>
      <CafeLe14App />
    </AppErrorBoundary>
  );
}