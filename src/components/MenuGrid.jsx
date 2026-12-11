import ProductArtwork from './ProductArtwork.jsx';

export function formatCardPrice(item) {
  if (item.priceType === 'variable' || item.price == null) {
    return 'حسب الاختيار';
  }
  if (item.priceType === 'options' || (item.options && item.options.length > 0)) {
    return `ابتداءً من ${item.price} د.م.`;
  }
  return `${item.price} د.م.`;
}

export default function MenuGrid({ items, onSelectItem }) {
  const availableItems = items.filter((item) => item.available !== false);

  if (availableItems.length === 0) {
    return (
      <div className="py-14 text-center">
        <p className="text-taupe text-sm">لا توجد أصناف مطابقة لبحثك حالياً</p>
      </div>
    );
  }

  const sections = [];
  const sectionMap = new Map();

  for (const item of availableItems) {
    const cat = item.category || 'أخرى';
    if (!sectionMap.has(cat)) {
      const group = { category: cat, items: [] };
      sectionMap.set(cat, group);
      sections.push(group);
    }
    sectionMap.get(cat).items.push(item);
  }

  return (
    <div className="flex flex-col gap-10">
      {sections.map((section) => (
        <section key={section.category} aria-label={section.category}>
          <div className="flex items-center gap-3 mb-5 px-0.5">
            <h2 className="text-ivory text-[15px] font-semibold tracking-wide shrink-0">
              {section.category}
            </h2>
            <span className="h-px flex-1 bg-gradient-to-l from-gold/45 via-gold/15 to-transparent" />
            <span className="text-[11px] text-taupe/75 font-medium tabular-nums">
              {section.items.length}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-x-4 gap-y-8">
            {section.items.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectItem(item)}
                className="group flex flex-col items-center text-center focus:outline-none"
              >
                <div className="w-full h-36 flex items-center justify-center">
                  <ProductArtwork
                    itemId={item.id}
                    imageUrl={item.imageUrl}
                    name={item.name}
                    category={item.category}
                  />
                </div>

                <h3 className="mt-2.5 text-ivory text-[15px] font-bold leading-snug line-clamp-2">
                  {item.name}
                </h3>

                <div className="mt-1 flex items-center justify-center gap-1.5 flex-wrap">
                  <span className="text-[11px] text-taupe/80">{item.category}</span>
                  <span className="text-gold/50 text-[10px]">•</span>
                  <span className="text-gold text-xs font-semibold">
                    {formatCardPrice(item)}
                  </span>
                </div>
              </button>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
