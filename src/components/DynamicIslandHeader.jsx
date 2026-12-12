import React, { useState } from "react";
import { cn } from "../utils/cn";
import { UI_TEXT, formatTableLabel } from "../data/translations";
import DynamicText from "./DynamicText";
import TransparentLogo from "./TransparentLogo";

function MusicEqualizer({ active }) {
  return (
    <span
      aria-hidden="true"
      className="inline-flex items-end gap-[2.5px] h-3.5 w-3.5 shrink-0"
    >
      <span
        className={cn(
          "w-[2px] rounded-full bg-[#C8A252] transition-all duration-300",
          active ? "h-3.5 animate-pulse" : "h-1 opacity-40"
        )}
      />
      <span
        style={{ animationDelay: "160ms" }}
        className={cn(
          "w-[2px] rounded-full bg-[#C8A252] transition-all duration-300",
          active ? "h-2 animate-bounce" : "h-1.5 opacity-40"
        )}
      />
      <span
        style={{ animationDelay: "300ms" }}
        className={cn(
          "w-[2px] rounded-full bg-[#C8A252] transition-all duration-300",
          active ? "h-3 animate-pulse" : "h-1 opacity-40"
        )}
      />
    </span>
  );
}

const PLAYER_COPY = {
  ar: {
    trackTitle: "Café Le 14 • Nocturne",
    playingSub: "موسيقى الصالون • قيد التشغيل",
    pausedSub: "موسيقى الصالون • متوقفة"
  },
  fr: {
    trackTitle: "Café Le 14 • Nocturne",
    playingSub: "Ambiance Lounge • En lecture",
    pausedSub: "Ambiance Lounge • En pause"
  },
  en: {
    trackTitle: "Café Le 14 • Nocturne",
    playingSub: "Salon Piano • Now Playing",
    pausedSub: "Salon Piano • Paused"
  },
  it: {
    trackTitle: "Café Le 14 • Nocturne",
    playingSub: "Piano Lounge • In riproduzione",
    pausedSub: "Piano Lounge • In pausa"
  }
};

