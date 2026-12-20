import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { CARD_HEIGHT, CARD_WIDTH, type CardData } from '../utils/cardMath';
import { drawCardToCanvas, ensureCardFonts, loadTemplateImage } from '../utils/renderCard';

interface CardCanvasProps {
  data: CardData;
  onReadyChange?: (ready: boolean) => void;
}

export const CardCanvas = forwardRef<HTMLCanvasElement | null, CardCanvasProps>(
  function CardCanvas({ data, onReadyChange }, ref) {
    const internalRef = useRef<HTMLCanvasElement | null>(null);
    const templateRef = useRef<HTMLImageElement | null>(null);
    const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
    const [errorMessage, setErrorMessage] = useState<string>('');
    const [retryTick, setRetryTick] = useState(0);

    useImperativeHandle<HTMLCanvasElement | null, HTMLCanvasElement | null>(
      ref,
      () => internalRef.current,
      []
    );

    useEffect(() => {
      let active = true;
      setStatus('loading');
      setErrorMessage('');

      Promise.all([loadTemplateImage(), ensureCardFonts()])
        .then(([img]) => {
          if (!active) return;
          templateRef.current = img;
          if (internalRef.current) {
            drawCardToCanvas(internalRef.current, img, data);
          }
          setStatus('ready');
          onReadyChange?.(true);
        })
        .catch((err: unknown) => {
          if (!active) return;
          setStatus('error');
          setErrorMessage(
            err instanceof Error ? err.message : 'امکان بارگذاری قالب کارت وجود ندارد.'
          );
          onReadyChange?.(false);
        });

      return () => {
        active = false;
      };
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [retryTick]);

    useEffect(() => {
      if (status !== 'ready' || !templateRef.current || !internalRef.current) return;
      drawCardToCanvas(internalRef.current, templateRef.current, data);
    }, [data, status]);

    return (
      <div className="relative w-full aspect-[1080/1095] overflow-hidden rounded-2xl bg-[#0b0c0e] ring-1 ring-white/[0.08]">
        <canvas
          ref={internalRef}
          width={CARD_WIDTH}
          height={CARD_HEIGHT}
          data-testid="pnl-card-canvas"
          aria-label={`پیش‌نمایش کارت سود ${data.symbol} با سود ${data.profit}`}
          className={`block h-full w-full transition-opacity duration-200 ${
            status === 'ready' ? 'opacity-100' : 'opacity-0'
          }`}
        />

        {status === 'loading' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-[#0e1014] text-[#9d9da2]">
            <div className="h-7 w-7 animate-spin rounded-full border-2 border-white/15 border-t-[#2fe090]" />
            <span className="text-sm font-medium">در حال آماده‌سازی قالب کارت...</span>
          </div>
        )}

        {status === 'error' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-[#0e1014] px-6 text-center">
            <p className="text-sm text-[#f4f4f3]">{errorMessage}</p>
            <button
              type="button"
              onClick={() => setRetryTick((prev) => prev + 1)}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-white/10 px-4 py-2 text-sm font-medium text-[#f4f4f3] transition-colors hover:bg-white/15"
            >
              <RefreshCw className="h-4 w-4" />
              <span>تلاش مجدد</span>
            </button>
          </div>
        )}
      </div>
    );
  }
);
