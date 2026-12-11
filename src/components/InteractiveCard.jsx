import React, { useRef, useState } from "react";

export default function InteractiveCard({ children, onClick, className = "" }) {
    const cardRef = useRef(null);
    const [tilt, setTilt] = useState({ rotateX: 0, rotateY: 0, spotX: 50, spotY: 50, active: false });

    const updatePointer = (clientX, clientY) => {
        const el = cardRef.current;
        if (!el) return;
        const rect = el.getBoundingClientRect();
        const x = clientX - rect.left;
        const y = clientY - rect.top;
        const pctX = (x / rect.width) * 100;
        const pctY = (y / rect.height) * 100;
        const rotateY = ((x - rect.width / 2) / (rect.width / 2)) * 7;
        const rotateX = -((y - rect.height / 2) / (rect.height / 2)) * 7;

        setTilt({ rotateX, rotateY, spotX: pctX, spotY: pctY, active: true });
    };

    const resetPointer = () => {
        setTilt((prev) => ({ ...prev, rotateX: 0, rotateY: 0, active: false }));
    };

    return (
        <div
            ref={cardRef}
            onClick={onClick}
            onMouseMove={(e) => updatePointer(e.clientX, e.clientY)}
            onMouseLeave={resetPointer}
            onTouchStart={(e) => {
                if (e.touches[0]) updatePointer(e.touches[0].clientX, e.touches[0].clientY);
            }}
            onTouchMove={(e) => {
                if (e.touches[0]) updatePointer(e.touches[0].clientX, e.touches[0].clientY);
            }}
            onTouchEnd={resetPointer}
            style={{
                transform: `perspective(750px) rotateX(${tilt.rotateX}deg) rotateY(${tilt.rotateY}deg) scale(${tilt.active ? 0.97 : 1
                    })`,
                transition: tilt.active
                    ? "transform 90ms ease-out"
                    : "transform 450ms cubic-bezier(0.22, 1, 0.36, 1)"
            }}
            className={`group relative cursor-pointer select-none will-change-transform ${className}`}
        >
            {/* Dynamic golden spotlight following touch/cursor */}
            <div
                className="pointer-events-none absolute -inset-1 rounded-2xl opacity-0 group-hover:opacity-100 group-active:opacity-100 transition-opacity duration-300 z-20"
                style={{
                    background: `radial-gradient(160px circle at ${tilt.spotX}% ${tilt.spotY}%, rgba(200, 162, 82, 0.22), transparent 75%)`
                }}
            />
            {children}
        </div>
    );
}