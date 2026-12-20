import { Trash2 } from 'lucide-react';
import { type SavedCard, isNegativeProfit } from '../utils/cardMath';

interface RecentCardsStripProps {
  items: SavedCard[];
  onSelect: (card: SavedCard) => void;
  onDelete: (id: string) => void;
}

export function RecentCardsStrip({ items, onSelect, onDelete }: RecentCardsStripProps) {
  if (items.length === 0) {
    return null;
  }

  return (
    <section className="space-y-2.5 border-t border-white/[0.07] pt-5" aria-label="کارت‌های ذخیره‌شده">
      <h2 className="text-xs font-medium text-[#8e9299]">کارت‌های ذخیره‌شده</h2>
      <div className="space-y-1.5">
        {items.map((item) => {
          const negative = isNegativeProfit(item.profit);
          return (
            <div
              key={item.id}
              className="flex min-h-[48px] items-center justify-between gap-2 rounded-xl bg-[#121419] px-3 py-2 transition-colors hover:bg-[#171a21]"
            >
              <button
                type="button"
                onClick={() => onSelect(item)}
                className="flex min-w-0 flex-1 items-center justify-between gap-3 text-right"
              >
                <div className="min-w-0 truncate">
                  <span className="text-sm font-semibold text-[#f4f4f3]" dir="ltr">
                    {item.symbol}
                  </span>
                  <span className="mx-2 text-xs text-[#4b4f58]" aria-hidden="true">
                    ·
                  </span>
                  <span className="text-xs text-[#8e9299]">
                    {item.side === 'long' ? 'لانگ' : 'شورت'} {item.leverage}X
                  </span>
                </div>
                <span
                  dir="ltr"
                  className={`tabular-nums shrink-0 text-sm font-bold ${
                    negative ? 'text-[#f4525a]' : 'text-[#2fe090]'
                  }`}
                >
                  {item.profit}
                </span>
              </button>

              <button
                type="button"
                onClick={() => onDelete(item.id)}
                aria-label={`حذف کارت ${item.symbol}`}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-[#7b7f87] transition-colors hover:bg-white/10 hover:text-[#f4525a]"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
}
