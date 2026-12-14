import React, { useState, useRef, useEffect, forwardRef } from "react";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";
import NumberFlow from "@number-flow/react";
import { LANGUAGES, UI_TEXT, formatTableLabel } from "../data/translations";
import { APPLE_SPRING, TACTILE_SPRING } from "./motion/CafeMotionSystem";
import { cn } from "../utils/cn";

const FALLBACK_LANGS = [
  { code: "ar", label: "العربية", short: "AR" },
  { code: "fr", label: "Français", short: "FR" },
  { code: "en", label: "English", short: "EN" },
  { code: "it", label: "Italiano", short: "IT" }
];

const SEARCH_PLACEHOLDER = {
  ar: "ابحث عن قهوة أو مشروب...",
  fr: "Rechercher un café, thé...",
  en: "Search coffee, drinks...",
  it: "Cerca caffè, bevande..."
};

/* Smooth UI inspired animated audio waves icon (replaces static pause icon) */
function AnimatedAudioWaves({ playing, isLight }) {
  const prefersReduced = useReducedMotion();
  const bars = [
    { peak: [0.35, 1, 0.45, 0.85, 0.35], duration: 0.95, delay: 0 },
    { peak: [0.6, 0.35, 1, 0.5, 0.6], duration: 0.82, delay: 0.14 },
    { peak: [0.4, 0.9, 0.35, 1, 0.4], duration: 1.05, delay: 0.08 },
    { peak: [0.75, 0.4, 0.85, 0.35, 0.75], duration: 0.88, delay: 0.2 }
  ];

  return (
    <span
      aria-hidden="true"
      className="inline-flex items-center justify-center gap-[2.5px] w-4 h-4"
    >
      {bars.map((bar, idx) => (
        <motion.span
          key={idx}
          initial={false}
          animate={
            playing && !prefersReduced
              ? { scaleY: bar.peak }
              : { scaleY: playing ? 0.75 : 0.28 }
          }
          transition={
            playing && !prefersReduced
              ? {
                  duration: bar.duration,
                  repeat: Infinity,
                  ease: "easeInOut",
                  delay: bar.delay
                }
              : APPLE_SPRING
          }
          style={{ originY: 0.5 }}
          className={cn(
            "w-[2.4px] h-3.5 rounded-full transition-colors",
            playing
              ? "bg-[#E8C574]"
              : isLight
              ? "bg-stone-500"
              : "bg-stone-400"
          )}
        />
      ))}
    </span>
  );
}

/* ForwardRef button so AnimatePresence never triggers React ref warnings */
export const IslandIconButton = forwardRef(function IslandIconButton(
  { onClick, ariaLabel, isLight, active = false, className, children, ...rest },
  ref
) {
  return (
    <motion.button
      ref={ref}
      type="button"
      aria-label={ariaLabel}
      whileTap={{ scale: 0.88 }}
      transition={TACTILE_SPRING}
      onClick={onClick}
      className={cn(
        "relative w-8 h-8 rounded-full flex items-center justify-center shrink-0 transition-colors select-none",
        active
          ? "bg-[#D7B363]/22 text-[#F5F2EB] border border-white/25"
          : isLight
          ? "bg-stone-200/80 text-stone-800 hover:bg-stone-300/80"
          : "bg-white/[0.07] text-[#F5F1E8] hover:bg-white/[0.13]",
        className
      )}
      {...rest}
    >
      {children}
    </motion.button>
  );
});

