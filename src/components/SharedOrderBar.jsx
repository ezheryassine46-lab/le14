import { useState } from 'react';
import { BagIcon, CheckIcon, CloseIcon, MinusIcon, PlusIcon } from './Icons.jsx';

export default function SharedOrderBar({
  items,
  tableNumber,
  onUpdateQty,
  onClear,
  onSubmitBundle,
}) {
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [confirmed, setConfirmed] = useState(null);

  const itemCount = items.reduce((sum, entry) => sum + entry.qty, 0);
  const total = items.reduce((sum, entry) => sum + (entry.unitPrice || 0) * entry.qty, 0);
  const hasVariable = items.some((entry) => entry.priceType === 'variable' || entry.unitPrice == null);

  if (itemCount === 0 && !open) return null;

  const handleSubmit = async () => {
    if (items.length === 0 || submitting) return;
    setSubmitting(true);
    setErrorMsg('');
    try {
      const result = await onSubmitBundle(items, total);
      setConfirmed(result);
      onClear();
    } catch (err) {
      console.error('Failed to submit shared order:', err);
      setErrorMsg('تعذر إرسال الطلب، يرجى المحاولة مرة أخرى');
    } finally {
      setSubmitting(false);
    }
  };

  const handleClose = () => {
    setOpen(false);
    setConfirmed(null);
    setErrorMsg('');
  };

  return (
    <>
      {itemCount > 0 && !open && (
        <div className="fixed bottom-4 left-0 right-0 z-40 px-4 pointer-events-none">
          <div className="max-w-md mx-auto relative pointer-events-auto">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -inset-x-4 -inset-y-2 rounded-3xl blur-xl opacity-70"
              style={{
                background:
                  'radial-gradient(ellipse at center, rgba(200, 162, 82, 0.28) 0%, rgba(180, 105, 30, 0.08) 60%, transparent 80%)',
              }}
            />

            <button
              type="button"
              onClick={() => setOpen(true)}
              className="liquid-glass-strong relative w-full rounded-2xl px-4 py-3 flex items-center justify-between transition-transform active:scale-[0.99]"
            >
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-full bg-gold/15 border border-gold/50 flex items-center justify-center text-gold">
                  <BagIcon className="w-4 h-4" />
                </div>
                <div className="text-start">
                  <span className="text-ivory text-xs font-semibold block">
                    طلب مشترك ({itemCount})
                  </span>
                  <span className="text-taupe text-[11px]">طاولة {tableNumber}</span>
                </div>
              </div>

              <div className="flex items-center gap-2.5">
                <span className="text-gold text-xs font-bold">
                  {total} د.م.{hasVariable ? ' +' : ''}
                </span>
                <span className="px-3.5 py-1.5 rounded-full bg-gold text-obsidian text-xs font-semibold">
                  إرسال للبار
                </span>
              </div>
            </button>
          </div>
        </div>
      )}

      {open && (
        <div className="fixed inset-0 z-50 flex flex-col justify-end">
          <div className="absolute inset-0 bg-black/75 backdrop-blur-sm" onClick={handleClose} />

          <div className="relative max-w-md w-full mx-auto backdrop-blur-2xl bg-[#171513]/85 border border-white/10 border-t-[#C8A252]/30 rounded-t-3xl px-4 pt-3 pb-6 max-h-[85vh] overflow-y-auto">
            <div className="w-10 h-1 rounded-full bg-white/20 mx-auto mb-3.5" />

            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-ivory text-base font-semibold">
                  الطلب المشترك — طاولة {tableNumber}
                </h2>
                <span className="font-serif uppercase tracking-[0.2em] text-[10px] text-gold/75">
                  Café Le 14 • Bar Service
                </span>
              </div>
              <button
                type="button"
                onClick={handleClose}
                aria-label="إغلاق"
                className="w-8 h-8 rounded-full border border-white/10 bg-white/5 flex items-center justify-center text-taupe hover:text-ivory"
              >
                <CloseIcon className="w-3.5 h-3.5" />
              </button>
            </div>

            {confirmed ? (
              <div className="flex flex-col items-center text-center gap-4 py-5">
                <div className="w-12 h-12 rounded-full bg-gold/15 border border-gold/60 flex items-center justify-center text-gold">
                  <CheckIcon className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-ivory text-lg font-semibold">تم إرسال طلبك للبار</h3>
                  <p className="text-taupe text-xs mt-1">طاولة {tableNumber}</p>
                </div>
                <span className="text-taupe text-[11px]">رقم الطلب: {confirmed.id}</span>
                <button
                  type="button"
                  onClick={handleClose}
                  className="w-full bg-gold text-obsidian text-sm font-semibold rounded-2xl py-3.5"
                >
                  العودة للقائمة
                </button>
              </div>
            ) : (
              <>
                <div className="flex flex-col gap-2.5 mb-4">
                  {items.map((line) => (
                    <div
                      key={line.key}
                      className="liquid-glass flex items-center justify-between gap-3 rounded-2xl px-3.5 py-3"
                    >
                      <div className="flex flex-col min-w-0">
                        <span className="text-ivory text-sm font-medium truncate">
                          {line.name}
                          {line.optionLabel ? ` — ${line.optionLabel}` : ''}
                        </span>
                        {(line.prepNotes?.length > 0 || line.note) && (
                          <span className="text-gold/80 text-[11px] mt-0.5 truncate">
                            {[...(line.prepNotes || []), line.note].filter(Boolean).join(' • ')}
                          </span>
                        )}
                        <span className="text-taupe text-xs mt-0.5">
                          {line.unitPrice != null ? `${line.unitPrice} د.م.` : 'حسب الاختيار'}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5 h-8 rounded-full border border-gold/50 bg-[#1B1815]/90 px-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => onUpdateQty(line.key, line.qty - 1)}
                          aria-label={`إنقاص ${line.name}`}
                          className="w-6 h-6 rounded-full flex items-center justify-center text-gold hover:bg-white/10"
                        >
                          <MinusIcon className="w-3 h-3" />
                        </button>
                        <span className="text-ivory text-xs font-semibold min-w-[16px] text-center">
                          {line.qty}
                        </span>
                        <button
                          type="button"
                          onClick={() => onUpdateQty(line.key, line.qty + 1)}
                          aria-label={`زيادة ${line.name}`}
                          className="w-6 h-6 rounded-full flex items-center justify-center text-gold hover:bg-gold/20"
                        >
                          <PlusIcon className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                {errorMsg && (
                  <p className="text-xs text-amber-300 text-center mb-3">{errorMsg}</p>
                )}

                <button
                  type="button"
                  onClick={handleSubmit}
                  disabled={items.length === 0 || submitting}
                  className="w-full bg-gold text-obsidian text-sm font-bold rounded-2xl py-3.5 disabled:opacity-45"
                >
                  {submitting
                    ? 'جاري الإرسال للبار...'
                    : `إرسال الطلب للبار • ${total} د.م.${hasVariable ? ' +' : ''}`}
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}
