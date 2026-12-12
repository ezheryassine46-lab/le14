import React, { useEffect, useState } from "react";
import logoImg from "../assets/logo.png";

const LOGO_CACHE_KEY = "le14_clean_logo_v2";
let memoryCleanLogo = null;

function getInitialCleanLogo() {
  if (memoryCleanLogo) return memoryCleanLogo;
  if (typeof window !== "undefined") {
    try {
      const saved = localStorage.getItem(LOGO_CACHE_KEY);
      if (saved && saved.startsWith("data:image/png")) {
        memoryCleanLogo = saved;
        return saved;
      }
    } catch {
      // Ignore storage error
    }
  }
  return null;
}

export default function TransparentLogo({ alt = "Café Le 14", className = "" }) {
  const [src, setSrc] = useState(() => getInitialCleanLogo());

  useEffect(() => {
    if (src) return;

    const img = new Image();
    img.src = logoImg;
    img.onload = () => {
      try {
        const w = img.naturalWidth || img.width;
        const h = img.naturalHeight || img.height;
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;

        ctx.drawImage(img, 0, 0);
        const imageData = ctx.getImageData(0, 0, w, h);
        const data = imageData.data;

        let minX = w;
        let minY = h;
        let maxX = 0;
        let maxY = 0;
        let hasVisiblePixels = false;

        for (let y = 0; y < h; y++) {
          for (let x = 0; x < w; x++) {
            const i = (y * w + x) * 4;
            const r = data[i];
            const g = data[i + 1];
            const b = data[i + 2];
            const brightness = Math.max(r, g, b);

            if (brightness < 26) {
              data[i + 3] = 0;
            } else {
              if (brightness < 62) {
                const factor = (brightness - 26) / (62 - 26);
                data[i + 3] = Math.round(data[i + 3] * factor);
              }
              if (data[i + 3] > 20) {
                hasVisiblePixels = true;
                if (x < minX) minX = x;
                if (x > maxX) maxX = x;
                if (y < minY) minY = y;
                if (y > maxY) maxY = y;
              }
            }
          }
        }

        ctx.putImageData(imageData, 0, 0);

        let finalUrl = "";
        if (hasVisiblePixels && maxX > minX && maxY > minY) {
          const pad = 6;
          const cropX = Math.max(0, minX - pad);
          const cropY = Math.max(0, minY - pad);
          const cropW = Math.min(w - cropX, maxX - minX + pad * 2);
          const cropH = Math.min(h - cropY, maxY - minY + pad * 2);

          const trimmed = document.createElement("canvas");
          trimmed.width = cropW;
          trimmed.height = cropH;
          const tCtx = trimmed.getContext("2d");
          if (tCtx) {
            tCtx.drawImage(canvas, cropX, cropY, cropW, cropH, 0, 0, cropW, cropH);
            finalUrl = trimmed.toDataURL("image/png");
          }
        }

        if (!finalUrl) {
          finalUrl = canvas.toDataURL("image/png");
        }

        memoryCleanLogo = finalUrl;
        try {
          localStorage.setItem(LOGO_CACHE_KEY, finalUrl);
        } catch {
          // Ignore quota error
        }
        setSrc(finalUrl);
      } catch {
        setSrc(logoImg);
      }
    };
  }, [src]);

  return (
    <img
      src={src || logoImg}
      alt={alt}
      className={`${className} transition-opacity duration-300 ${
        src ? "opacity-100" : "opacity-0"
      }`}
    />
  );
}