export default function DynamicIslandHeader({
  table,
  lang = "ar",
  isLight = false,
  liveOrder,
  draftCount = 0,
  draftTotal = 0,
  ticketTorn = false,
  musicPlaying = false,
  onToggleMusic,
  onShowTicket,
  onCancelOrder
}) {
  const [expanded, setExpanded] = useState(false);
  const t = UI_TEXT[lang] || UI_TEXT.ar;
  const playerCopy = PLAYER_COPY[lang] || PLAYER_COPY.ar;
  const displayTable = formatTableLabel(table, lang);

  const isPending = liveOrder?.status === "pending";
  const isConfirmed = liveOrder?.status === "confirmed";
  const isRefused =
    liveOrder?.status === "rejected" || liveOrder?.status === "refused";

  let statusMode = "idle";
  if (liveOrder) {
    statusMode = isRefused ? "refused" : isConfirmed ? "confirmed" : "pending";
  } else if (draftCount > 0) {
    statusMode = "cart";
  }

  return (
    <div
      dir="ltr"
      className="fixed top-2.5 left-0 right-0 z-40 flex justify-center px-2 pointer-events-none select-none"
    >
      <div
        onClick={() => setExpanded((prev) => !prev)}
        style={{
          boxShadow: isLight
            ? "0 14px 36px rgba(28, 25, 23, 0.14), inset 0 1px 0 rgba(255,255,255,0.9)"
            : "0 18px 44px rgba(0, 0, 0, 0.82), inset 0 1px 0 rgba(255, 255, 255, 0.12)"
        }}
        className={cn(
          "pointer-events-auto cursor-pointer backdrop-blur-2xl border overflow-hidden active:scale-[0.98]",
          "transition-all duration-300 ease-[cubic-bezier(0.2,1.18,0.35,1)]",
          expanded
            ? "w-full max-w-[365px] rounded-[28px]"
            : "w-auto max-w-[96vw] rounded-full",
          isLight
            ? "bg-[#FAF7F2]/95 border-stone-300/90 text-stone-900"
            : "bg-[#0B0A09]/95 border-white/[0.12] text-[#F5F1E8]"
        )}
      >
        <div className="flex items-center justify-between gap-2.5 px-3.5 py-2 whitespace-nowrap">
          <div className="flex items-center gap-2 shrink-0">
            <TransparentLogo
              alt="Le 14"
              className="w-5 h-5 object-contain shrink-0"
            />
            <span className="font-luxury text-[13px] font-bold text-[#C8A252] tracking-wide">
              Le 14
            </span>
            <span className="text-[11px] font-extrabold opacity-75 tabular-nums">
              • {displayTable}
            </span>
          </div>

          <div className="flex items-center justify-end gap-2.5 min-w-0 flex-1">
            <div
              className={cn(
                "min-w-[126px] px-1.5 text-center text-[11px] font-extrabold tracking-tight",
                statusMode === "refused"
                  ? "text-red-300"
                  : statusMode === "confirmed"
                  ? "text-teal-300"
                  : statusMode === "pending" || statusMode === "cart"
                  ? "text-[#E8CFA0]"
                  : isLight
                  ? "text-stone-700"
                  : "text-[#D8D0C5]"
              )}
            >
              {statusMode === "cart" ? (
                <DynamicText
                  text={`${draftCount} • ${draftTotal} ${t.currency}`}
                  className="tabular-nums font-extrabold whitespace-nowrap"
                />
              ) : statusMode === "pending" ? (
                <DynamicText
                  words={t.islandPendingPhrases}
                  interval={2800}
                  className="font-extrabold whitespace-nowrap"
                />
              ) : statusMode === "confirmed" ? (
                <DynamicText
                  words={t.islandConfirmedPhrases}
                  interval={3000}
                  className="font-extrabold whitespace-nowrap"
                />
              ) : statusMode === "refused" ? (
                <DynamicText
                  text={t.refusedStatus}
                  className="font-extrabold whitespace-nowrap"
                />
              ) : (
                <DynamicText
                  words={t.islandIdlePhrases}
                  interval={3400}
                  className="font-bold whitespace-nowrap"
                />
              )}
            </div>

            <MusicEqualizer active={musicPlaying} />
          </div>
        </div>

        {/* Expanded Mini Player + Order Controls */}
        <div
          style={{
            maxHeight: expanded ? "210px" : "0px",
            opacity: expanded ? 1 : 0,
            transition:
              "max-height 300ms cubic-bezier(0.2, 1.15, 0.35, 1), opacity 220ms ease"
          }}
          className="overflow-hidden"
        >
          <div
            dir={lang === "ar" ? "rtl" : "ltr"}
            onClick={(e) => e.stopPropagation()}
            className="px-3.5 pb-3.5 pt-1.5 space-y-2.5"
          >
            <div
              dir="ltr"
              className={cn(
                "flex items-center justify-between gap-3 p-2.5 rounded-2xl",
                isLight ? "bg-stone-900/[0.05]" : "bg-white/[0.05]"
              )}
            >
              <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#1C1915] to-[#0B0A09] border border-white/10 flex items-center justify-center shrink-0">
                <MusicEqualizer active={musicPlaying} />
              </div>

              <div className="flex-1 min-w-0 text-left">
                <p className="text-xs font-extrabold truncate">
                  {playerCopy.trackTitle}
                </p>
                <p
                  className={cn(
                    "text-[10px] font-semibold truncate mt-0.5",
                    isLight ? "text-stone-500" : "text-[#9C9386]"
                  )}
                >
                  {musicPlaying ? playerCopy.playingSub : playerCopy.pausedSub}
                </p>

                <div className="mt-1.5 h-1 w-full rounded-full bg-white/10 overflow-hidden">
                  <div
                    className={cn(
                      "h-full rounded-full bg-gradient-to-r from-[#B8903D] to-[#E8CFA0] transition-all duration-700",
                      musicPlaying ? "w-2/3 animate-pulse" : "w-1/4 opacity-45"
                    )}
                  />
                </div>
              </div>

              <button
                type="button"
                aria-label={musicPlaying ? "Pause Music" : "Play Music"}
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleMusic?.();
                }}
                className="w-10 h-10 rounded-xl bg-gradient-to-b from-[#D7B363] to-[#B8903D] text-[#09090A] flex items-center justify-center shrink-0 shadow-[0_6px_18px_rgba(200,162,82,0.3)] active:scale-90 transition-transform"
              >
                {musicPlaying ? (
                  <svg viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4">
                    <rect x="6" y="5" width="4" height="14" rx="1.2" />
                    <rect x="14" y="5" width="4" height="14" rx="1.2" />
                  </svg>
                ) : (
                  <svg
                    viewBox="0 0 24 24"
                    fill="currentColor"
                    className="w-4 h-4 translate-x-[1px]"
                  >
                    <path d="M8 5.5v13l11-6.5z" />
                  </svg>
                )}
              </button>
            </div>

            {liveOrder && (ticketTorn || isPending) && (
              <div className="flex items-center gap-2">
                {ticketTorn && (
                  <button
                    type="button"
                    onClick={() => {
                      setExpanded(false);
                      onShowTicket?.();
                    }}
                    className="flex-1 py-2 px-3 rounded-xl bg-gradient-to-b from-[#D7B363] to-[#B8903D] text-[#09090A] text-xs font-extrabold active:scale-95 transition-transform"
                  >
                    {t.showTicketBtn}
                  </button>
                )}

                {isPending && (
                  <button
                    type="button"
                    onClick={() => {
                      setExpanded(false);
                      onCancelOrder?.();
                    }}
                    className="flex-1 py-2 px-3 rounded-xl bg-red-500/15 text-red-300 text-xs font-extrabold hover:bg-red-500/25 active:scale-95 transition-transform"
                  >
                    {t.cancelOrderBtn}
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}