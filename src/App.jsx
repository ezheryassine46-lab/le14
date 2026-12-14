﻿import { applyDevicePerformanceTier } from "./utils/deviceTier";
import {
  registerCafeServiceWorker,
  requestOrderNotificationPermission,
  sendOrderConfirmedNotification
} from "./utils/orderNotifications";
import { syncLockScreenMediaSession } from "./utils/mediaSessionArtwork";
import React, { useState, useEffect, useMemo, useRef, useCallback } from "react";
import { motion, AnimatePresence, MotionConfig } from "motion/react";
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
import ProductCard from "@/components/smoothui/components/product-card";
import EspressoSugarModal from "./components/EspressoSugarModal";
import BarmanView from "./components/BarmanView";
import DynamicIslandHeader from "./components/DynamicIslandHeader";
import ReceiptPrinter from "./components/ReceiptPrinter";
import DynamicText from "./components/DynamicText";
import PullCord from "./components/PullCord";
import SocialSelector from "./components/SocialSelector";
import DishTabBar, { resolveItemImage } from "./components/DishTabBar";
import {
  SPRING,
  AnimatedCategoryTabs
} from "./components/motion/CafeMotionSystem";
import { GlassCardLite } from "./components/ui/GlassCardLite";

import AppleInvites from "./components/smoothui/AppleInvites";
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

const MENU_SECTION_TITLE = {
  ar: "قائمة المشروبات والحلويات",
  fr: "La Carte",
  en: "Our Menu",
  it: "Il Nostro Menu"
};

const ALL_CATEGORY_LABEL = {
  ar: "الكل",
  fr: "Tout",
  en: "All",
  it: "Tutto"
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
  } catch (_err) { console.error("[LE14_ERROR]", _err); window.__LE14_LAST_ERR = _err;
    return 1;
  }
}

