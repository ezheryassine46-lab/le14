import { useEffect, useState } from 'react';

function ArtisanalLineArt({ itemId, category, size = 'md' }) {
  const iconSize = size === 'lg' ? 'w-16 h-16' : 'w-12 h-12';

  switch (itemId) {
    case 'eau_minerale':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={iconSize} aria-hidden="true">
          <path
            d="M27 10H37V15L41 21V50A4 4 0 0 1 37 54H27A4 4 0 0 1 23 50V21L27 15V10Z"
            stroke="#C8A252"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path d="M26 14H38" stroke="#F5F1E8" strokeWidth="1.3" strokeLinecap="round" opacity="0.7" />
          <path d="M23 30H41M23 40H41" stroke="#C8A252" strokeWidth="1.2" opacity="0.55" />
          <path d="M32 24C34.2 27 35 28.8 35 30.2A3 3 0 0 1 29 30.2C29 28.8 29.8 27 32 24Z" stroke="#F5F1E8" strokeWidth="1.2" opacity="0.8" />
        </svg>
      );

    case 'soda':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={iconSize} aria-hidden="true">
          <path
            d="M22 18H42L39 51A3 3 0 0 1 36 54H28A3 3 0 0 1 25 51L22 18Z"
            stroke="#C8A252"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path d="M35 18L41 9" stroke="#C8A252" strokeWidth="1.5" strokeLinecap="round" />
          <circle cx="29" cy="31" r="1.6" stroke="#F5F1E8" strokeWidth="1.2" />
          <circle cx="35" cy="37" r="1.4" stroke="#F5F1E8" strokeWidth="1.2" />
          <circle cx="31" cy="44" r="1.8" stroke="#C8A252" strokeWidth="1.2" />
          <path d="M23.5 27H40.5" stroke="#C8A252" strokeWidth="1.2" opacity="0.6" />
        </svg>
      );

    case 'ftour':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={iconSize} aria-hidden="true">
          <ellipse cx="32" cy="44" rx="22" ry="7.5" stroke="#C8A252" strokeWidth="1.5" />
          <path
            d="M24 30C24 25.5 27.5 22.5 31.5 22.5C35.5 22.5 39 25.5 39 30C39 34 36 37 31.5 37C27 37 24 34 24 30Z"
            stroke="#F5F1E8"
            strokeWidth="1.4"
          />
          <path d="M31.5 22.5V19M29.5 19H33.5" stroke="#C8A252" strokeWidth="1.4" strokeLinecap="round" />
          <path d="M39 27C42 26.5 43.5 28.5 42.5 31.5C42 33 40 34 38.5 33.5" stroke="#C8A252" strokeWidth="1.4" strokeLinecap="round" />
          <path d="M24 29C21 28 19 25 18 22.5" stroke="#C8A252" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      );

    case 'harira':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={iconSize} aria-hidden="true">
          <path
            d="M15 34H49C49 43 41.5 49 32 49C22.5 49 15 43 15 34Z"
            stroke="#C8A252"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path d="M22 52.5H42" stroke="#C8A252" strokeWidth="1.5" strokeLinecap="round" opacity="0.7" />
          <path
            d="M25 26C23.5 23 24.5 20 26.5 18M32 25C30.5 22 31.5 19 33.5 17M39 26C37.5 23 38.5 20 40.5 18"
            stroke="#F5F1E8"
            strokeWidth="1.3"
            strokeLinecap="round"
            opacity="0.75"
          />
          <path d="M18 34C22 31.5 42 31.5 46 34" stroke="#C8A252" strokeWidth="1.2" opacity="0.6" />
        </svg>
      );

    case 'harcha':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={iconSize} aria-hidden="true">
          <ellipse cx="32" cy="36" rx="18" ry="10" stroke="#C8A252" strokeWidth="1.5" />
          <path
            d="M14 36V39.5C14 45 22 49.5 32 49.5C42 49.5 50 45 50 39.5V36"
            stroke="#F5F1E8"
            strokeWidth="1.3"
            opacity="0.75"
          />
          <path d="M22 31L42 41M22 41L42 31" stroke="#C8A252" strokeWidth="1.2" strokeLinecap="round" opacity="0.55" />
          <path d="M32 16V23M32 18.5L29 16.5M32 21L35 19" stroke="#C8A252" strokeWidth="1.3" strokeLinecap="round" />
        </svg>
      );

    case 'msemen':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={iconSize} aria-hidden="true">
          <path
            d="M15 30L32 20L49 30L32 40L15 30Z"
            stroke="#F5F1E8"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path
            d="M15 36L32 46L49 36"
            stroke="#C8A252"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M17 42L32 51L47 42"
            stroke="#C8A252"
            strokeWidth="1.3"
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity="0.65"
          />
        </svg>
      );

    case 'pain_chocolat':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={iconSize} aria-hidden="true">
          <path
            d="M15 39C15 30 21.5 24 32 24C42.5 24 49 30 49 39C49 42.5 45.5 45 41 45H23C18.5 45 15 42.5 15 39Z"
            stroke="#F5F1E8"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path d="M23 25C25 31 25 38 23 45M41 25C39 31 39 38 41 45" stroke="#C8A252" strokeWidth="1.3" strokeLinecap="round" opacity="0.8" />
          <circle cx="28" cy="38" r="2.2" stroke="#C8A252" strokeWidth="1.4" />
          <circle cx="36" cy="38" r="2.2" stroke="#C8A252" strokeWidth="1.4" />
        </svg>
      );

    case 'jben':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={iconSize} aria-hidden="true">
          <path
            d="M16 39L34 22L48 34V43H16V39Z"
            stroke="#C8A252"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path d="M16 39H48" stroke="#F5F1E8" strokeWidth="1.2" opacity="0.55" />
          <circle cx="28" cy="35" r="2" stroke="#C8A252" strokeWidth="1.2" />
          <circle cx="37" cy="36" r="1.5" stroke="#C8A252" strokeWidth="1.2" />
          <path d="M13 48H51" stroke="#C8A252" strokeWidth="1.4" strokeLinecap="round" opacity="0.65" />
        </svg>
      );

    default:
      if (category === 'مشروبات ساخنة') {
        return (
          <svg viewBox="0 0 64 64" fill="none" className={iconSize} aria-hidden="true">
            <path d="M26 16C24.5 13 25.5 10 27 8M34 16C32.5 13 33.5 10 35 8" stroke="#C8A252" strokeWidth="1.4" strokeLinecap="round" />
            <path d="M17 24H42C42.6 24 43 24.5 43 25.2L41 39A7.5 7.5 0 0 1 33.5 45.5H25.5A7.5 7.5 0 0 1 18 39L16 25.2C16 24.5 16.4 24 17 24Z" stroke="#F5F1E8" strokeWidth="1.5" strokeLinejoin="round" />
            <path d="M42.5 28H45.5A4.5 4.5 0 0 1 45.5 37H41.5" stroke="#C8A252" strokeWidth="1.5" strokeLinecap="round" />
            <path d="M15 50H45" stroke="#C8A252" strokeWidth="1.4" strokeLinecap="round" opacity="0.65" />
          </svg>
        );
      }
      return (
        <svg viewBox="0 0 64 64" fill="none" className={iconSize} aria-hidden="true">
          <path
            d="M19 30H45C45 38 39 44 32 44C25 44 19 38 19 30Z"
            stroke="#C8A252"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path d="M32 44V52M24 52H40" stroke="#C8A252" strokeWidth="1.5" strokeLinecap="round" />
          <path d="M25 30C25 25.5 28 22 32 22C36 22 39 25.5 39 30" stroke="#F5F1E8" strokeWidth="1.4" />
        </svg>
      );
  }
}

