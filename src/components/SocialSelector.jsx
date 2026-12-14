import React, { useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { cn } from "../utils/cn";

const CAFE_PLATFORMS = [
  {
    name: "Instagram",
    domain: "instagram.com",
    handle: "@cafe.le14",
    url: "https://instagram.com",
    icon: (
      <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
        <rect x="3" y="3" width="18" height="18" rx="5" />
        <circle cx="12" cy="12" r="4" />
        <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
      </svg>
    )
  },
  {
    name: "WhatsApp",
    domain: "wa.me",
    handle: "Café Le 14 • Aïn El Aouda",
    url: "https://wa.me",
    icon: (
      <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
        <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
      </svg>
    )
  },
  {
    name: "Google Maps",
    domain: "maps.google.com",
    handle: "Café Le 14 • الموقع",
    url: "https://maps.google.com/?q=Cafe+Le+14+Ain+El+Aouda",
    icon: (
      <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
        <path d="M12 21s-6-5.33-6-10a6 6 0 1 1 12 0c0 4.67-6 10-6 10z" />
        <circle cx="12" cy="11" r="2.2" />
      </svg>
    )
  }
];

const ICON_SIZE = 40;
const ICON_GAP = 16;

export default function SocialSelector({ className = "" }) {
  const [selected, setSelected] = useState(CAFE_PLATFORMS[0]);
  const shouldReduceMotion = useReducedMotion();

  return (
    <footer
      dir="ltr"
      className={cn(
        "mt-14 pt-8 pb-6 border-t border-white/[0.08] text-center",
        className
      )}
    >
      <div className="flex items-center justify-center mb-3">
        <div className="relative flex w-fit items-center justify-center gap-4">
          {CAFE_PLATFORMS.map((platform) => {
            const active = selected.name === platform.name;
            return (
              <button
                key={platform.name}
                type="button"
                aria-label={platform.name}
                onClick={() => setSelected(platform)}
                className={cn(
                  "relative z-10 h-10 w-10 flex items-center justify-center rounded-full transition-colors",
                  active ? "text-[#09090A]" : "text-[#9C9386] hover:text-[#F5F1E8]"
                )}
              >
                {platform.icon}
              </button>
            );
          })}

          <motion.div
            animate={
              shouldReduceMotion
                ? {}
                : {
                    x:
                      CAFE_PLATFORMS.findIndex((p) => p.name === selected.name) *
                      (ICON_SIZE + ICON_GAP)
                  }
            }
            initial={false}
            transition={{
              type: "spring",
              stiffness: 480,
              damping: 30
            }}
            className="absolute left-0 z-0 h-10 w-10 rounded-full bg-[#C8A252]"
          />
        </div>
      </div>

      <a
        href={selected.url}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-block text-xs text-[#9C9386] hover:text-[#F5F2EB] transition-colors"
      >
        <span className="font-luxury text-base font-bold text-[#F5F1E8] block">
          {selected.handle}
        </span>
        <span className="text-[11px] text-[#9C9386]">{selected.domain} ↗</span>
      </a>
    </footer>
  );
}