function clearLocalStrikes() {
  try {
    localStorage.removeItem(STRIKES_STORAGE_KEY);
  } catch (_err) { console.error("[LE14_ERROR]", _err); window.__LE14_LAST_ERR = _err;}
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

function AmbientVideoBg({ isLight }) {
  const videoRef = useRef(null);
  const [videoFailed, setVideoFailed] = useState(() => typeof document !== "undefined" && document.documentElement.dataset.perfTier === "lite");

  useEffect(() => {
    const v = videoRef.current;
    if (!v || videoFailed) return;

    const tryPlay = () => {
      const p = v.play();
      if (p && typeof p.catch === "function") {
        p.catch(() => setVideoFailed(true));
      }
    };

    tryPlay();
    const onVisibility = () => {
      if (!document.hidden && videoRef.current) tryPlay();
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, [videoFailed]);

  return (
    <div
      aria-hidden="true"
      className={cn(
        "fixed inset-0 z-0 pointer-events-none overflow-hidden transition-opacity duration-500",
        isLight ? "opacity-15" : "opacity-100"
      )}
    >
      <div
        className="absolute inset-0 bg-cover bg-center opacity-50"
        style={{
          backgroundImage: `url('/images/espresso-poster.jpg'), radial-gradient(circle at 50% 22%, #2b1810 0%, #09090A 80%)`
        }}
      />

      {!videoFailed && (
        <video
          ref={videoRef}
          autoPlay
          loop
          muted
          playsInline
          preload="auto"
          onError={() => setVideoFailed(true)}
          style={{ transform: "translateZ(0)" }}
          className="relative w-full h-full object-cover opacity-55"
        >
          <source src="/videos/espresso-bg.mp4" type="video/mp4" />
        </video>
      )}

      <div
        className="absolute inset-0"
        style={{
          background: isLight
            ? "linear-gradient(180deg, rgba(247,243,235,0.84) 0%, rgba(247,243,235,0.70) 50%, rgba(247,243,235,0.94) 100%)"
            : "radial-gradient(ellipse 95% 42% at 50% 12%, rgba(9,9,10,0.82) 0%, rgba(9,9,10,0.38) 65%, rgba(9,9,10,0.88) 100%)"
        }}
      />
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
          <p className="text-[#F5F2EB] font-bold text-lg mb-2">Café LE 14</p>
          <div className="h-2.5" />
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
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [pastHeader, setPastHeader] = useState(false);
  const [pastSixItems, setPastSixItems] = useState(false);


  useEffect(() => {
    let frame = 0;
    let idle = 0;
    let anchor = Math.max(0, window.scrollY);

    const update = () => {
      frame = 0;

      const y = Math.max(0, window.scrollY);
      const delta = y - anchor;

      setPastHeader(y > 210);

      if (y < 40) {
        setPastSixItems(false);
        anchor = y;
      } else if (delta > 12) {
        setPastSixItems(true);
        anchor = y;
      } else if (delta < -12) {
        setPastSixItems(false);
        anchor = y;
      }
    };

    const onScroll = () => {
      if (!frame) {
        frame = requestAnimationFrame(update);
      }

      clearTimeout(idle);

      idle = setTimeout(() => {
        setPastSixItems(false);
        anchor = Math.max(0, window.scrollY);
      }, 600);
    };

    window.addEventListener("scroll", onScroll, {
      passive: true
    });

    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
      clearTimeout(idle);
    };
  }, []);

  const t = UI_TEXT[lang] || UI_TEXT.ar;
  const isRtl = lang === "ar";
  const displayTable = formatTableLabel(table, lang);

  useEffect(() => {
    const language = LANGUAGES.find((l) => l.code === lang) || LANGUAGES[0];
    document.documentElement.lang = lang;
    document.documentElement.dir = language.dir || "ltr";
  }, [lang]);

  useEffect(() => {
    applyDevicePerformanceTier();
    registerCafeServiceWorker();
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
      }, 140);
    }, 40);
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
  const [impactTrigger, setImpactTrigger] = useState(0);

  const [activeOrderId, setActiveOrderId] = useState(
    () => localStorage.getItem("le14_active_order_id") || null
  );
  const [liveOrder, setLiveOrder] = useState(null);
  const [ticketHidden, setTicketHidden] = useState(false);
  const [printTrigger, setPrintTrigger] = useState(0);
  const [toastMsg, setToastMsg] = useState("");

  const dishRef = useRef(null);
  const prevStatusRef = useRef(null);
  const handledRejectionIdRef = useRef(null);
  const userCancelledOrderIdRef = useRef(null);

  useEffect(() => {
    syncLockScreenMediaSession({ liveOrder, displayTable, lang });
  }, [liveOrder, displayTable, lang, musicPlaying]);

  const showToast = useCallback((msg, isError = false) => {
    if (isError) {
      playErrorSound();
    }
    setToastMsg(msg);
    setTimeout(() => setToastMsg(""), 2800);
  }, []);

  const isTableBlocked = useCallback(() => {
    return Boolean(remoteTableBlock && remoteTableBlock.status === "blocked");
  }, [remoteTableBlock]);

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
        sendOrderConfirmedNotification({
          displayTable,
          total: orderData?.total || 0,
          currency: t.currency,
          lang
        });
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
  }, [activeOrderId, table, displayTable, lang, t.currency, t.orderAcceptedToast, showToast]);

  const isOrderPending = liveOrder?.status === "pending";
  const isOrderConfirmed = liveOrder?.status === "confirmed";

  const appendDraftItem = useCallback((item, sugarNote = null) => {
    unlockAudio();
    playAddItem();
    setImpactTrigger((n) => n + 1);

    const imgUrl = resolveItemImage(item);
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
          ...item,
          draftKey,
          id: item.id,
          name: item.name,
          subtitle: item.subtitle || "",
          image: imgUrl,
          sugar: sugarNote,
          quantity: 1,
          unitPrice,
          subtotal: unitPrice
        }
      ];
    });
  }, []);

  const handleRemoveDraftItem = useCallback((draftKey) => {
    unlockAudio();
    playOrderRefused();
    setDraftItems((prev) => prev.filter((entry) => entry.draftKey !== draftKey));
  }, []);

  const handleSelectMenuItem = useCallback(
    (item) => {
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
    },
    [isTableBlocked, table, isOrderPending, showToast, t.pendingLock, appendDraftItem]
  );

  const handleLongPressItem = useCallback((item) => {
    unlockAudio();
    playAddItem();
    setDetailSheetItem(item);
  }, []);

  const handleConfirmEspresso = useCallback(
    (item, sugarAmount) => {
      const sugarNote =
        sugarAmount === 0 ? "بلا سكر (0)" : `سكر: ${sugarAmount}`;
      appendDraftItem(item, sugarNote);
      setEspressoPromptItem(null);
    },
    [appendDraftItem]
  );

  // O(1) lookup map so adding one item never triggers O(N*M) work or sibling card re-renders
  const draftQtyById = useMemo(() => {
    const map = Object.create(null);
    for (let i = 0; i < draftItems.length; i++) {
      const entry = draftItems[i];
      map[entry.id] = (map[entry.id] || 0) + (entry.quantity || 0);
    }
    return map;
  }, [draftItems]);

  const draftTotal = useMemo(
    () => draftItems.reduce((sum, i) => sum + (i.subtotal || 0), 0),
    [draftItems]
  );

  const draftCount = useMemo(
    () => draftItems.reduce((sum, i) => sum + (i.quantity || 0), 0),
    [draftItems]
  );

  const handleSafiSubmit = async () => {
    requestOrderNotificationPermission();
    if (draftItems.length === 0 || sendingOrder || isOrderPending) return;
    if (isTableBlocked()) {
      playErrorSound();
      setStatusNotice({ type: "too_many_cancels", table });
      return;
    }

    unlockAudio();
    setSendingOrder(true);
    playSendOrder();

    const itemsSnapshot = draftItems.map((entry) => ({
      id: entry.id,
      name: entry.name,
      subtitle: entry.subtitle || "",
      image: resolveItemImage(entry),
      sugar: entry.sugar || null,
      quantity: entry.quantity,
      unitPrice: entry.unitPrice,
      subtotal: entry.subtotal
    }));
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
      window.__LE14_TICKET_OPENED_AT = Date.now();
      localStorage.setItem("le14_active_order_id", orderId);
      setActiveOrderId(orderId);
    } catch (_err) { console.error("[LE14_ERROR]", _err); window.__LE14_LAST_ERR = _err;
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

  const categories = useMemo(() => {
    const map = new Map();
    menu.forEach((item) => {
      const rawCat = item.category || item.type;
      if (!rawCat) return;
      if (!map.has(rawCat)) {
        const label =
          (item.categoryLabels && item.categoryLabels[lang]) ||
          (t.categories && t.categories[rawCat]) ||
          rawCat;
        map.set(rawCat, { id: rawCat, label });
      }
    });
    if (map.size === 0) return [];
    return [
      { id: "all", label: ALL_CATEGORY_LABEL[lang] || ALL_CATEGORY_LABEL.ar },
      ...Array.from(map.values())
    ];
  }, [menu, lang, t]);

  const filteredMenu = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return menu.filter((item) => {
      const matchesCat =
        selectedCategory === "all" ||
        (item.category || item.type) === selectedCategory;
      if (!matchesCat) return false;
      if (!q) return true;
      const haystack = [
        item.name,
        item.nameAr,
        item.nameFr,
        item.nameEn,
        item.nameIt,
        item.subtitle,
        getLocalizedItemName(item, lang),
        getLocalizedItemSubtitle(item, lang)
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [menu, selectedCategory, searchQuery, lang]);

  const showSafiBar = draftItems.length > 0 && !liveOrder;
  const isTicketOpen = Boolean(liveOrder && !ticketHidden);
  const showLiveOrderDock = Boolean(liveOrder && ticketHidden);
  const showSkeleton = loading || isLangSwitching;

  return (
    <MotionConfig reducedMotion="user">
      <div
        dir={isRtl ? "rtl" : "ltr"}
        data-theme={isLight ? "light" : "dark"}
        onPointerDownCapture={unlockAudio}
        className={cn(
          "relative min-h-[100svh] pb-36 transition-colors duration-300 selection:bg-[#C8A252] selection:text-[#09090A] overflow-x-hidden select-none [-webkit-touch-callout:none]",
          isLight
            ? "bg-[#F7F3EB] text-stone-900"
            : "bg-[#09090A] text-[#F5F1E8]"
        )}
      >
        <AmbientVideoBg isLight={isLight} />

        <motion.div initial={false} animate={{ y: pastHeader ? 0 : -84, opacity: pastHeader ? 1 : 0 }} transition={SPRING} className={cn("fixed top-0 left-0 right-0 z-50", pastHeader ? "pointer-events-auto" : "pointer-events-none")}><DynamicIslandHeader
            table={table}
            lang={lang}
            isLight={isLight}
            liveOrder={liveOrder}
            draftCount={draftCount}
            draftTotal={draftTotal}
            ticketTorn={ticketHidden}
            musicPlaying={musicPlaying}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            onSearch={setSearchQuery}
            onSelectLang={handleLanguageChange}
            onLanguageChange={handleLanguageChange}
            onToggleMusic={handleToggleMusic}
            onShowTicket={() => {
              unlockAudio();
              playAddItem();
              setTicketHidden(false);
            }}
            onCancelOrder={handleCancelOrder}
          />
        </motion.div>

        <div className="relative z-10 max-w-md mx-auto px-4 pt-14">
          <header className="relative pt-1 pb-5 flex flex-col items-center text-center">
            <div dir="ltr" className="absolute top-0 right-0 z-30">
              <PullCord isLight={isLight} onToggle={handleThemeToggle} />
            </div>

            <motion.div
              initial={{ opacity: 0, scale: 0.92 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={SPRING}
              className="relative flex items-center justify-center mt-1"
            >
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
            </motion.div>

            <div className="mt-5 px-4 min-w-[290px] h-10 flex items-center justify-center overflow-visible">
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
                className="font-luxury text-[27px] font-bold text-[#F5F2EB] tracking-wide whitespace-nowrap drop-shadow-[0_2px_10px_rgba(0,0,0,0.85)]"
              />
            </div>

            <p
              style={{
                textShadow: isLight ? "none" : "0 2px 10px rgba(0, 0, 0, 0.9)"
              }}
              className={cn(
                "font-luxury text-[12px] font-semibold tracking-[0.26em] uppercase mt-1",
                isLight ? "text-stone-700" : "text-[#D9C39E]"
              )}
            >
              Salon de Thé • Lounge
            </p>
          </header>

          <AnimatePresence>
            {toastMsg && !statusNotice && (
              <motion.div
                initial={{ opacity: 0, y: -14, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -10, scale: 0.95 }}
                transition={SPRING}
                className={cn(
                  "fixed top-16 left-4 right-4 max-w-md mx-auto z-[200] rounded-xl border px-4 py-3 text-sm font-bold text-center shadow-2xl",
                  isLight
                    ? "bg-white border-stone-300 text-stone-900"
                    : "bg-[#141312] border-white/15 text-[#F5F1E8]"
                )}
              >
                {toastMsg}
              </motion.div>
            )}
          </AnimatePresence>

          {!searchQuery.trim() && (
            <div className="-mx-4 mb-6">
              {showSkeleton ? (
                <div className="px-4">
                  <div className="flex items-center justify-between mb-2.5">
                    <div className="w-32 h-4 rounded skeleton-shimmer" />
                    <div className="w-12 h-3 rounded skeleton-shimmer" />
                  </div>
                  <div className="h-[248px] flex items-center justify-center gap-3 overflow-hidden">
                    <div className="w-[140px] h-[196px] rounded-[22px] skeleton-shimmer opacity-55" />
                    <div className="w-[196px] h-[238px] rounded-[26px] skeleton-shimmer border border-white/25" />
                    <div className="w-[140px] h-[196px] rounded-[22px] skeleton-shimmer opacity-55" />
                  </div>
                </div>
              ) : (
                featuredItems.length > 0 && (
                  <AppleInvites
                    items={featuredItems}
                    lang={lang}
                    isLight={isLight}
                    interval={3600}
                    onSelect={handleSelectMenuItem}
                    onLongPress={handleLongPressItem}
                  
            currency={t.currency}
            isRtl={isRtl}
          />
                )
              )}
            </div>
          )}

          <div>
            {!showSkeleton && (
              <>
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
                    {filteredMenu.length} {t.itemsCount}
                  </span>
                </div>

                <AnimatedCategoryTabs
                  categories={categories}
                  activeId={selectedCategory}
                  onSelect={setSelectedCategory}
                  isLight={isLight}
                  isRtl={isRtl}
                />
              </>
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
            ) : filteredMenu.length === 0 ? (
              <GlassCardLite
                blur={6}
                refraction={0}
                interactive={false}
                specular={false}
                radius={20}
                rimWidth={2}
                shadow={false}
                isLight={isLight}
                className="p-10 text-center text-sm opacity-75"
              >
                {t.noResults}
              </GlassCardLite>
            ) : (
              <div className="grid grid-cols-2 gap-x-4 gap-y-6">
                {filteredMenu.map((item) => {
                  const uniqueKey = `${lang}-${item.dbKey || item.id}`;
                  return (
                    <ProductCard
                      key={uniqueKey}
                      item={item}
                      title={getLocalizedItemName(item, lang)}
                      subtitle={getLocalizedItemSubtitle(item, lang)}
                      price={item.price}
                      currency={t.currency}
                      lang={lang}
                      badge={item.featured ? t.signature : null}
                      addedQty={draftQtyById[item.id] || 0}
                      disabled={isOrderPending}
                      isLight={isLight}
                      onSelect={handleSelectMenuItem}
                      onLongPress={handleLongPressItem}
                    />
                  );
                })}
              </div>
            )}
          </div>

          <SocialSelector />
        </div>

        <DishTabBar
          isRtl={isRtl}
          isLight={isLight}
          lang={lang}
          t={t}
          displayTable={displayTable}
          showDraftBar={showSafiBar}
          draftItems={draftItems}
          draftTotal={draftTotal}
          sendingOrder={sendingOrder}
          dishRef={dishRef}
          impactTrigger={impactTrigger}
          isCollapsedPastSix={pastSixItems}
          onRemoveItem={handleRemoveDraftItem}
          onClearAll={() => {
            unlockAudio();
            playOrderRefused();
            setDraftItems([]);
          }}
          onSubmitOrder={handleSafiSubmit}
          showLiveDock={showLiveOrderDock}
          liveOrder={liveOrder}
          isOrderPending={isOrderPending}
          isOrderConfirmed={isOrderConfirmed}
          ticketHidden={ticketHidden}
          onShowTicket={() => {
            unlockAudio();
            playAddItem();
            setTicketHidden(false);
          }}
          onCancelOrder={handleCancelOrder}
        />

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

        {statusNotice && (
          <div
            className="fixed inset-0 z-[210] bg-black/70 flex items-center justify-center p-5"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="le14-notice-title"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={SPRING}
              className="w-full max-w-sm rounded-3xl bg-[#15110E] text-[#F5F1E8] border border-white/15 p-6 text-center"
            >
              <svg
                width="48"
                height="48"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#D7B363"
                strokeWidth="1.4"
                className="mx-auto mb-5"
              >
                <circle cx="12" cy="12" r="9" />
                <path d="M12 7v6M12 16h.01" />
              </svg>

              <h2
                id="le14-notice-title"
                className="text-xl font-bold"
              >
                {statusNotice.type === "too_many_cancels"
                  ? ({
                      ar: "الطاولة موقوفة مؤقتا",
                      fr: "Table temporairement bloquee",
                      en: "Table temporarily blocked",
                      it: "Tavolo temporaneamente bloccato"
                    }[lang])
                  : ({
                      ar: "لم يتم قبول طلبك",
                      fr: "Commande refusee",
                      en: "Order declined",
                      it: "Ordine rifiutato"
                    }[lang])
                }
              </h2>

              <p className="mt-3 text-sm opacity-80">
                {statusNotice.type === "too_many_cancels"
                  ? ({
                      ar: "يرجى التواصل مع العامل",
                      fr: "Veuillez contacter le personnel.",
                      en: "Please contact staff.",
                      it: "Contatta il personale."
                    }[lang])
                  : ({
                      ar: "يرجى اختيار طلب جديد أو التواصل مع العامل",
                      fr: "Vous pouvez commander a nouveau ou contacter le personnel.",
                      en: "You can order again or contact staff.",
                      it: "Puoi ordinare di nuovo o contattare il personale."
                    }[lang])
                }
              </p>

              <button
                type="button"
                className="mt-5 w-full rounded-xl bg-[#D7B363] text-black p-3 font-bold"
                onClick={() => {
                  setStatusNotice(null);
                  window.scrollTo({
                    top: 0,
                    behavior: "smooth"
                  });
                }}
              >
                {({
                  ar: "رجوع للمنيو",
                  fr: "Retour au menu",
                  en: "Back to menu",
                  it: "Torna al menu"
                }[lang])}
              </button>
            </motion.div>
          </div>
        )}

        {isTicketOpen && (
          <ReceiptPrinter
            order={liveOrder}
            lang={lang}
            printTrigger={printTrigger}
            onMinimize={() => {
              unlockAudio();
              playAddItem();
              (() => { if (Date.now() - (window.__LE14_TICKET_OPENED_AT || 0) < 4000) return; setTicketHidden(true); })();
            }}
            onTearComplete={() => {
              (() => { if (Date.now() - (window.__LE14_TICKET_OPENED_AT || 0) < 4000) return; setTicketHidden(true); })();
            }}
          />
        )}
      </div>
    </MotionConfig>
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



