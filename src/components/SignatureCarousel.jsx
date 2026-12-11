import { useRef, useState } from 'react';
import { SparkleIcon } from './Icons.jsx';
import { formatCardPrice } from './MenuGrid.jsx';
import ProductArtwork from './ProductArtwork.jsx';

const SIGNATURE_ORDER = ['atay', 'qahwa', 'cappuccino', 'jus_avocat', 'mojito', 'zaazaa'];

export default function SignatureCarousel({ items, onSelectItem }) {
  const scrollRef = useRef(null);
  const [activeIndex, setActiveIndex] = useState(0);

  const signatureItems = items
    .filter((item) => item.featured && item.available !== false)
    .sort((a, b) => {
      const idxA = SIGNATURE_ORDER.indexOf(a.id);
      const idxB = SIGNATURE_ORDER.indexOf(b.id);
      const rankA = idxA === -1 ? 999 : idxA;
      const rankB = idxB === -1 ? 999 : idxB;
      return rankA - rankB;
    });

  if (signatureItems.length === 0) return null;

  const handleScroll = () => {
    const el = scrollRef.current;
    if (!el || signatureItems.length <= 1) return;
    const containerRect = el.getBoundingClientRect();
    const containerCenter = containerRect.left + containerRect.width / 2;

    let closestIdx = 0;
    let minDistance = Infinity;
    Array.from(el.children).forEach((child, idx) => {
      const rect = child.getBoundingClientRect();
      const childCenter = rect.left + rect.width / 2;
      const distance = Math.abs(childCenter - containerCenter);
      if (distance < minDistance) {
        minDistance = distance;
        closestIdx = idx;
      }
    });
    setActiveIndex(closestIdx);
  };

  return (
    <section className="max-w-md mx-auto pt-1 pb-3" aria-label="مختارات Le 14">
      <div className="px-4 mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <SparkleIcon className="w-3.5 h-3.5 text-gold" />
          <h2 className="text-ivory text-sm font-semibold tracking-wide">مختارات Le 14</h2>
        </div>
        <span className="font-serif uppercase tracking-[0.22em] text-[10px] text-gold/80">
          Signature
        </span>
      </div>

      <div
        ref={scrollRef}
        onScroll={handleScroll}
        className="flex gap-4 overflow-x-auto no-scrollbar px-4 pt-1 pb-3 snap-x snap-mandatory"
      >
        {signatureItems.map((item, idx) => {
          const isActive = idx === activeIndex;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setActiveIndex(idx);
                onSelectItem(item);
              }}
              className="group relative w-[126px] shrink-0 snap-center flex flex-col items-center text-center focus:outline-none"
            >
              <div className="w-28 h-28 flex items-center justify-center">
                <ProductArtwork
                  itemId={item.id}
                  imageUrl={item.imageUrl}
                  name={item.name}
                  category={item.category}
                />
              </div>

              <h3 className="mt-2 text-ivory text-[13px] font-bold leading-snug truncate w-full">
                {item.name}
              </h3>

              <span className="mt-0.5 text-gold text-[11px] font-semibold">
                {formatCardPrice(item)}
              </span>

              {/* Thin gold active indicator line underneath */}
              <span
                className={`mt-2 h-[1.5px] rounded-full transition-all duration-300 ${
                  isActive ? 'w-10 bg-gold opacity-100' : 'w-4 bg-gold/25 opacity-60'
                }`}
              />
            </button>
          );
        })}
      </div>

      {/* Subtle carousel progress indicator track */}
      <div className="px-4 mt-0.5 flex items-center justify-center gap-1.5" aria-hidden="true">
        {signatureItems.map((item, idx) => (
          <span
            key={item.id}
            className={`h-[1.5px] rounded-full transition-all duration-300 ${
              idx === activeIndex ? 'w-6 bg-gold' : 'w-2 bg-white/15'
            }`}
          />
        ))}
      </div>
    </section>
  );
}
