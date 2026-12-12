import React, { useState, useEffect, useMemo, useRef } from "react";
import * as menuService from "./services/menuService";
import { cn } from "./utils/cn";
import {
  LANGUAGES,
  UI_TEXT,
  getLocalizedItemName,
  getLocalizedItemSubtitle,
  formatTableLabel
} from "./data/translations";
import {
  unlockAudio,
  playAddItem,
  playSendOrder,
  playOrderAccepted,
  playOrderRefused,
  playErrorSound
} from "./utils/soundEffects";
import {
  initBgMusicAutoStart,
  toggleBgMusic,
  subscribeBgMusic
} from "./utils/bgMusic";
import TransparentLogo from "./components/TransparentLogo";
import ProductCard from "./components/ProductCard";
import EspressoSugarModal from "./components/EspressoSugarModal";
import BarmanView from "./components/BarmanView";
import AmbientBackground from "./components/AmbientBackground";
import DynamicIslandHeader from "./components/DynamicIslandHeader";
import ReceiptPrinter from "./components/ReceiptPrinter";
import DynamicText from "./components/DynamicText";
import PullCord from "./components/PullCord";
import PriceFlow from "./components/PriceFlow";
import SocialSelector from "./components/SocialSelector";
import MaskRevealUp from "./components/smoothui/MaskRevealUp";
import GlassCard from "./components/smoothui/GlassCard";
import AppleInvites from "./components/smoothui/AppleInvites";
import GooeyPopover from "./components/smoothui/GooeyPopover";
import ItemDetailSheet from "./components/smoothui/ItemDetailSheet";
import OrderStatusSheet from "./components/smoothui/OrderStatusSheet";

const {
  subscribeToMenu,
  createTableOrder,
  subscribeToOrder,
  updateOrderStatus,
  blockTableInDb,
  subscribeToTableBlock
} = menuService;

const GOOEY_LABELS = {
  ar: { cancel: "إلغاء", confirm: "تأكيد" },
  fr: { cancel: "Annuler", confirm: "Confirmer" },
  en: { cancel: "Cancel", confirm: "Confirm" },
  it: { cancel: "Annulla", confirm: "Conferma" }
};

const FALLBACK_LANGUAGES = [
  { code: "ar", label: "عربي" },
  { code: "fr", label: "Français" },
  { code: "en", label: "English" },
  { code: "it", label: "Italiano" }
];

const LANG_FULL_NAMES = {
  ar: "العربية",
  fr: "Français",
  en: "English",
  it: "Italiano"
};

const MENU_SECTION_TITLE = {
  ar: "قائمة المشروبات والحلويات",
  fr: "La Carte",
  en: "Our Menu",
  it: "Il Nostro Menu"
};

const LIVE_DOCK_COPY = {
  ar: {
    pendingTitle: "في انتظار قبول البارمان...",
    confirmedTitle: "تم قبول الطلب • قيد التحضير ✓",
    cancelOrder: "إلغاء الطلب",
    viewTicket: "عرض التذكرة"
  },
  fr: {
    pendingTitle: "En attente du barman...",
    confirmedTitle: "Acceptée • Préparation ✓",
    cancelOrder: "Annuler la commande",
    viewTicket: "Voir le ticket"
  },
  en: {
    pendingTitle: "Awaiting barman...",
    confirmedTitle: "Accepted • Preparing ✓",
    cancelOrder: "Cancel Order",
    viewTicket: "View Ticket"
  },
  it: {
    pendingTitle: "In attesa del barman...",
    confirmedTitle: "Accettato • In preparazione ✓",
    cancelOrder: "Annulla ordine",
    viewTicket: "Vedi scontrino"
  }
};

const STRIKES_STORAGE_KEY = "le14_cancel_strikes_v1";
const MAX_STRIKES_BEFORE_BARMAN_NOTICE = 3;
const STRIKE_WINDOW_MS = 45 * 60 * 1000;

function recordOrderStrike() {
  try {
    const raw = localStorage.getItem(STRIKES_STORAGE_KEY);
    const list = raw ? JSON.parse(raw) : [];
    const now = Date.now();
    const valid = Array.isArray(list)
      ? list.filter((ts) => typeof ts === "number" && now - ts < STRIKE_WINDOW_MS)
      : [];
    valid.push(now);
    localStorage.setItem(STRIKES_STORAGE_KEY, JSON.stringify(valid));
    return valid.length;
  } catch {
    return 1;
  }
}

