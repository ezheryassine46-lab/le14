import React, { useState } from "react";
import logoImg from "../assets/logo.png";
import { cn } from "../utils/cn";
import { UI_TEXT, formatTableLabel } from "../data/translations";
import DynamicText from "./DynamicText";

function MusicEqualizer({ active }) {
  return (
    <span
      aria-hidden="true"
      className="inline-flex items-end gap-[2px] h-3 w-3 shrink-0"
    >
      <span
        className={cn(
          "w-[2.5px] rounded-full bg-[#C8A252] transition-all duration-300",
          active ? "h-3 animate-pulse" : "h-1 opacity-40"
        )}
      />
      <span
        style={{ animationDelay: "180ms" }}
        className={cn(
          "w-[2.5px] rounded-full bg-[#C8A252] transition-all duration-300",
          active ? "h-2 animate-bounce" : "h-1.5 opacity-40"
        )}
      />
      <span
        style={{ animationDelay: "320ms" }}
        className={cn(
          "w-[2.5px] rounded-full bg-[#C8A252] transition-all duration-300",
          active ? "h-2.5 animate-pulse" : "h-1 opacity-40"
        )}
      />
    </span>
  );
}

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
  const displayTable = formatTableLabel(table, lang);

  const isPending = liveOrder?.status === "pending";
  const isConfirmed = liveOrder?.status === "confirmed";
  const isRefused = liveOrder?.status === "rejected";

  // Determine dynamic live phrases for the right pill so the island is always alive
  let statusMode = "idle";
  if (liveOrder) {
    statusMode = isRefused ? "refused" : isConfirmed ? "confirmed" : "pending";
  } else if (draftCount > 0) {
    statusMode = "cart";
  }

  return (
    <div
      dir="ltr"
      className="fixed top-3 left-0 right-0 z-40 flex justify-center px-3 pointer-events-none"
    >
      <div
        onClick={() => setExpanded((prev) => !prev)}
        className={cn(
          "pointer-events-auto cursor-pointer backdrop-blur-2xl border shadow-[0_18px_45px_rgba(0,0,0,0.65)] overflow-hidden transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]",
          expanded ? "rounded-3xl" : "rounded-full",
          isLight
            ? "bg-[#FAF7F2]/95 border-stone-300 text-stone-900"
            : "bg-[#11100F]/95 border-[#C8A252]/45 text-[#F5F1E8]"
        )}
      >
        {/* Always-Visible Morphing Dynamic Island Pill */}
        <div className="flex items-center gap-2 px-3.5 py-2">
          <img
            src={logoImg}
            alt="Le 14"
            className="w-6 h-6 object-contain shrink-0"
          />

          {/* Morphing Brand Title */}
          <DynamicText
            words={["Le 14", "Café 14", "Salon 14"]}
            interval={4600}
            className="font-luxury text-sm font-bold text-[#C8A252] leading-none"
          />

          <span className="h-3.5 w-[1px] bg-current opacity-15" />

          {/* Morphing Auto-Detected Table Label */}
          <DynamicText
            text={displayTable}
            className="text-xs font-extrabold tabular-nums"
          />

          <span className="h-3.5 w-[1px] bg-current opacity-15" />

          {/* Live Dynamic Status Ticker */}
          <div
            className={cn(
              "flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold transition-colors duration-300",
              statusMode === "refused"
                ? "bg-red-500/20 text-red-400"
                : statusMode === "confirmed"
                ? "bg-[#1A5F63] text-[#2DD4BF]"
                : statusMode === "pending"
                ? "bg-[#C8A252]/20 text-[#C8A252]"
                : statusMode === "cart"
                ? "bg-[#C8A252] text-[#09090A]"
                : isLight
                ? "bg-stone-900/[0.06] text-stone-700"
                : "bg-white/[0.07] text-[#D8D0C5]"
            )}
          >
            {statusMode !== "cart" && (
              <span
                className={cn(
                  "w-1.5 h-1.5 rounded-full shrink-0",
                  statusMode === "refused"
                    ? "bg-red-400"
                    : statusMode === "confirmed"
                    ? "bg-[#2DD4BF] animate-ping"
                    : statusMode === "pending"
                    ? "bg-[#C8A252] animate-pulse"
                    : "bg-[#C8A252]"
                )}
              />
            )}

            {statusMode === "cart" ? (
              <DynamicText
                text={`${draftCount} • ${draftTotal} ${t.currency}`}
                className="tabular-nums font-extrabold"
              />
            ) : statusMode === "pending" ? (
              <DynamicText
                words={t.islandPendingPhrases}
                interval={2600}
                className="font-extrabold"
              />
            ) : statusMode === "confirmed" ? (
              <DynamicText
                words={t.islandConfirmedPhrases}
                interval={2800}
                className="font-extrabold"
              />
            ) : statusMode === "refused" ? (
              <DynamicText text={t.refusedStatus} className="font-extrabold" />
            ) : (
              <DynamicText
                words={t.islandIdlePhrases}
                interval={3200}
                className="font-bold"
              />
            )}
          </div>

          {/* Live Piano Equalizer Indicator */}
          <MusicEqualizer active={musicPlaying} />
        </div>

        {/* Expanded Interactive Drawer (Piano Music Control + Ticket + Cancel) */}
        {expanded && (
          <div
            dir={lang === "ar" ? "rtl" : "ltr"}
            className={cn(
              "px-4 pb-3.5 pt-2.5 border-t flex flex-wrap items-center justify-center gap-2 min-w-[280px]",
              isLight ? "border-stone-200" : "border-white/10"
            )}
          >
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleMusic?.();
              }}
              className={cn(
                "py-2 px-3.5 rounded-xl border text-xs font-extrabold flex items-center gap-2 transition-colors",
                musicPlaying
                  ? "bg-[#C8A252]/15 border-[#C8A252]/50 text-[#C8A252]"
                  : isLight
                  ? "bg-white border-stone-200 text-stone-600"
                  : "bg-white/[0.05] border-white/10 text-[#9C9386]"
              )}
            >
              <MusicEqualizer active={musicPlaying} />
              <span>{musicPlaying ? t.musicOn : t.musicOff}</span>
            </button>

            {liveOrder && ticketTorn && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setExpanded(false);
                  onShowTicket();
                }}
                className="py-2 px-3.5 rounded-xl bg-[#C8A252] text-[#09090A] text-xs font-extrabold"
              >
                {t.showTicketBtn}
              </button>
            )}

            {liveOrder && (isPending || isConfirmed) && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setExpanded(false);
                  onCancelOrder();
                }}
                className="py-2 px-3.5 rounded-xl bg-red-500/15 border border-red-500/40 text-red-400 text-xs font-extrabold hover:bg-red-500/25"
              >
                {t.cancelOrderBtn}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}