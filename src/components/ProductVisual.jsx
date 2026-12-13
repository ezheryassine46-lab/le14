import React, { useState } from "react";

export default function ProductVisual({ item, variant = "grid" }) {
    const [imgError, setImgError] = useState(false);
    const isAtayCutout = item.id === "atay" && item.imageUrl && !imgError;
    const hasPhoto = Boolean(item.imageUrl) && !imgError;

    const boxClass =
        variant === "carousel"
            ? "w-36 h-44"
            : variant === "sheet"
                ? "w-20 h-20 shrink-0"
                : "w-full aspect-[4/5]";

    if (isAtayCutout) {
        return (
            <div
                className={`relative ${boxClass} rounded-2xl bg-gradient-to-b from-[#1A1713]/90 to-[#0C0C0D]/90 backdrop-blur-md border border-white/[0.08] group-hover:border-[#C8A252]/50 flex items-center justify-center overflow-hidden transition-all duration-500`}
            >
                <div className="absolute w-24 h-24 rounded-full bg-[#C8A252]/20 blur-2xl group-hover:bg-[#C8A252]/35 transition-all duration-500 pointer-events-none" />
                <img
                    src={item.imageUrl}
                    alt={item.name}
                    onError={() => setImgError(true)}
                    onContextMenu={(e) => e.preventDefault()}
                    style={{ WebkitTouchCallout: "none" }}
                    className="relative z-10 w-[82%] h-[82%] object-contain animate-float-slow drop-shadow-[0_18px_24px_rgba(0,0,0,0.95)] group-hover:scale-110 transition-transform duration-500"
                />
                {/* Diagonal Gold Shimmer */}
                <div className="pointer-events-none absolute inset-0 w-1/2 bg-gradient-to-r from-transparent via-[#C8A252]/20 to-transparent -translate-x-full group-hover:animate-shimmer group-active:animate-shimmer" />
            </div>
        );
    }

    if (hasPhoto) {
        return (
            <div
                className={`relative ${boxClass} rounded-2xl overflow-hidden bg-[#151413] border border-white/[0.08] group-hover:border-[#C8A252]/50 shadow-[0_14px_34px_rgba(0,0,0,0.85)] transition-all duration-500`}
            >
                <img
                    src={item.imageUrl}
                    alt={item.name}
                    onError={() => setImgError(true)}
                    onContextMenu={(e) => e.preventDefault()}
                    style={{ WebkitTouchCallout: "none" }}
                    className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700 ease-out"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#09090A] via-[#09090A]/20 to-transparent pointer-events-none" />
                <div className="pointer-events-none absolute inset-0 w-1/2 bg-gradient-to-r from-transparent via-white/15 to-transparent -translate-x-full group-hover:animate-shimmer group-active:animate-shimmer" />
            </div>
        );
    }

    return (
        <div
            className={`relative ${boxClass} rounded-2xl bg-gradient-to-b from-[#191714]/90 via-[#121110]/90 to-[#0C0C0D]/90 backdrop-blur-md border border-[#C8A252]/25 group-hover:border-[#C8A252]/60 flex flex-col items-center justify-center overflow-hidden shadow-[0_14px_30px_rgba(0,0,0,0.8)] transition-all duration-500`}
        >
            <div className="absolute w-20 h-20 rounded-full bg-[#C8A252]/10 group-hover:bg-[#C8A252]/25 blur-2xl transition-all duration-500 pointer-events-none" />
            <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="#C8A252"
                strokeWidth="1.3"
                className={`${variant === "sheet" ? "w-8 h-8" : "w-12 h-12"
                    } relative z-10 opacity-90 group-hover:scale-110 transition-transform duration-500`}
            >
                {item.category === "مشروبات باردة" ? (
                    <>
                        <path d="M9 3h6l1 4v12a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2V7l1-4Z" />
                        <path d="M8 11h8" />
                    </>
                ) : (
                    <>
                        <path d="M4 15c2-4 5-6 8-6s6 2 8 6" />
                        <path d="M3 15h18v1a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3v-1Z" />
                        <path d="M12 5v2" />
                    </>
                )}
            </svg>
            {variant !== "sheet" && (
                <span className="text-[10px] tracking-[0.22em] text-[#C8A252]/60 uppercase mt-2">
                    LE 14
                </span>
            )}
            <div className="pointer-events-none absolute inset-0 w-1/2 bg-gradient-to-r from-transparent via-[#C8A252]/15 to-transparent -translate-x-full group-hover:animate-shimmer group-active:animate-shimmer" />
        </div>
    );
}