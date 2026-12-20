import { useEffect, useRef, useState } from 'react';
import { Bookmark, Check, Download, RotateCcw, Share2 } from 'lucide-react';
import { CardCanvas } from './components/CardCanvas';
import { CardEditorForm } from './components/CardEditorForm';
import { PWAInstallButton } from './components/PWAInstallButton';
import { RecentCardsStrip } from './components/RecentCardsStrip';
import {
  type CardData,
  DEFAULT_CARD_DATA,
  type SavedCard,
  buildExportFileName,
  sanitizeCardDataForRender,
} from './utils/cardMath';
import { canvasToPngBlob } from './utils/renderCard';

const STORAGE_KEY_CURRENT = 'ourbit_card_draft_v1';
const STORAGE_KEY_SAVED = 'ourbit_card_saved_v1';

function loadInitialDraft(): CardData {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY_CURRENT);
    if (!raw) return DEFAULT_CARD_DATA;
    const parsed = JSON.parse(raw) as Partial<CardData>;
    return {
      symbol: typeof parsed.symbol === 'string' ? parsed.symbol : DEFAULT_CARD_DATA.symbol,
      profit: typeof parsed.profit === 'string' ? parsed.profit : DEFAULT_CARD_DATA.profit,
      leverage: typeof parsed.leverage === 'string' ? parsed.leverage : DEFAULT_CARD_DATA.leverage,
      side: parsed.side === 'short' ? 'short' : 'long',
      entryPrice:
        typeof parsed.entryPrice === 'string' ? parsed.entryPrice : DEFAULT_CARD_DATA.entryPrice,
      fairPrice:
        typeof parsed.fairPrice === 'string' ? parsed.fairPrice : DEFAULT_CARD_DATA.fairPrice,
      duration: typeof parsed.duration === 'string' ? parsed.duration : DEFAULT_CARD_DATA.duration,
    };
  } catch {
    return DEFAULT_CARD_DATA;
  }
}