function clearLocalStrikes() {
  try {
    localStorage.removeItem(STRIKES_STORAGE_KEY);
  } catch {}
}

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

/* Vertical Big-Touch Liquid Glass Language Menu */
function LiquidLanguagePill({ lang, isLight, onSelectLang }) {
  const [expanded, setExpanded] = useState(false);
  const pillRef = useRef(null);
  const langOptions =
    Array.isArray(LANGUAGES) && LANGUAGES.length > 0
      ? LANGUAGES
      : FALLBACK_LANGUAGES;
  const current =
    langOptions.find((item) => item.code === lang) || langOptions[0];

  useEffect(() => {
    if (!expanded) return;
    const handleOutside = (e) => {
      if (pillRef.current && !pillRef.current.contains(e.target)) {
        setExpanded(false);
      }
    };
    document.addEventListener("pointerdown", handleOutside);
    return () => document.removeEventListener("pointerdown", handleOutside);
  }, [expanded]);

  return (
    <div ref={pillRef} dir="ltr" className="relative z-30 select-none">
      {!expanded ? (
        <button
          type="button"
          aria-label="Change Language"
          onClick={() => {
            unlockAudio();
            playAddItem();
            setExpanded(true);
          }}
          style={{
            boxShadow: isLight
              ? "0 10px 26px rgba(28, 25, 23, 0.12), inset 0 1px 0 rgba(255,255,255,0.9)"
              : "0 14px 34px rgba(0, 0, 0, 0.75), inset 0 1px 0 rgba(255, 255, 255, 0.14)"
          }}
          className={cn(
            "backdrop-blur-2xl border rounded-full flex items-center gap-2 px-3.5 py-2 text-xs font-extrabold active:scale-90 transition-transform",
            isLight
              ? "bg-[#FAF7F2]/95 border-stone-300/90 text-stone-900"
              : "bg-[#11100E]/95 border-white/15 text-[#F5F1E8]"
          )}
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="#C8A252"
            strokeWidth="2"
            className="w-4 h-4 shrink-0"
          >
            <circle cx="12" cy="12" r="9" />
            <path d="M3.6 9h16.8M3.6 15h16.8M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" />
          </svg>
          <span>{current.label}</span>
          <span className="text-[10px] opacity-60">▾</span>
        </button>
      ) : (
        <div
          style={{
            boxShadow: isLight
              ? "0 18px 42px rgba(28, 25, 23, 0.2), inset 0 1px 0 rgba(255,255,255,0.95)"
              : "0 22px 50px rgba(0, 0, 0, 0.9), inset 0 1px 0 rgba(255, 255, 255, 0.16)"
          }}
          className={cn(
            "backdrop-blur-2xl border rounded-2xl p-1.5 flex flex-col gap-1.5 min-w-[138px]",
            "animate-[fadeIn_160ms_ease-out]",
            isLight
              ? "bg-[#FAF7F2]/98 border-stone-300 text-stone-900"
              : "bg-[#12110F]/98 border-white/20 text-[#F5F1E8]"
          )}
        >
          {langOptions.map((item) => {
            const active = item.code === lang;
            const fullName = LANG_FULL_NAMES[item.code] || item.label;
            return (
              <button
                key={item.code}
                type="button"
                onClick={() => {
                  setExpanded(false);
                  onSelectLang(item.code);
                }}
                className={cn(
                  "w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl text-xs font-extrabold transition-all active:scale-95",
                  active
                    ? "bg-gradient-to-b from-[#D7B363] to-[#B8903D] text-[#09090A] shadow-sm"
                    : isLight
                    ? "text-stone-700 hover:bg-stone-200/75"
                    : "text-[#D8D0C5] hover:bg-white/[0.08]"
                )}
              >
                <span>{fullName}</span>
                {active && <span className="text-[11px]">✓</span>}
              </button>
            );
          })}
        </div>
      )}
    </div>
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
  const [lang, setLang] = useState(
    () => localStorage.getItem("le14_lang") || "ar"
  );
  const [isLangSwitching, setIsLangSwitching] = useState(false);
  const [isLight, setIsLight] = useState(
    () => localStorage.getItem("le14_theme") === "light"
  );
  const [table] = useState(() => getTableFromUrl());
  const [musicPlaying, setMusicPlaying] = useState(false);
  const [remoteTableBlock, setRemoteTableBlock] = useState(null);

  const t = UI_TEXT[lang] || UI_TEXT.ar;
  const gooeyText = GOOEY_LABELS[lang] || GOOEY_LABELS.ar;
  const dockCopy = LIVE_DOCK_COPY[lang] || LIVE_DOCK_COPY.ar;
  const isRtl = lang === "ar";

  useEffect(() => {
    initBgMusicAutoStart();
    const unsub = subscribeBgMusic(({ isPlaying }) => {
      setMusicPlaying(isPlaying);
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    if (typeof subscribeToTableBlock !== "function") return;
    const unsub = subscribeToTableBlock(table, (blockData) => {
      setRemoteTableBlock(blockData);
      if (!blockData) {
        clearLocalStrikes();
        setStatusNotice((prev) =>
          prev?.type === "too_many_cancels" ? null : prev
        );
      }
    });
    return () => unsub?.();
  }, [table]);

  const handleToggleMusic = () => {
    unlockAudio();
    playAddItem();
    toggleBgMusic();
  };

  const handleLanguageChange = (code) => {
    if (code === lang) return;
    unlockAudio();
    playAddItem();
    setIsLangSwitching(true);
    setTimeout(() => {
      setLang(code);
      localStorage.setItem("le14_lang", code);
      setTimeout(() => {
        setIsLangSwitching(false);
      }, 220);
    }, 90);
  };

  const handleThemeToggle = (nextLight) => {
    unlockAudio();
    playAddItem();
    setIsLight(nextLight);
    localStorage.setItem("le14_theme", nextLight ? "light" : "dark");
  };

  const [menu, setMenu] = useState([]);
  const [loading, setLoading] = useState(true);
  const [espressoPromptItem, setEspressoPromptItem] = useState(null);
  const [detailSheetItem, setDetailSheetItem] = useState(null);
  const [statusNotice, setStatusNotice] = useState(null);

  const [draftItems, setDraftItems] = useState([]);
  const [sendingOrder, setSendingOrder] = useState(false);

  const [activeOrderId, setActiveOrderId] = useState(
    () => localStorage.getItem("le14_active_order_id") || null
  );
  const [liveOrder, setLiveOrder] = useState(null);
  const [ticketHidden, setTicketHidden] = useState(false);
  const [printTrigger, setPrintTrigger] = useState(0);
  const [toastMsg, setToastMsg] = useState("");

  const prevStatusRef = useRef(null);
  const handledRejectionIdRef = useRef(null);
  const userCancelledOrderIdRef = useRef(null);

  const showToast = (msg, isError = false) => {
    if (isError) {
      playErrorSound();
    }
    setToastMsg(msg);
    setTimeout(() => setToastMsg(""), 2800);
  };

  const isTableBlocked = () => {
    return Boolean(remoteTableBlock && remoteTableBlock.status === "blocked");
  };

  useEffect(() => {
    if (typeof subscribeToMenu !== "function") {
      setLoading(false);
      return;
    }
    const unsub = subscribeToMenu((items) => {
      setMenu(items.filter((i) => i.available !== false));
      setLoading(false);
    });
    return () => unsub?.();
  }, []);

  useEffect(() => {
    if (!activeOrderId || typeof subscribeToOrder !== "function") {
      setLiveOrder(null);
      prevStatusRef.current = null;
      return;
    }

    const triggerBarmanRefusalFlow = (orderKey) => {
      if (handledRejectionIdRef.current === orderKey) return;
      handledRejectionIdRef.current = orderKey;

      playOrderRefused();
      const strikes = recordOrderStrike();

      localStorage.removeItem("le14_active_order_id");
      setActiveOrderId(null);
      setLiveOrder(null);
      setTicketHidden(false);

      if (strikes >= MAX_STRIKES_BEFORE_BARMAN_NOTICE) {
        if (typeof blockTableInDb === "function") {
          blockTableInDb(table, "too_many_cancels").catch(() => {});
        }
        setStatusNotice({ type: "too_many_cancels", table });
      } else {
        setStatusNotice({ type: "rejected", table });
      }
    };

    const unsub = subscribeToOrder(activeOrderId, (orderData) => {
      if (!orderData) {
        if (
          prevStatusRef.current &&
          userCancelledOrderIdRef.current !== activeOrderId
        ) {
          triggerBarmanRefusalFlow(activeOrderId);
        }
        return;
      }

      const prevStatus = prevStatusRef.current;
      const nextStatus = orderData.status;

      // Play Apple Pay Original sound ONLY when barman accepts the order
      if (prevStatus && prevStatus !== nextStatus && nextStatus === "confirmed") {
        playOrderAccepted();
        showToast(t.orderAcceptedToast, false);
      }
      prevStatusRef.current = nextStatus;

      if (nextStatus === "completed") {
        localStorage.removeItem("le14_active_order_id");
        setActiveOrderId(null);
        setLiveOrder(null);
        setTicketHidden(false);
        return;
      }

      const isBarmanRefusal =
        nextStatus === "rejected" ||
        nextStatus === "refused" ||
        (nextStatus === "cancelled" &&
          userCancelledOrderIdRef.current !== activeOrderId);

      if (isBarmanRefusal) {
        triggerBarmanRefusalFlow(orderData.id || activeOrderId);
        return;
      }

      if (nextStatus === "cancelled") {
        localStorage.removeItem("le14_active_order_id");
        setActiveOrderId(null);
        setLiveOrder(null);
        setTicketHidden(false);
        return;
      }

      setLiveOrder(orderData);
    });

    return () => unsub?.();
  }, [activeOrderId, table, t.orderAcceptedToast]);

  const isOrderPending = liveOrder?.status === "pending";
  const isOrderConfirmed = liveOrder?.status === "confirmed";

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
    if (isTableBlocked()) {
      playErrorSound();
      setStatusNotice({ type: "too_many_cancels", table });
      return;
    }
    if (isOrderPending) {
      showToast(t.pendingLock, true);
      return;
    }
    if (isEspressoItem(item)) {
      playAddItem();
      setEspressoPromptItem(item);
      return;
    }
    appendDraftItem(item, null);
  };

  const handleLongPressItem = (item) => {
    unlockAudio();
    playAddItem();
    setDetailSheetItem(item);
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
    if (isTableBlocked()) {
      playErrorSound();
      setStatusNotice({ type: "too_many_cancels", table });
      return;
    }

    unlockAudio();
    setSendingOrder(true);
    playSendOrder();

    const itemsSnapshot = draftItems.map(({ draftKey, ...rest }) => rest);
    const totalSnapshot = draftTotal;
    const nowTs = Date.now();

    const optimisticOrder = {
      id: "opt_" + nowTs,
      table,
      items: itemsSnapshot,
      total: totalSnapshot,
      status: "pending",
      createdAt: nowTs
    };

    setDraftItems([]);
    setTicketHidden(false);
    setLiveOrder(optimisticOrder);
    prevStatusRef.current = "pending";
    setPrintTrigger((n) => n + 1);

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
      showToast(t.orderError, true);
    } finally {
      setSendingOrder(false);
    }
  };

  const handleCancelOrder = async () => {
    if (liveOrder && liveOrder.status !== "pending") {
      playErrorSound();
      return;
    }
    const idToCancel = activeOrderId;
    userCancelledOrderIdRef.current = idToCancel;
    unlockAudio();
    playOrderRefused();
    const strikes = recordOrderStrike();

    localStorage.removeItem("le14_active_order_id");
    setActiveOrderId(null);
    setLiveOrder(null);
    setTicketHidden(false);

    if (strikes >= MAX_STRIKES_BEFORE_BARMAN_NOTICE) {
      if (typeof blockTableInDb === "function") {
        blockTableInDb(table, "too_many_cancels").catch(() => {});
      }
      setStatusNotice({ type: "too_many_cancels", table });
    } else {
      showToast(t.orderCancelled, false);
    }

    if (
      idToCancel &&
      !String(idToCancel).startsWith("opt_") &&
      typeof updateOrderStatus === "function"
    ) {
      await updateOrderStatus(idToCancel, "cancelled");
    }
  };

  const featuredItems = useMemo(() => menu.filter((i) => i.featured), [menu]);

  const displayTable = formatTableLabel(table, lang);
  const showSafiBar = draftItems.length > 0 && !liveOrder;
  const isTicketOpen = Boolean(liveOrder && !ticketHidden);
  const showLiveOrderDock = Boolean(
    liveOrder && (isOrderPending || (isOrderConfirmed && ticketHidden))
  );
  const showSkeleton = loading || isLangSwitching;

  return (
    <div
      dir={isRtl ? "rtl" : "ltr"}
      onPointerDownCapture={unlockAudio}
      className={cn(
        "relative min-h-screen pb-40 transition-colors duration-300 selection:bg-[#C8A252] selection:text-[#09090A] overflow-x-hidden select-none [-webkit-touch-callout:none]",
        isLight
          ? "bg-[#F7F3EB] text-stone-900"
          : "bg-[#09090A] text-[#F5F1E8]"
      )}
    >
      <style>{`
        @keyframes le14HeroLogoExpand {
          0% {
            opacity: 0;
            transform: scale(0.76);
          }
          100% {
            opacity: 1;
            transform: scale(1);
          }
        }
        .le14-hero-logo-expand {
          animation: le14HeroLogoExpand 420ms cubic-bezier(0.22, 1.18, 0.36, 1) both;
        }
      `}</style>

      {!isLight && <AmbientBackground />}

      <DynamicIslandHeader
        table={table}
        lang={lang}
        isLight={isLight}
        liveOrder={liveOrder}
        draftCount={draftCount}
        draftTotal={draftTotal}
        ticketTorn={ticketHidden}
        musicPlaying={musicPlaying}
        onToggleMusic={handleToggleMusic}
        onShowTicket={() => {
          unlockAudio();
          playAddItem();
          setTicketHidden(false);
        }}
        onCancelOrder={handleCancelOrder}
      />

      <div className="relative z-10 max-w-md mx-auto px-4 pt-14">
        {/* Balanced Header: Vertical Language Pill | Expanding Crown Logo | Minimal PullCord */}
        <header className="relative pt-1 pb-4 flex flex-col items-center text-center">
          <div dir="ltr" className="absolute top-1.5 left-0 z-30">
            <LiquidLanguagePill
              lang={lang}
              isLight={isLight}
              onSelectLang={handleLanguageChange}
            />
          </div>

          <div dir="ltr" className="absolute top-0 right-0 z-20">
            <PullCord isLight={isLight} onToggle={handleThemeToggle} />
          </div>

          <div className="flex items-center justify-center le14-hero-logo-expand">
            <TransparentLogo
              alt="Café Le 14"
              className="w-24 h-24 object-contain select-none"
            />
          </div>

          <div className="-mt-1 min-w-[220px] h-7 flex items-center justify-center overflow-hidden">
            <DynamicText
              mode="cycle"
              words={[
                { text: "Café Le 14", lang: "fr" },
                { text: "Benvenuto", lang: "it" },
                { text: "Bienvenue", lang: "fr" },
                { text: "Welcome", lang: "en" },
                { text: "Café Le 14", lang: "fr" }
              ]}
              interval={2600}
              loop={true}
              className="font-luxury text-[22px] font-bold text-[#C8A252] tracking-wide whitespace-nowrap"
            />
          </div>

          <p
            className={cn(
              "font-luxury text-[10px] tracking-[0.24em] uppercase mt-0.5",
              isLight ? "text-stone-500" : "text-[#8E867B]"
            )}
          >
            Salon de Thé • Lounge
          </p>
        </header>

        {toastMsg && !isTicketOpen && !statusNotice && (
          <div
            className={cn(
              "fixed top-16 left-4 right-4 max-w-md mx-auto z-50 rounded-xl border px-4 py-3 text-sm font-bold text-center shadow-2xl",
              isLight
                ? "bg-white border-stone-300 text-stone-900"
                : "bg-[#141312] border-white/15 text-[#F5F1E8]"
            )}
          >
            {toastMsg}
          </div>
        )}

        {/* Featured Section */}
        {showSkeleton ? (
          <div className="mb-5">
            <div className="flex items-center justify-between mb-2">
              <div className="w-28 h-4 rounded skeleton-shimmer" />
              <div className="w-10 h-3 rounded skeleton-shimmer" />
            </div>
            <div className="h-[206px] flex items-center justify-center gap-3 overflow-hidden">
              <div className="w-[125px] h-[164px] rounded-[20px] skeleton-shimmer opacity-55" />
              <div className="w-[154px] h-[194px] rounded-[22px] skeleton-shimmer border border-[#C8A252]/30" />
              <div className="w-[125px] h-[164px] rounded-[20px] skeleton-shimmer opacity-55" />
            </div>
          </div>
        ) : (
          featuredItems.length > 0 && (
            <AppleInvites
              items={featuredItems}
              lang={lang}
              isLight={isLight}
              interval={3200}
              onSelect={handleSelectMenuItem}
              onLongPress={handleLongPressItem}
            />
          )
        )}

        {/* Clean Direct Menu Grid */}
        <div>
          {!showSkeleton && (
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-extrabold">
                <DynamicText
                  mode="morph"
                  text={MENU_SECTION_TITLE[lang] || MENU_SECTION_TITLE.ar}
                />
              </h2>
              <span
                className={cn(
                  "text-xs font-semibold tabular-nums",
                  isLight ? "text-stone-500" : "text-[#8E867B]"
                )}
              >
                {menu.length} {t.itemsCount}
              </span>
            </div>
          )}

          {showSkeleton ? (
            <div className="grid grid-cols-2 gap-4">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div key={idx}>
                  <div className="w-full aspect-[4/5] rounded-2xl skeleton-shimmer border border-white/[0.06]" />
                  <div className="w-28 h-4 rounded skeleton-shimmer mt-3" />
                  <div className="w-20 h-3.5 rounded skeleton-shimmer mt-2" />
                </div>
              ))}
            </div>
          ) : menu.length === 0 ? (
            <GlassCard
              radius={20}
              isLight={isLight}
              className="p-10 text-center text-sm opacity-75"
            >
              {t.noResults}
            </GlassCard>
          ) : (
            <div className="grid grid-cols-2 gap-x-4 gap-y-6">
              {menu.map((item, index) => {
                const uniqueKey = `${lang}-${item.dbKey || item.id}`;
                const totalQtyForItem = draftItems
                  .filter((d) => d.id === item.id)
                  .reduce((sum, d) => sum + d.quantity, 0);

                return (
                  <MaskRevealUp
                    key={uniqueKey}
                    delay={(index % 4) * 35}
                    duration={380}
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
                      disabled={isOrderPending}
                      isLight={isLight}
                      onClick={() => handleSelectMenuItem(item)}
                      onLongPress={handleLongPressItem}
                    />
                  </MaskRevealUp>
                );
              })}
            </div>
          )}
        </div>

        <SocialSelector />
      </div>

      {/* Liquid Glass Bottom Draft Bar (Safi) */}
      <div
        dir={isRtl ? "rtl" : "ltr"}
        style={{
          transform: showSafiBar
            ? "translate3d(0, 0, 0)"
            : "translate3d(0, 130%, 0)",
          opacity: showSafiBar ? 1 : 0,
          transition:
            "transform 360ms cubic-bezier(0.22, 1.12, 0.36, 1), opacity 240ms ease",
          willChange: "transform, opacity"
        }}
        className={cn(
          "fixed bottom-4 left-4 right-4 max-w-md mx-auto z-40",
          showSafiBar ? "pointer-events-auto" : "pointer-events-none"
        )}
      >
        <GlassCard radius={22} isLight={isLight} className="p-3">
          <div className="flex items-center gap-3">
            <GooeyPopover
              triggerLabel={t.clearDraft}
              cancelLabel={gooeyText.cancel}
              confirmLabel={gooeyText.confirm}
              isLight={isLight}
              onConfirm={() => {
                unlockAudio();
                playOrderRefused();
                setDraftItems([]);
              }}
            />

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
              className="px-7 py-3 rounded-xl bg-gradient-to-b from-[#D7B363] to-[#B8903D] text-[#09090A] font-extrabold text-base tracking-wide active:scale-95 transition-transform shadow-[0_8px_22px_rgba(200,162,82,0.38)]"
            >
              {t.safiBtn}
            </button>
          </div>
        </GlassCard>
      </div>

      {/* Floating Liquid Cancel / Ticket Dock (Always accessible at bottom, sits above printer backdrop when pending) */}
      {/* Floating Liquid Cancel / Ticket Dock (Zero dots, high-contrast solid glass) */}
      <div
        dir={isRtl ? "rtl" : "ltr"}
        style={{
          transform: showLiveOrderDock
            ? "translate3d(0, 0, 0)"
            : "translate3d(0, 130%, 0)",
          opacity: showLiveOrderDock ? 1 : 0,
          transition:
            "transform 360ms cubic-bezier(0.22, 1.12, 0.36, 1), opacity 240ms ease",
          willChange: "transform, opacity"
        }}
        className={cn(
          "fixed bottom-4 left-4 right-4 max-w-md mx-auto z-[60]",
          showLiveOrderDock ? "pointer-events-auto" : "pointer-events-none"
        )}
      >
        <div
          style={{
            boxShadow: isLight
              ? "0 18px 42px rgba(28, 25, 23, 0.2), inset 0 1px 0 rgba(255,255,255,0.95)"
              : "0 20px 48px rgba(0, 0, 0, 0.92), inset 0 1px 0 rgba(255, 255, 255, 0.14)"
          }}
          className={cn(
            "rounded-[24px] p-3.5 backdrop-blur-2xl border",
            isLight
              ? "bg-[#FAF7F2]/[0.97] border-stone-300 text-stone-900"
              : "bg-[#12110F]/[0.97] border-white/15 text-[#F5F1E8]"
          )}
        >
          <div className="flex items-center justify-between gap-2.5">
            <div className="min-w-0 flex-1">
              <span
                className={cn(
                  "text-xs font-extrabold block truncate",
                  isOrderConfirmed
                    ? isLight
                      ? "text-teal-800"
                      : "text-teal-300"
                    : isLight
                    ? "text-amber-800"
                    : "text-[#E8CFA0]"
                )}
              >
                {isOrderConfirmed
                  ? dockCopy.confirmedTitle
                  : dockCopy.pendingTitle}
              </span>
              <span className="text-[11px] opacity-75 block mt-0.5 tabular-nums">
                {displayTable} • {liveOrder?.total || 0} {t.currency}
              </span>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {ticketHidden && (
                <button
                  type="button"
                  onClick={() => {
                    unlockAudio();
                    playAddItem();
                    setTicketHidden(false);
                  }}
                  className="px-3.5 py-2.5 rounded-xl bg-gradient-to-b from-[#D7B363] to-[#B8903D] text-[#09090A] text-xs font-extrabold active:scale-95 transition-transform shadow"
                >
                  {dockCopy.viewTicket}
                </button>
              )}

              {isOrderPending && (
                <button
                  type="button"
                  onClick={handleCancelOrder}
                  className="px-4 py-2.5 rounded-xl bg-red-500/20 border border-red-500/45 text-red-400 text-xs font-extrabold hover:bg-red-500/30 active:scale-95 transition-transform"
                >
                  {dockCopy.cancelOrder}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      <EspressoSugarModal
        item={espressoPromptItem}
        lang={lang}
        isLight={isLight}
        onClose={() => setEspressoPromptItem(null)}
        onConfirmEspresso={handleConfirmEspresso}
      />

      <ItemDetailSheet
        item={detailSheetItem}
        lang={lang}
        isLight={isLight}
        disabled={isOrderPending}
        onClose={() => setDetailSheetItem(null)}
        onAdd={handleSelectMenuItem}
      />

      <OrderStatusSheet
        notice={statusNotice}
        lang={lang}
        isLight={isLight}
        onClose={() => setStatusNotice(null)}
        onReorder={() => {
          window.scrollTo({ top: 0, behavior: "smooth" });
        }}
      />

      {isTicketOpen && (
        <ReceiptPrinter
          order={liveOrder}
          lang={lang}
          printTrigger={printTrigger}
          onMinimize={() => {
            unlockAudio();
            playAddItem();
            setTicketHidden(true);
          }}
          onTearComplete={() => {
            setTicketHidden(true);
          }}
        />
      )}
    </div>
  );
}

export default function App() {
  const isBarmanRoute =
    typeof window !== "undefined" && window.location.pathname === "/barman";

  return (
    <AppErrorBoundary>
      {isBarmanRoute ? <BarmanView /> : <CafeLe14App />}
    </AppErrorBoundary>
  );
}