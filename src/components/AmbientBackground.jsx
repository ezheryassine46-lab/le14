import React from "react";

export default function AmbientBackground() {
    return (
        <div className="fixed inset-0 z-0 overflow-hidden pointer-events-none select-none">
            {/* Base deep obsidian canvas */}
            <div className="absolute inset-0 bg-[#09090A]" />

            {/* Drifting warm champagne-gold & amber light orbs */}
            <div className="absolute -top-24 -right-20 w-80 h-80 rounded-full bg-[#C8A252]/[0.11] blur-[95px] animate-orb-1" />
            <div className="absolute top-[38%] -left-24 w-72 h-72 rounded-full bg-[#8C5A1E]/[0.12] blur-[100px] animate-orb-2" />
            <div className="absolute bottom-10 right-10 w-80 h-80 rounded-full bg-[#C8A252]/[0.08] blur-[110px] animate-orb-1" />

            {/* Subtle floating golden embers / coffee aroma motes */}
            <span className="absolute top-[28%] right-[22%] w-1.5 h-1.5 rounded-full bg-[#C8A252]/40 blur-[1px] animate-steam-1" />
            <span className="absolute top-[55%] left-[28%] w-1 h-1 rounded-full bg-[#C8A252]/50 animate-steam-2" />
            <span className="absolute top-[75%] right-[35%] w-1.5 h-1.5 rounded-full bg-[#E6C77B]/35 blur-[1px] animate-steam-3" />
            <span className="absolute top-[42%] right-[65%] w-1 h-1 rounded-full bg-[#C8A252]/40 animate-steam-1" />

            {/* Ultra-fine architectural vignette */}
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_35%,rgba(5,5,6,0.75)_100%)]" />
        </div>
    );
}