function isFloatingTransparentCutout(imageUrl) {
  if (!imageUrl) return false;
  return imageUrl.startsWith('/images/') || imageUrl.includes('pngaz.com');
}

export default function ProductArtwork({
  itemId,
  imageUrl,
  name,
  category,
  size = 'md',
  className = '',
}) {
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [imageUrl]);

  const hasValidUrl = Boolean(imageUrl && imageUrl.trim()) && !imgError;
  const isFloatingPng = hasValidUrl && isFloatingTransparentCutout(imageUrl);

  // True-alpha PNG cutouts (Mistjar local assets + Moroccan tea pngaz) float borderlessly on #0E0E0F
  if (isFloatingPng) {
    return (
      <div className={`relative w-full h-full flex items-center justify-center ${className}`}>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-1 rounded-full blur-2xl opacity-75 transition-opacity duration-300 group-hover:opacity-100"
          style={{
            background:
              'radial-gradient(circle at 50% 54%, rgba(200, 162, 82, 0.22) 0%, rgba(168, 102, 34, 0.08) 46%, transparent 74%)',
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-1 w-3/5 h-3 rounded-full bg-black/75 blur-md"
        />
        <img
          src={imageUrl}
          alt={name}
          loading="lazy"
          onError={() => setImgError(true)}
          className="relative z-10 w-[88%] h-[88%] object-contain select-none drop-shadow-[0_14px_24px_rgba(0,0,0,0.88)] transition-transform duration-300 ease-out group-hover:scale-105 group-active:scale-95"
        />
      </div>
    );
  }

  const circleSize = size === 'lg' ? 'w-36 h-36' : 'w-28 h-28';

  // Full photography (Unsplash) OR empty/fallback bespoke gold line-art inside a borderless circular dark-vignette studio frame
  return (
    <div className={`relative w-full h-full flex items-center justify-center ${className}`}>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-2 rounded-full blur-2xl opacity-60 transition-opacity duration-300 group-hover:opacity-90"
        style={{
          background:
            'radial-gradient(circle at 50% 50%, rgba(200, 162, 82, 0.18) 0%, transparent 72%)',
        }}
      />

      <div
        className={`${circleSize} mx-auto rounded-full overflow-hidden relative shadow-[0_12px_30px_rgba(0,0,0,0.85)] ring-1 ring-[#C8A252]/25 bg-[#121110] flex items-center justify-center transition-transform duration-300 ease-out group-hover:scale-105 group-active:scale-95`}
      >
        {hasValidUrl ? (
          <img
            src={imageUrl}
            alt={name}
            loading="lazy"
            onError={() => setImgError(true)}
            className="w-full h-full object-cover select-none"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-[radial-gradient(circle_at_50%_45%,rgba(200,162,82,0.14),rgba(14,14,15,0.96)_72%)]">
            <ArtisanalLineArt itemId={itemId} category={category} size={size} />
          </div>
        )}

        {/* Inner dark vignette blending into #0E0E0F */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-full shadow-[inset_0_0_18px_rgba(14,14,15,0.75)]"
        />
      </div>
    </div>
  );
}
