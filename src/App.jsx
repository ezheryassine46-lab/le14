import { LiquidGlass, LiquidDock, LiquidButton, LiquidRippleButton } from "./components/ui/liquid-glass";
import GlassCard from "./components/smoothui/GlassCard";
import React, { useState, useEffect, useMemo, useRef } from "react";
import NumberFlow from "@number-flow/react";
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
import DynamicIslandHeader from "./components/DynamicIslandHeader";
import ReceiptPrinter from "./components/ReceiptPrinter";
import DynamicText from "./components/DynamicText";
import PullCord from "./components/PullCord";
import SocialSelector from "./components/SocialSelector";
import MaskRevealUp from "./components/smoothui/MaskRevealUp";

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

/* Smart MP4 Background: hides <video> automatically in iOS Low Power Mode so no ▶ icon appears */
function AmbientVideoBg({ isLight }) {
  const videoRef = useRef(null);
  const [videoAllowed, setVideoAllowed] = useState(true);

  useEffect(() => {
    const v = videoRef.current;
    if (!v || !videoAllowed) return;

    const tryPlay = () => {
      const p = v.play();
      if (p && typeof p.catch === "function") {
        p.catch(() => {
          // iOS Low Power Mode blocks autoplay -> remove <video> so native ▶ button never shows
          setVideoAllowed(false);
        });
      }
    };

    tryPlay();

    const onVisibility = () => {
      if (!document.hidden && videoRef.current) {
        tryPlay();
      }
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, [videoAllowed]);

  return (
    <div
      aria-hidden="true"
      className={cn(
        "fixed inset-0 z-0 pointer-events-none overflow-hidden transition-opacity duration-500",
        isLight ? "opacity-15" : "opacity-100"
      )}
    >
      {/* Lightweight static poster layer underneath (always instant, zero CPU) */}
      <div
        className="absolute inset-0 bg-cover bg-center opacity-55"
        style={{
          backgroundImage: `url('/images/espresso-poster.jpg'), radial-gradient(circle at 50% 25%, #2b1810 0%, #09090A 80%)`
        }}
      />

      {videoAllowed && (
        <video
          ref={videoRef}
          autoPlay
          loop
          muted
          playsInline
          preload="metadata"
          onError={() => setVideoAllowed(false)}
          className="relative w-full h-full object-cover opacity-55"
        >
          <source src="/videos/espresso-bg.mp4" type="video/mp4" />
        </video>
      )}

      {/* Contrast & Header protection vignette so gold text never washes out */}
      <div
        className="absolute inset-0"
        style={{
          background: isLight
            ? "linear-gradient(180deg, rgba(247,243,235,0.82) 0%, rgba(247,243,235,0.68) 50%, rgba(247,243,235,0.92) 100%)"
            : "radial-gradient(ellipse 95% 42% at 50% 12%, rgba(9,9,10,0.82) 0%, rgba(9,9,10,0.38) 65%, rgba(9,9,10,0.88) 100%)"
        }}
      />
    </div>
  );
}

/* De-Shape Liquid Glass Language Morph Pill */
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
      <LiquidGlass
        borderRadius={expanded ? 22 : 999}
        isLight={isLight}
        className="select-none"
      >
        {!expanded ? (
          <LiquidRippleButton
            aria-label="Change Language"
            onClick={() => {
              unlockAudio();
              playAddItem();
              setExpanded(true);
            }}
            className={cn(
              "relative z-10 flex items-center gap-2 px-3.5 py-2 text-xs font-extrabold rounded-full",
              isLight ? "text-stone-900" : "text-[#F5F1E8]"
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
          </LiquidRippleButton>
        ) : (
          <div className="relative z-10 p-1.5 flex flex-col gap-1.5 min-w-[144px]">
            {langOptions.map((item) => {
              const active = item.code === lang;
              const fullName = LANG_FULL_NAMES[item.code] || item.label;
              return (
                <LiquidRippleButton
                  key={item.code}
                  onClick={() => {
                    setExpanded(false);
                    onSelectLang(item.code);
                  }}
                  className={cn(
                    "w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl text-xs font-extrabold transition-colors",
                    active
                      ? "bg-gradient-to-b from-[#fff0d4] to-[#e0a578] text-[#32190e] shadow-sm"
                      : isLight
                      ? "text-stone-800 hover:bg-stone-200/60"
                      : "text-[#F5F1E8] hover:bg-white/[0.1]"
                  )}
                >
                  <span>{fullName}</span>
                  {active && <span className="text-[11px]">✓</span>}
                </LiquidRippleButton>
              );
            })}
          </div>
        )}
      </LiquidGlass>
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
        <div className="min-h-[100svh] bg-[#09090A] text-[#F5F1E8] p-6 flex flex-col items-center justify-center text-center">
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
  const [hasScrolled, setHasScrolled] = useState(false);

  const t = UI_TEXT[lang] || UI_TEXT.ar;
  const gooeyText = GOOEY_LABELS[lang] || GOOEY_LABELS.ar;
  const dockCopy = LIVE_DOCK_COPY[lang] || LIVE_DOCK_COPY.ar;
  const isRtl = lang === "ar";

  useEffect(() => {
    const onScroll = () => {
      setHasScrolled(window.scrollY > 85);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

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

  // Dynamic Island stays hidden at the very top so the Hero Header is clean,
  // and reveals smoothly once the user scrolls OR adds items / places an order
  const showDynamicIsland = hasScrolled || draftCount > 0 || Boolean(liveOrder);

  return (
    <div
      dir={isRtl ? "rtl" : "ltr"}
      data-theme={isLight ? "light" : "dark"}
      onPointerDownCapture={unlockAudio}
      className={cn(
        "relative min-h-[100svh] pb-40 transition-colors duration-300 selection:bg-[#C8A252] selection:text-[#09090A] overflow-x-hidden select-none [-webkit-touch-callout:none]",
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

      {/* 720p MP4 Background Video with Low Power Mode protection */}
      <AmbientVideoBg isLight={isLight} />

      {/* Dynamic Island: appears cleanly once user scrolls or interacts */}
      <div
        style={{
          transform: showDynamicIsland
            ? "translate3d(0, 0, 0)"
            : "translate3d(0, -120%, 0)",
          opacity: showDynamicIsland ? 1 : 0,
          transition:
            "transform 380ms cubic-bezier(0.22, 1.14, 0.36, 1), opacity 240ms ease",
          pointerEvents: showDynamicIsland ? "auto" : "none"
        }}
        className="fixed top-0 left-0 right-0 z-50"
      >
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
      </div>

      <div className="relative z-10 max-w-md mx-auto px-4 pt-5">
        {/* Clean Uncluttered Hero Header */}
        <header className="relative pt-1 pb-6 flex flex-col items-center text-center">
          <div dir="ltr" className="w-full flex items-center justify-between mb-1">
            <LiquidLanguagePill
              lang={lang}
              isLight={isLight}
              onSelectLang={handleLanguageChange}
            />

            <div className="relative -mt-2">
              <PullCord isLight={isLight} onToggle={handleThemeToggle} />
            </div>
          </div>

          <div className="relative flex items-center justify-center -mt-3 le14-hero-logo-expand">
            {/* Soft warm radial glow behind logo so it pops cleanly */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute w-36 h-36 rounded-full blur-2xl opacity-35"
              style={{
                background:
                  "radial-gradient(circle, rgba(200,162,82,0.55) 0%, transparent 70%)"
              }}
            />
            <TransparentLogo
              alt="Café Le 14"
              className="relative w-32 h-32 object-contain select-none drop-shadow-[0_10px_24px_rgba(0,0,0,0.75)]"
            />
          </div>

          <div className="-mt-1.5 min-w-[240px] h-8 flex items-center justify-center overflow-hidden">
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
              className="font-luxury text-[25px] font-bold text-[#D7B363] tracking-wide whitespace-nowrap drop-shadow-[0_2px_10px_rgba(0,0,0,0.85)]"
            />
          </div>

          <p
            style={{
              textShadow: isLight ? "none" : "0 2px 10px rgba(0, 0, 0, 0.9)"
            }}
            className={cn(
              "font-luxury text-[11px] font-semibold tracking-[0.26em] uppercase mt-1",
              isLight ? "text-stone-700" : "text-[#D9C39E]"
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

        {/* Featured Section (Full-bleed wider stage) */}
        <div className="-mx-4 mb-6">
          {showSkeleton ? (
            <div className="px-4">
              <div className="flex items-center justify-between mb-2.5">
                <div className="w-32 h-4 rounded skeleton-shimmer" />
                <div className="w-12 h-3 rounded skeleton-shimmer" />
              </div>
              <div className="h-[248px] flex items-center justify-center gap-3 overflow-hidden">
                <div className="w-[140px] h-[196px] rounded-[22px] skeleton-shimmer opacity-55" />
                <div className="w-[196px] h-[238px] rounded-[26px] skeleton-shimmer border border-[#C8A252]/35" />
                <div className="w-[140px] h-[196px] rounded-[22px] skeleton-shimmer opacity-55" />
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
        </div>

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
          <LiquidGlass
            borderRadius={20}
            isLight={isLight}
            className="p-1x0 text-center text-sm opacity-75"
          >
            {t.noResults}
          </LiquidGlass>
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

      {/* De-Shape Liquid Glass Bottom Draft Bar (Safi) */}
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
          "fixed bottom-4 left-3 right-3 max-w-md mx-auto z-40",
          showSafiBar ? "pointer-events-auto" : "pointer-events-none"
        )}
      >
        <LiquidDock borderRadius={26} isLight={isLight} className='px-3.5 py-2.5'>
          <div className="relative z-10 flex items-center gap-2 sm:gap-3">
            <div className="shrink-0">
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
            </div>

            <div className="flex-1 min-w-0">
              <span className="text-[11px] opacity-80 block truncate tabular-nums">
                {displayTable} •{" "}
                <NumberFlow value={draftCount} className="font-bold" />{" "}
                {t.itemsCount}
              </span>
              <div className="text-base font-extrabold text-[#C8A252] tabular-nums">
                <NumberFlow value={draftTotal} suffix={` ${t.currency}`} />
              </div>
            </div>

            <LiquidRippleButton
              disabled={sendingOrder}
              onClick={handleSafiSubmit}
              className="shrink-0 px-5 sm:px-7 py-3 rounded-xl bg-gradient-to-b from-[#fff0d4] to-[#e0a578] text-[#32190e] font-extrabold text-base tracking-wide shadow-[0_8px_22px_rgba(200,162,82,0.38)]"
            >
              {t.safiBtn}
            </LiquidRippleButton>
          </div>
        </LiquidDock>
      </div>

      {/* Floating De-Shape Liquid Glass Order Status Dock */}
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
          "fixed bottom-4 left-3 right-3 max-w-md mx-auto z-[60]",
          showLiveOrderDock ? "pointer-events-auto" : "pointer-events-none"
        )}
      >
        <LiquidGlass
          borderRadius={28}
          isLight={isLight}
          className={cn(
            "p-3.5",
            isLight ? "text-stone-900" : "text-[#F5F1E8]"
          )}
        >
          <div className="relative z-10 flex items-center justify-between gap-2.5">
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
              <span className="text-[11px] opacity-80 block mt-0.5 tabular-nums">
                {displayTable} •{" "}
                <NumberFlow
                  value={liveOrder?.total || 0}
                  suffix={` ${t.currency}`}
                />
              </span>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {ticketHidden && (
                <LiquidRippleButton
                  onClick={() => {
                    unlockAudio();
                    playAddItem();
                    setTicketHidden(false);
                  }}
                  className="px-3.5 py-2.5 rounded-xl bg-gradient-to-b from-[#fff0d4] to-[#e0a578] text-[#32190e] text-xs font-extrabold shadow"
                >
                  {dockCopy.viewTicket}
                </LiquidRippleButton>
              )}

              {isOrderPending && (
                <LiquidRippleButton
                  onClick={handleCancelOrder}
                  className={cn(
                    "px-4 py-2.5 rounded-xl text-xs font-extrabold border transition-colors",
                    isLight
                      ? "bg-[#EFE5D8]/90 border-[#875332]/35 text-[#4A2518] hover:bg-[#E5D6C3]"
                      : "bg-[#231714]/90 border-[#C8A252]/30 text-[#E5C7B4] hover:bg-[#2F1E19]"
                  )}
                >
                  {dockCopy.cancelOrder}
                </LiquidRippleButton>
              )}
            </div>
          </div>
        </LiquidGlass>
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