export default function DynamicIslandHeader({
  table = "طاولة 1",
  lang = "ar",
  isLight = false,
  liveOrder = null,
  draftCount = 0,
  draftTotal = 0,
  ticketTorn = false,
  musicPlaying = false,
  searchQuery = "",
  onSearchChange,
  onSearch,
  onSelectLang,
  onLanguageChange,
  onToggleMusic,
  onShowTicket,
  onCancelOrder
}) {
  const [langMenuOpen, setLangMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const searchInputRef = useRef(null);
  const islandRef = useRef(null);

  const t = UI_TEXT[lang] || UI_TEXT.ar;
  const isRtl = lang === "ar";
  const displayTable = formatTableLabel(table, lang);

  const langList =
    Array.isArray(LANGUAGES) && LANGUAGES.length > 0 ? LANGUAGES : FALLBACK_LANGS;

  const currentLangObj =
    langList.find((l) => l.code === lang) || langList[0];

  const handleLangPick = (code) => {
    setLangMenuOpen(false);
    onLanguageChange?.(code);
    onSelectLang?.(code);
  };

  const handleSearchUpdate = (val) => {
    onSearchChange?.(val);
    onSearch?.(val);
  };

  useEffect(() => {
    if (searchOpen) {
      const timer = setTimeout(() => searchInputRef.current?.focus(), 60);
      return () => clearTimeout(timer);
    }
  }, [searchOpen]);

  useEffect(() => {
    if (!langMenuOpen && !searchOpen) return;
    const handleOutside = (e) => {
      if (islandRef.current && !islandRef.current.contains(e.target)) {
        setLangMenuOpen(false);
        if (!searchQuery.trim()) setSearchOpen(false);
      }
    };
    document.addEventListener("pointerdown", handleOutside);
    return () => document.removeEventListener("pointerdown", handleOutside);
  }, [langMenuOpen, searchOpen, searchQuery]);

  const isExpanded = langMenuOpen || searchOpen;

  return (
    <div
      dir={isRtl ? "rtl" : "ltr"}
      className="w-full pt-2.5 px-3 flex justify-center pointer-events-none"
    >
      <motion.div
        ref={islandRef}
        layout
        transition={APPLE_SPRING}
        className={cn(
          "pointer-events-auto relative overflow-hidden border backdrop-blur-2xl shadow-[0_14px_34px_rgba(0,0,0,0.65)]",
          isExpanded
            ? "w-full max-w-[390px] rounded-[26px]"
            : "w-auto max-w-[95vw] rounded-full",
          isLight
            ? "bg-white/88 border-stone-300/90 text-stone-900"
            : "bg-[#110E0B]/88 border-white/25 text-[#F5F1E8]"
        )}
      >
        {/* Top Compact Island Row */}
        <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 min-h-[44px]">
          {/* Left: Animated Audio Waves Toggle */}
          <IslandIconButton
            isLight={isLight}
            active={musicPlaying}
            ariaLabel={musicPlaying ? "Mute ambient music" : "Play ambient music"}
            onClick={onToggleMusic}
          >
            <AnimatedAudioWaves playing={musicPlaying} isLight={isLight} />
          </IslandIconButton>

          {/* Center: Locked QR Table Badge + Interactive Language Switcher Pill */}
          <div className="flex items-center gap-1.5 min-w-0">
            {/* Read-Only Table Pill (locked from QR URL) */}
            <span
              className={cn(
                "px-2.5 py-1 rounded-full text-[11px] font-extrabold tracking-wide whitespace-nowrap border tabular-nums",
                isLight
                  ? "bg-stone-100 border-stone-300/80 text-stone-800"
                  : "bg-white/[0.06] border-white/12 text-[#F5F2EB]"
              )}
            >
              {displayTable}
            </span>

            {/* Interactive Language Switcher Trigger */}
            <motion.button
              type="button"
              whileTap={{ scale: 0.92 }}
              transition={TACTILE_SPRING}
              onClick={() => {
                setSearchOpen(false);
                setLangMenuOpen((prev) => !prev);
              }}
              aria-label="Change Language"
              aria-expanded={langMenuOpen}
              className={cn(
                "inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-extrabold uppercase tracking-wider border transition-colors whitespace-nowrap",
                langMenuOpen
                  ? "bg-gradient-to-b from-[#E8C574] to-[#C2933E] text-[#231409] border-white/25"
                  : isLight
                  ? "bg-stone-200/85 border-stone-300 text-stone-900"
                  : "bg-[#D7B363]/16 border-white/25 text-[#F5E2B8]"
              )}
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.1"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="w-3.5 h-3.5 shrink-0"
              >
                <circle cx="12" cy="12" r="10" />
                <path d="M2 12h20" />
                <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
              </svg>
              <span>{currentLangObj?.code?.toUpperCase() || lang.toUpperCase()}</span>
              <motion.svg
                animate={{ rotate: langMenuOpen ? 180 : 0 }}
                transition={APPLE_SPRING}
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="w-3 h-3 opacity-80"
              >
                <path d="M6 9l6 6 6-6" />
              </motion.svg>
            </motion.button>

            {/* Live Order / Cart Status Pill */}
            <AnimatePresence mode="popLayout">
              {liveOrder ? (
                <motion.button
                  key="live-pill"
                  type="button"
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.8 }}
                  transition={APPLE_SPRING}
                  onClick={() => {
                    if (ticketTorn) onShowTicket?.();
                  }}
                  className={cn(
                    "px-2.5 py-1 rounded-full text-[10px] font-extrabold whitespace-nowrap flex items-center gap-1.5",
                    liveOrder.status === "confirmed"
                      ? "bg-white/[0.06] text-current border border-current/15"
                      : "bg-white/[0.06] text-current border border-current/15"
                  )}
                >
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="w-4 h-4"
                  >
                    {liveOrder.status === "confirmed" ? (
                      <path d="m5 12 4 4L19 6" />
                    ) : (
                      <>
                        <circle cx="12" cy="12" r="8.5" />
                        <path d="M12 7v5l3 2" />
                      </>
                    )}
                  </svg>
                </motion.button>
              ) : draftCount > 0 ? (
                <motion.span
                  key="draft-pill"
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.8 }}
                  transition={APPLE_SPRING}
                  className="px-2 py-1 rounded-full text-[10px] font-extrabold bg-[#D7B363]/20 text-[#F5F2EB] border border-white/25 tabular-nums whitespace-nowrap"
                >
                  <NumberFlow value={draftCount} />
                </motion.span>
              ) : null}
            </AnimatePresence>
          </div>

          {/* Right: Search Toggle */}
          <IslandIconButton
            isLight={isLight}
            active={searchOpen || Boolean(searchQuery)}
            ariaLabel="Search menu"
            onClick={() => {
              setLangMenuOpen(false);
              if (searchOpen && searchQuery) {
                handleSearchUpdate("");
              }
              setSearchOpen((prev) => !prev);
            }}
          >
            {searchOpen ? (
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.3"
                strokeLinecap="round"
                className="w-3.5 h-3.5"
              >
                <path d="M18 6L6 18M6 6l12 12" />
              </svg>
            ) : (
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="w-3.5 h-3.5"
              >
                <circle cx="11" cy="11" r="7" />
                <path d="M20 20l-3.5-3.5" />
              </svg>
            )}
          </IslandIconButton>
        </div>

        {/* Morphing Language Switcher Drawer */}
        <AnimatePresence initial={false}>
          {langMenuOpen && (
            <motion.div
              key="island-lang-drawer"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={APPLE_SPRING}
              className="overflow-hidden"
            >
              <div className="px-3 pb-3 pt-1.5 border-t border-current/10">
                <div className="grid grid-cols-4 gap-1.5">
                  {langList.map((item) => {
                    const active = item.code === lang;
                    const displayLabel =
                      item.nativeName ||
                      item.label ||
                      item.name ||
                      item.code.toUpperCase();
                    return (
                      <motion.button
                        key={item.code}
                        type="button"
                        whileTap={{ scale: 0.93 }}
                        transition={TACTILE_SPRING}
                        onClick={() => handleLangPick(item.code)}
                        className={cn(
                          "relative py-2 px-1.5 rounded-2xl text-xs font-extrabold text-center transition-colors",
                          active
                            ? "text-[#231409]"
                            : isLight
                            ? "text-stone-700 hover:bg-stone-200/70"
                            : "text-[#E5D7BF] hover:bg-white/[0.07]"
                        )}
                      >
                        {active && (
                          <motion.span
                            layoutId="le14-island-active-lang"
                            transition={APPLE_SPRING}
                            className="absolute inset-0 rounded-2xl bg-gradient-to-b from-[#E8C574] to-[#C2933E] shadow-[0_4px_14px_rgba(200,162,82,0.35)]"
                          />
                        )}
                        <span className="relative z-10 block truncate">
                          {displayLabel}
                        </span>
                      </motion.button>
                    );
                  })}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Morphing Search Bar Drawer */}
        <AnimatePresence initial={false}>
          {searchOpen && (
            <motion.div
              key="island-search-drawer"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={APPLE_SPRING}
              className="overflow-hidden"
            >
              <div className="px-3 pb-3 pt-1.5 border-t border-current/10 flex items-center gap-2">
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchQuery}
                  onChange={(e) => handleSearchUpdate(e.target.value)}
                  placeholder={
                    SEARCH_PLACEHOLDER[lang] || SEARCH_PLACEHOLDER.ar
                  }
                  className={cn(
                    "w-full px-3.5 py-2 rounded-xl text-xs font-semibold outline-none border transition-colors",
                    isLight
                      ? "bg-stone-100 border-stone-300 text-stone-900 placeholder:text-stone-400 focus:border-[#C2933E]"
                      : "bg-white/[0.06] border-white/12 text-[#F5F1E8] placeholder:text-stone-500 focus:border-white/25"
                  )}
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => handleSearchUpdate("")}
                    className="text-[11px] font-bold text-[#F5F2EB] px-2 py-1 shrink-0"
                  >
                    ✕
                  </button>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}
