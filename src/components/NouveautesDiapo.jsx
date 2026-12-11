import React, { useState, useEffect, useRef } from "react";

export default function NouveautesDiapo({ items, onSelect }) {
    const [currentIndex, setCurrentIndex] = useState(0);
    const [paused, setPaused] = useState(false);
    const touchStartX = useRef(null);

    useEffect(() => {
        if (!items || items.length <= 1 || paused) return;
        const timer = setInterval(() => {
            setCurrentIndex((prev) => (prev + 1) % items.length);
        }, 3600);
        return () => clearInterval(timer);
    }, [items, paused]);

    if (!items || items.length === 0) return null;

    const activeItem = items[currentIndex % items.length];

    const handleTouchStart = (e) => {
        setPaused(true);
        touchStartX.current = e.touches[0].clientX;
    };

    const handleTouchEnd = (e) => {
        if (touchStartX.current !== null) {
            const diff = e.changedTouches[0].clientX - touchStartX.current;
            if (Math.abs(diff) > 40) {
                if (diff > 0) {
                    setCurrentIndex((prev) => (prev + 1) % items.length);
                } else {
                    setCurrentIndex((prev) => (prev - 1 + items.length) % items.length);
                }
            }
        }
        touchStartX.current = null;
        setTimeout(() => setPaused(false), 2000);
    };

    return (
        <section className="mb-6">
            <div className="flex items-center justify-between mb-2.5">
                <div className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#C8A252]" />
                    <h2 className="text-sm font-bold text-[#F5F1E8]">جديد ومختارات Le 14</h2>
                </div>
                <span className="text-[10px] tracking-[0.22em] text-[#C8A252] uppercase">
                    NOUVEAUTÉS
                </span>
            </div>

            {/* Auto-Advancing Diaporama Card */}
            <div
                onClick={() => onSelect(activeItem)}
                onMouseEnter={() => setPaused(true)}
                onMouseLeave={() => setPaused(false)}
                onTouchStart={handleTouchStart}
                onTouchEnd={handleTouchEnd}
                className="relative w-full h-52 rounded-3xl overflow-hidden bg-[#151311] border border-[#C8A252]/35 shadow-[0_18px_45px_rgba(0,0,0,0.9)] cursor-pointer group select-none"
            >
                {/* Top Diapo Progress Bars */}
                <div className="absolute top-3 left-3 right-3 z-30 flex gap-1.5">
                    {items.map((it, idx) => (
                        <button
                            key={it.id}
                            type="button"
                            aria-label={it.name}
                            onClick={(e) => {
                                e.stopPropagation();
                                setCurrentIndex(idx);
                            }}
                            className="h-1 flex-1 rounded-full bg-white/20 overflow-hidden"
                        >
                            <div
                                className={`h-full rounded-full transition-all duration-500 ${idx === currentIndex
                                        ? "w-full bg-[#C8A252]"
                                        : idx < currentIndex
                                            ? "w-full bg-[#C8A252]/50"
                                            : "w-0"
                                    }`}
                            />
                        </button>
                    ))}
                </div>

                {/* Crossfading Slides with Smooth Ken Burns Zoom */}
                {items.map((item, idx) => {
                    const isCurrent = idx === currentIndex;
                    const isCutout = item.id === "atay";
                    return (
                        <div
                            key={item.id}
                            className={`absolute inset-0 transition-all duration-700 ease-out ${isCurrent
                                    ? "opacity-100 scale-100 pointer-events-auto"
                                    : "opacity-0 scale-105 pointer-events-none"
                                }`}
                        >
                            {item.imageUrl ? (
                                isCutout ? (
                                    <div className="w-full h-full flex items-center justify-end pl-6 bg-gradient-to-l from-[#1C1812] to-[#0D0D0E]">
                                        <img
                                            src={item.imageUrl}
                                            alt={item.name}
                                            className="h-40 w-40 object-contain drop-shadow-[0_15px_25px_rgba(0,0,0,0.95)] animate-float-slow"
                                        />
                                    </div>
                                ) : (
                                    <img
                                        src={item.imageUrl}
                                        alt={item.name}
                                        className={`w-full h-full object-cover transition-transform duration-[4000ms] ease-out ${isCurrent ? "scale-110" : "scale-100"
                                            }`}
                                    />
                                )
                            ) : (
                                <div className="w-full h-full bg-gradient-to-br from-[#1C1914] to-[#0D0D0E]" />
                            )}

                            {/* Dark Gradient Overlay for Crisp Typography */}
                            <div className="absolute inset-0 bg-gradient-to-t from-[#09090A] via-[#09090A]/45 to-black/25" />

                            {/* Slide Content */}
                            <div className="absolute bottom-4 right-4 left-4 z-20 flex items-end justify-between gap-3">
                                <div>
                                    <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#C8A252]/20 border border-[#C8A252]/40 text-[#C8A252] text-[10px] font-semibold mb-1.5">
                                        {item.category}
                                    </span>
                                    <h3 className="text-lg font-extrabold text-[#F5F1E8] leading-tight">
                                        {item.name}
                                    </h3>
                                    {item.subtitle && (
                                        <p className="text-xs text-[#9C9386] mt-0.5">{item.subtitle}</p>
                                    )}
                                </div>

                                <div className="shrink-0 text-left">
                                    <span className="block text-sm font-extrabold text-[#C8A252] mb-1.5">
                                        {item.priceType === "options"
                                            ? `من ${item.price} د.م.`
                                            : `${item.price} د.م.`}
                                    </span>
                                    <span className="inline-block px-3.5 py-1.5 rounded-full bg-[#C8A252] text-[#11100F] text-xs font-bold shadow-lg group-hover:scale-105 transition-transform">
                                        اطلب الآن
                                    </span>
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>
        </section>
    );
}