function loadSavedCards(): SavedCard[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY_SAVED);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, 6) : [];
  } catch {
    return [];
  }
}

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [cardData, setCardData] = useState<CardData>(() => loadInitialDraft());
  const [savedCards, setSavedCards] = useState<SavedCard[]>(() => loadSavedCards());
  const [canvasReady, setCanvasReady] = useState(false);
  const [feedback, setFeedback] = useState<string>('');
  const [exporting, setExporting] = useState(false);
  const feedbackTimerRef = useRef<number | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY_CURRENT, JSON.stringify(cardData));
    } catch {
      // Ignore storage quota errors
    }
  }, [cardData]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY_SAVED, JSON.stringify(savedCards));
    } catch {
      // Ignore storage quota errors
    }
  }, [savedCards]);

  useEffect(() => {
    return () => {
      if (feedbackTimerRef.current !== null) {
        window.clearTimeout(feedbackTimerRef.current);
      }
    };
  }, []);

  const showFeedback = (message: string) => {
    setFeedback(message);
    if (feedbackTimerRef.current !== null) {
      window.clearTimeout(feedbackTimerRef.current);
    }
    feedbackTimerRef.current = window.setTimeout(() => setFeedback(''), 2400);
  };

  const handleDownload = async () => {
    const canvas = canvasRef.current;
    if (!canvas || !canvasReady || exporting) return;
    setExporting(true);
    try {
      const blob = await canvasToPngBlob(canvas);
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = buildExportFileName(cardData.symbol);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1500);
      showFeedback('تصویر با کیفیت اصلی ذخیره شد');
    } catch {
      showFeedback('ذخیره تصویر ناموفق بود');
    } finally {
      setExporting(false);
    }
  };

  const handleShare = async () => {
    const canvas = canvasRef.current;
    if (!canvas || !canvasReady || exporting) return;
    setExporting(true);
    try {
      const blob = await canvasToPngBlob(canvas);
      const fileName = buildExportFileName(cardData.symbol);
      const file = new File([blob], fileName, { type: 'image/png' });

      if (typeof navigator.share === 'function' && navigator.canShare?.({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: `${cardData.symbol} ${cardData.profit}`,
        });
        showFeedback('کارت آماده اشتراک‌گذاری شد');
      } else {
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = fileName;
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.setTimeout(() => URL.revokeObjectURL(url), 1500);
        showFeedback('تصویر ذخیره شد (اشتراک‌گذاری مستقیم در این مرورگر فعال نیست)');
      }
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        return;
      }
      showFeedback('خطا در اشتراک‌گذاری تصویر');
    } finally {
      setExporting(false);
    }
  };

  const handleSaveSnapshot = () => {
    const normalized = sanitizeCardDataForRender(cardData);
    const entry: SavedCard = {
      ...normalized,
      id: `${Date.now()}`,
      savedAt: Date.now(),
    };
    setSavedCards((prev) => [entry, ...prev].slice(0, 6));
    showFeedback('در لیست ذخیره‌شده‌ها ثبت شد');
  };

  const handleDeleteSnapshot = (id: string) => {
    setSavedCards((prev) => prev.filter((item) => item.id !== id));
  };

  const handleReset = () => {
    setCardData(DEFAULT_CARD_DATA);
    showFeedback('مقادیر پیش‌فرض بازگردانی شد');
  };

  return (
    <div className="min-h-screen bg-[#090a0c] text-[#f4f4f3]">
      {/* Compact Sticky Header */}
      <header className="pt-safe sticky top-0 z-30 border-b border-white/[0.07] bg-[#090a0c]/90 backdrop-blur-md">
        <div className="mx-auto flex h-[54px] max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-2.5 min-w-0">
            <img
              src="/icon.svg"
              alt=""
              width={26}
              height={26}
              className="h-[26px] w-[26px] shrink-0 rounded-md"
            />
            <h1 className="truncate text-[15px] font-bold tracking-tight text-[#f4f4f3] whitespace-nowrap">
              کارت ساز سود
            </h1>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <PWAInstallButton />
            <button
              type="button"
              onClick={handleReset}
              aria-label="بازنشانی به مقادیر اصلی"
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-white/[0.05] px-3 text-xs font-medium text-[#b4b7be] transition-colors hover:bg-white/[0.1] hover:text-[#f4f4f3] whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>بازنشانی</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-6xl px-4 pb-28 pt-5 sm:px-6 lg:pb-12 lg:pt-8">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start lg:gap-10">
          {/* Live Card Preview */}
          <section
            aria-label="پیش‌نمایش زنده کارت"
            className="lg:col-span-6 lg:sticky lg:top-[84px]"
          >
            <div className="mx-auto max-w-[460px] lg:max-w-[540px]">
              <CardCanvas
                ref={canvasRef}
                data={cardData}
                onReadyChange={setCanvasReady}
              />
              <div className="mt-2.5 flex items-center justify-between text-xs text-[#7b7f87]">
                <span>خروجی PNG با ابعاد اصلی</span>
                <span className="tabular-nums" dir="ltr">
                  1080 × 1095
                </span>
              </div>
            </div>
          </section>

          {/* Controls Panel */}
          <section
            aria-label="تنظیمات کارت"
            className="space-y-6 lg:col-span-6"
          >
            <div className="space-y-1">
              <h2 className="text-lg font-bold text-[#f4f4f3]">اطلاعات کارت</h2>
              <p className="text-sm text-[#8e9299]">
                اعداد و نام ارز را وارد کنید تا مستقیم روی کارت با همان فونت و چیدمان بنشیند.
              </p>
            </div>

            <CardEditorForm data={cardData} onChange={setCardData} />

            {/* Desktop Primary Actions */}
            <div className="hidden gap-3 border-t border-white/[0.07] pt-5 lg:flex">
              <button
                type="button"
                onClick={handleDownload}
                disabled={!canvasReady || exporting}
                className="inline-flex min-h-[50px] flex-1 items-center justify-center gap-2 rounded-xl bg-[#2fe090] px-5 text-sm font-bold text-[#07150e] transition-transform active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Download className="h-4 w-4" />
                <span>{exporting ? 'در حال آماده‌سازی...' : 'ذخیره تصویر PNG'}</span>
              </button>

              <button
                type="button"
                onClick={handleShare}
                disabled={!canvasReady || exporting}
                aria-label="اشتراک‌گذاری تصویر"
                className="inline-flex min-h-[50px] items-center justify-center gap-2 rounded-xl bg-white/[0.07] px-4 text-sm font-semibold text-[#f4f4f3] transition-colors hover:bg-white/[0.12] disabled:opacity-50"
              >
                <Share2 className="h-4 w-4" />
                <span>اشتراک</span>
              </button>

              <button
                type="button"
                onClick={handleSaveSnapshot}
                aria-label="ذخیره در لیست"
                className="inline-flex min-h-[50px] min-w-[50px] items-center justify-center rounded-xl bg-white/[0.07] text-[#f4f4f3] transition-colors hover:bg-white/[0.12]"
              >
                <Bookmark className="h-4 w-4" />
              </button>
            </div>

            {/* Mobile inline save button */}
            <div className="flex lg:hidden">
              <button
                type="button"
                onClick={handleSaveSnapshot}
                className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-white/10 bg-[#121419] px-4 text-sm font-medium text-[#d4d4d8] transition-colors hover:bg-[#171a21]"
              >
                <Bookmark className="h-4 w-4" />
                <span>ذخیره در کارت‌های من</span>
              </button>
            </div>

            {feedback && (
              <div
                role="status"
                aria-live="polite"
                className="flex items-center gap-2 text-sm font-medium text-[#2fe090]"
              >
                <Check className="h-4 w-4 shrink-0" />
                <span>{feedback}</span>
              </div>
            )}

            <RecentCardsStrip
              items={savedCards}
              onSelect={(item) => {
                setCardData({
                  symbol: item.symbol,
                  profit: item.profit,
                  leverage: item.leverage,
                  side: item.side,
                  entryPrice: item.entryPrice,
                  fairPrice: item.fairPrice,
                  duration: item.duration,
                });
                showFeedback(`کارت ${item.symbol} بارگذاری شد`);
              }}
              onDelete={handleDeleteSnapshot}
            />
          </section>
        </div>
      </main>

      {/* Mobile Sticky Bottom Action Bar (<=15% combined sticky height with 54px header) */}
      <div className="pb-safe fixed bottom-0 left-0 right-0 z-30 border-t border-white/[0.08] bg-[#090a0c]/95 px-4 pt-2.5 backdrop-blur-md lg:hidden">
        <div className="mx-auto flex max-w-md items-center gap-2.5">
          <button
            type="button"
            onClick={handleDownload}
            disabled={!canvasReady || exporting}
            className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl bg-[#2fe090] px-4 text-sm font-bold text-[#07150e] transition-transform active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Download className="h-4 w-4" />
            <span>{exporting ? 'در حال آماده‌سازی...' : 'دانلود تصویر PNG'}</span>
          </button>

          <button
            type="button"
            onClick={handleShare}
            disabled={!canvasReady || exporting}
            aria-label="اشتراک‌گذاری تصویر"
            className="inline-flex min-h-[48px] min-w-[48px] items-center justify-center rounded-xl bg-white/[0.08] text-[#f4f4f3] transition-colors hover:bg-white/[0.14] disabled:opacity-50"
          >
            <Share2 className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
