import logoImg from '../assets/logo.png';
import { ChevronDownIcon, TableIcon } from './Icons.jsx';

const TABLE_NUMBERS = Array.from({ length: 20 }, (_, i) => String(i + 1));

export default function Header({ tableNumber, onTableChange }) {
  return (
    <header className="relative pt-4 pb-5">
      <div className="max-w-md mx-auto px-4">
        {/* Top utility row: French luxury mark & frosted glass table selector pill */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex flex-col">
            <span className="font-serif uppercase tracking-[0.26em] text-[11px] text-gold/90 leading-none">
              Café Le 14
            </span>
            <span className="font-serif tracking-[0.14em] text-[10px] text-taupe/80 mt-1 uppercase">
              Salon de Thé • Lounge
            </span>
          </div>

          <label className="liquid-glass relative flex items-center gap-2 rounded-full px-3.5 py-1.5 cursor-pointer transition-colors hover:border-gold/40">
            <TableIcon className="w-3.5 h-3.5 text-gold shrink-0" />
            <select
              value={tableNumber}
              onChange={(e) => onTableChange(e.target.value)}
              aria-label="اختيار رقم الطاولة"
              className="appearance-none bg-transparent text-ivory text-xs font-medium pl-4 outline-none cursor-pointer"
            >
              {TABLE_NUMBERS.map((n) => (
                <option key={n} value={n} className="bg-charcoal text-ivory">
                  طاولة {n}
                </option>
              ))}
            </select>
            <ChevronDownIcon className="w-3 h-3 text-gold/80 pointer-events-none absolute left-3" />
          </label>
        </div>

        {/* Centered Luxury Crest Hero with warm amber backlight glow */}
        <div className="relative flex flex-col items-center text-center">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-6 w-56 h-56 rounded-full blur-3xl opacity-75"
            style={{
              background:
                'radial-gradient(circle, rgba(200, 162, 82, 0.34) 0%, rgba(190, 112, 34, 0.14) 45%, transparent 75%)',
            }}
          />

          <div className="liquid-glass-strong relative w-32 h-32 rounded-2xl p-3 flex items-center justify-center overflow-hidden">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-1.5 rounded-xl border border-gold/20"
            />
            <img
              src={logoImg}
              alt="شعار Café Le 14"
              className="w-full h-full object-contain mix-blend-lighten select-none"
            />
          </div>

          <div className="mt-4 flex items-center gap-3 w-full max-w-[260px]">
            <span className="h-px flex-1 bg-gradient-to-l from-gold/50 to-transparent" />
            <span className="w-1.5 h-1.5 rotate-45 border border-gold/70 bg-gold/20" />
            <span className="h-px flex-1 bg-gradient-to-r from-gold/50 to-transparent" />
          </div>

          <h1 className="mt-3 text-ivory/95 text-[15px] font-medium tracking-wide">
            أهلاً بكم في عالم القهوة الفاخرة
          </h1>
        </div>
      </div>
    </header>
  );
}
