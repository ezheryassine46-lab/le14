import { useEffect, useRef, useState } from 'react';
import { CloseIcon, SearchIcon } from './Icons.jsx';

export const ALL_CATEGORY = 'الكل';

export default function CategoryBar({ categories, active, onSelect, search, onSearch }) {
  const [searchOpen, setSearchOpen] = useState(false);
  const inputRef = useRef(null);

  const tabs = [ALL_CATEGORY, ...categories];

  useEffect(() => {
    if (searchOpen && inputRef.current) {
      inputRef.current.focus();
    }
  }, [searchOpen]);

  const handleToggleSearch = () => {
    if (searchOpen) {
      onSearch('');
      setSearchOpen(false);
    } else {
      setSearchOpen(true);
    }
  };

  return (
    <div className="sticky top-2 z-30 max-w-md mx-auto px-4 my-4">
      <div className="backdrop-blur-xl bg-[#161514]/70 border border-white/10 border-t-[#C8A252]/30 rounded-2xl px-2.5 py-2 shadow-[0_14px_34px_rgba(0,0,0,0.65)]">
        <div className="flex items-center gap-2">
          <div className="flex-1 flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
            {tabs.map((cat) => {
              const isActive = active === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => onSelect(cat)}
                  className={`whitespace-nowrap text-xs font-medium px-3.5 py-1.5 rounded-full transition-all ${
                    isActive
                      ? 'bg-gold/20 text-ivory border border-gold/55 shadow-[0_0_14px_rgba(200,162,82,0.18)]'
                      : 'text-taupe hover:text-ivory/90 border border-transparent'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={handleToggleSearch}
            aria-label={searchOpen ? 'إغلاق البحث' : 'بحث في القائمة'}
            className={`w-8 h-8 rounded-full shrink-0 flex items-center justify-center border transition-colors ${
              searchOpen || search
                ? 'border-gold/60 bg-gold/15 text-gold'
                : 'border-white/10 bg-white/[0.04] text-taupe hover:text-ivory'
            }`}
          >
            {searchOpen ? (
              <CloseIcon className="w-3.5 h-3.5" />
            ) : (
              <SearchIcon className="w-4 h-4" />
            )}
          </button>
        </div>

        {(searchOpen || search.length > 0) && (
          <div className="mt-2 pt-2 border-t border-white/10 flex items-center gap-2 px-1">
            <SearchIcon className="w-3.5 h-3.5 text-gold/80 shrink-0" />
            <input
              ref={inputRef}
              type="text"
              value={search}
              onChange={(e) => onSearch(e.target.value)}
              placeholder="ابحث عن مشروب أو طبق..."
              className="bg-transparent text-ivory text-xs placeholder:text-taupe/70 outline-none w-full py-1"
            />
            {search && (
              <button
                type="button"
                onClick={() => onSearch('')}
                aria-label="مسح البحث"
                className="text-taupe hover:text-ivory p-1"
              >
                <CloseIcon className="w-3 h-3" />
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
