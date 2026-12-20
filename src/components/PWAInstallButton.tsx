import { useState } from 'react';
import { Download } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export function PWAInstallButton() {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#2fe090]/12 px-3 text-xs font-semibold text-[#2fe090] transition-colors hover:bg-[#2fe090]/20 whitespace-nowrap shrink-0"
      >
        <Download className="h-3.5 w-3.5" />
        <span>نصب اپ</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-white/[0.06] px-3 text-xs font-medium text-[#d4d4d8] transition-colors hover:bg-white/[0.1] whitespace-nowrap shrink-0"
        >
          <Download className="h-3.5 w-3.5" />
          <span>نصب اپ</span>
        </button>

        {showIOSGuide && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="راهنمای نصب روی گوشی"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
            onClick={() => setShowIOSGuide(false)}
          >
            <div
              className="w-full max-w-sm rounded-2xl border border-white/10 bg-[#121419] p-6 text-right"
              onClick={(e) => e.stopPropagation()}
            >
              <h2 className="text-base font-bold text-[#f4f4f3]">افزودن به صفحه اصلی</h2>
              <p className="mt-3 text-sm leading-7 text-[#b4b7be]">
                ۱. روی دکمه اشتراک‌گذاری (Share) در نوار پایین مرورگر بزنید.
                <br />
                ۲. گزینه <strong className="text-[#f4f4f3]">Add to Home Screen</strong> را انتخاب
                کنید.
              </p>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 min-h-[44px] w-full rounded-xl bg-white/10 text-sm font-semibold text-[#f4f4f3] transition-colors hover:bg-white/15"
              >
                بستن
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}
