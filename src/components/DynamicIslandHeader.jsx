import React, { useLayoutEffect, useRef, useState } from "react";
import { cn } from "../utils/cn";
import {
  UI_TEXT,
  LANGUAGES,
  formatTableLabel
} from "../data/translations";
import TransparentLogo from "./TransparentLogo";

const TABLE_COUNT = 10;

const reducedMotion =
  typeof window !== "undefined" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const TRANSITION_MS = reducedMotion ? 0 : 300;

function IslandIconButton({ className = "", children, ...props }) {
  return (
    <button
      type="button"
      className={cn(
        "grid size-9 shrink-0 cursor-pointer place-items-center rounded-full text-[#C8A252] transition-colors hover:bg-white/10 active:scale-90",
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
}

export default function DynamicIslandHeader({
  table,
  lang = "ar",
  isLight = false,
  musicPlaying = false,
  onToggleMusic,
  onChangeLang,
  onSelectTable,
  search = "",
  onSearch,
  prompt = ""
}) {
  const [mode, setMode] = useState("home");
  const wrapRef = useRef(null);
  const searchInput = useRef(null);
  const tableTrigger = useRef(null);
  const langTrigger = useRef(null);
  const searchTrigger = useRef(null);
  const returnFocus = useRef(null);

  const t = UI_TEXT[lang] || UI_TEXT.ar;
  const currentLang =
    LANGUAGES.find((l) => l.code === lang) || LANGUAGES[0];
  const displayTable = formatTableLabel(table, lang);

  useLayoutEffect(() => {
    if (mode === "search") {
      searchInput.current?.focus({ preventScroll: true });
    } else if (returnFocus.current) {
      const trigger = {
        table: tableTrigger,
        search: searchTrigger,
        language: langTrigger
      }[returnFocus.current];
      trigger?.current?.focus({ preventScroll: true });
      returnFocus.current = null;
    }
  }, [mode]);

  const close = () => {
    if (mode === "home") return;
    returnFocus.current = mode;
    if (mode === "search") onSearch("");
    setMode("home");
  };

  useLayoutEffect(() => {
    if (mode === "home") return undefined;
    const onDocClick = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) close();
    };
    const onKey = (e) => e.key === "Escape" && close();
    document.addEventListener("mousedown", onDocClick);
    document.addEventListener("touchstart", onDocClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDocClick);
      document.removeEventListener("touchstart", onDocClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [mode]);

  const isDark = !isLight;
  const borderColor = isDark ? "border-white/[0.12]" : "border-stone-300/90";
  const bgColor = isDark ? "bg-[#0B0A09]/95" : "bg-[#FAF7F2]/95";
  const textColor = isDark ? "text-[#F5F1E8]" : "text-stone-900";
  const goldColor = isDark ? "text-[#C8A252]" : "text-[#7A5B1E]";

  return (
    <div
      dir="ltr"
      className="fixed top-2.5 left-0 right-0 z-40 flex justify-center px-2 pointer-events-none select-none"
    >
      <div
        ref={wrapRef}
        dir="rtl"
        className={cn(
          "pointer-events-auto relative mx-auto flex items-center overflow-hidden rounded-full",
          borderColor,
          bgColor,
          textColor,
          "transition-[width,height]",
          "duration-[300ms]",
          "ease-[cubic-bezier(.18,1.2,.34,1)]",
          mode === "home"
            ? "h-[52px] w-[94%] max-w-[380px]"
            : "h-[60px] w-full max-w-[480px]",
          "shadow-[0_14px_32px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,231,186,0.12)] backdrop-blur-xl"
        )}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden rounded-full"
        >
          <div
            className="absolute inset-0 bg-[linear-gradient(170deg,rgba(255,223,163,0.14)_0%,transparent_40%,transparent_70%,rgba(198,138,59,0.08)_100%)]"
          />
          <div
            className="absolute inset-x-[15%] top-0 h-px bg-[linear-gradient(90deg,transparent,rgba(255,229,175,0.55),transparent)]"
          />
          {mode !== "home" && (
            <div
              key={mode}
              className="absolute inset-0 animate-islandSheen bg-[linear-gradient(90deg,transparent_28%,rgba(255,219,155,0.25)_49%,transparent_70%)]"
            />
          )}
        </div>

        <div
          key={mode}
          className="relative w-full animate-islandContent"
          style={{ transition: "opacity 300ms ease" }}
        >
          {mode === "home" && (
            <div className="flex items-center gap-2 px-1">
              <button
                ref={langTrigger}
                type="button"
                aria-label="Change language"
                onClick={(e) => {
                  e.stopPropagation();
                  setMode("language");
                }}
                className={cn(
                  "inline-flex h-9 shrink-0 items-center gap-0.5 rounded-full border border-white/10 bg-white/5 px-2.5 text-[11px] font-black",
                  goldColor,
                  "transition-colors hover:bg-white/10"
                )}
              >
                <span>{currentLang.code.toUpperCase()}</span>
                <svg width="11" height="11" viewBox="0 0 24 24" fill="none" className="shrink-0">
                  <path d="m7 10 5 5 5-5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>

              <button
                ref={tableTrigger}
                type="button"
                aria-label="Select table"
                onClick={() => setMode("table")}
                className="flex min-w-0 flex-1 items-center justify-center gap-2 text-center"
              >
                <span className={cn("hidden shrink-0 text-xs font-bold", goldColor, "min-[360px]:inline")}>
                  LE 14
                </span>
                <span className="hidden h-3.5 w-px shrink-0 bg-white/15 min-[360px]:block" />
                <span className={cn("min-w-0 truncate text-xs font-bold", textColor)}>
                  {table ? displayTable : prompt}
                </span>
              </button>

              {onToggleMusic && (
                <button
                  type="button"
                  aria-label={musicPlaying ? "Pause music" : "Play music"}
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleMusic();
                  }}
                  className={cn(
                    "size-9 rounded-full flex items-center justify-center transition-colors active:scale-90",
                    musicPlaying
                      ? "bg-gradient-to-b from-[#D7B363] to-[#B8903D] text-[#09090A] shadow-[0_6px_18px_rgba(200,162,82,0.3)]"
                      : "bg-white/5 border border-white/10"
                  )}
                >
                  {musicPlaying ? (
                    <svg viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4">
                      <rect x="6" y="5" width="4" height="14" rx="1.2" />
                      <rect x="14" y="5" width="4" height="14" rx="1.2" />
                    </svg>
                  ) : (
                    <svg viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4 translate-x-[1px]">
                      <path d="M8 5.5v13l11-6.5z" />
                    </svg>
                  )}
                </button>
              )}

              <IslandIconButton
                ref={searchTrigger}
                aria-label="Search"
                onClick={() => setMode("search")}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                  <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="2" />
                  <path d="m21 21-4.3-4.3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                </svg>
              </IslandIconButton>
            </div>
          )}

          {mode === "language" && (
            <nav className="flex items-center gap-1.5 px-1.5">
              <div className="grid min-w-0 flex-1 grid-cols-2 gap-1.5">
                {LANGUAGES.map((l) => {
                  const active = l.code === lang;
                  return (
                    <button
                      key={l.code}
                      type="button"
                      aria-pressed={active}
                      onClick={(e) => {
                        e.stopPropagation();
                        onChangeLang?.(l.code);
                        close();
                      }}
                      className={cn(
                        "inline-flex h-9 min-w-0 items-center justify-center gap-1.5 rounded-full border px-2 text-xs font-bold transition-colors",
                        active
                          ? "border-[#ffe1ae] bg-[linear-gradient(145deg,#ffebca,#eabb84)] text-[#342113] shadow-sm"
                          : "border-white/10 text-ivory hover:bg-white/5"
                      )}
                    >
                      {l.label}
                      {active && (
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none">
                          <path d="m5 12 4 4L19 6" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      )}
                    </button>
                  );
                })}
              </div>
              <IslandIconButton aria-label="Close" onClick={close}>
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none">
                  <path d="M6 6l12 12M18 6 6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                </svg>
              </IslandIconButton>
            </nav>
          )}
          {mode === "table" && (
            <div className="flex items-center gap-1.5 px-1.5">
              <div className="snap-row flex min-w-0 flex-1 gap-1.5 overflow-x-auto [&::-webkit-scrollbar]:hidden">
                {Array.from({ length: TABLE_COUNT }, (_, i) => i + 1).map((n) => (
                  <button
                    key={n}
                    type="button"
                    aria-pressed={table === n}
                    onClick={() => {
                      onSelectTable?.(n);
                      close();
                    }}
                    className={cn(
                      "snap-start flex h-9 w-9 shrink-0 items-center justify-center rounded-full border text-xs font-bold tabular-nums transition-colors",
                      table === n
                        ? "border-gold bg-gold text-obsidian"
                        : "border-white/10 text-ivory hover:bg-white/5"
                    )}
                  >
                    {n}
                  </button>
                ))}
              </div>
              <IslandIconButton aria-label="Close" onClick={close}>
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none">
                  <path d="M6 6l12 12M18 6 6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                </svg>
              </IslandIconButton>
            </div>
          )}

          {mode === "search" && (
            <form
              onSubmit={(e) => e.preventDefault()}
              className="flex items-center gap-1.5 px-1.5"
            >
              <div className="flex h-9 min-w-0 flex-1 items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" className="shrink-0">
                  <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="2" />
                  <path d="m21 21-4.3-4.3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                </svg>
                <input
                  ref={searchInput}
                  value={search}
                  onChange={(e) => onSearch(e.target.value)}
                  placeholder={t.searchPlaceholder || "ابحث في القائمة..."}
                  className={cn(
                    "h-full min-w-0 flex-1 bg-transparent text-sm font-bold",
                    textColor,
                    "outline-none placeholder:text-muted placeholder:font-medium"
                  )}
                />
                {search && (
                  <button
                    type="button"
                    onClick={() => onSearch("")}
                    className="shrink-0 text-muted"
                    aria-label="Clear search"
                  >
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none">
                      <path d="M6 6l12 12M18 6 6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </button>
                )}
              </div>
              <IslandIconButton aria-label="Close search" onClick={close}>
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none">
                  <path d="M19 12H5m6 6-6-6 6-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </IslandIconButton>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}