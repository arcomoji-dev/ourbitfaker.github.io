import { useState } from 'react';
import { Calculator } from 'lucide-react';
import {
  type CardData,
  type PositionSide,
  calculateRoiPercent,
  formatDuration,
  isNegativeProfit,
  parseDurationParts,
} from '../utils/cardMath';

interface CardEditorFormProps {
  data: CardData;
  onChange: (next: CardData) => void;
}

const LEVERAGE_PRESETS = ['10', '25', '50', '100', '150'];

export function CardEditorForm({ data, onChange }: CardEditorFormProps) {
  const [calcError, setCalcError] = useState<string>('');
  const durationParts = parseDurationParts(data.duration);

  const updateField = <K extends keyof CardData>(field: K, value: CardData[K]) => {
    setCalcError('');
    onChange({ ...data, [field]: value });
  };

  const handleSideChange = (side: PositionSide) => {
    setCalcError('');
    onChange({ ...data, side });
  };

  const handleHoursChange = (hours: string) => {
    setCalcError('');
    const digits = hours.replace(/[^\d۰-۹٠-٩]/g, '').slice(0, 3);
    updateField('duration', formatDuration(digits || '0', durationParts.minutes));
  };

  const handleMinutesChange = (minutes: string) => {
    setCalcError('');
    const digits = minutes.replace(/[^\d۰-۹٠-٩]/g, '').slice(0, 2);
    updateField('duration', formatDuration(durationParts.hours, digits || '0'));
  };

  const handleAutoCalculate = () => {
    const result = calculateRoiPercent(data.entryPrice, data.fairPrice, data.leverage, data.side);
    if (!result.ok) {
      setCalcError(result.error);
      return;
    }
    setCalcError('');
    onChange({ ...data, profit: result.formatted });
  };

  return (
    <div className="space-y-5">
      {/* Symbol & Profit */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <div className="flex min-h-[28px] items-center">
            <label
              htmlFor="field-symbol"
              className="block text-sm font-medium text-[#d4d4d8]"
            >
              نام ارز
            </label>
          </div>
          <input
            id="field-symbol"
            type="text"
            dir="ltr"
            value={data.symbol}
            onChange={(e) => updateField('symbol', e.target.value.toUpperCase())}
            placeholder="JELLYJELLYUSDT"
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            className="min-h-[48px] w-full rounded-xl border border-white/10 bg-[#121419] px-4 text-left text-[15px] font-semibold tracking-wide text-[#f4f4f3] placeholder:text-[#5c5f66] focus:border-[#2fe090] focus:outline-none focus:ring-2 focus:ring-[#2fe090]/20"
          />
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="field-profit"
              className="text-sm font-medium text-[#d4d4d8]"
            >
              عدد سود / زیان
            </label>
            <button
              type="button"
              onClick={handleAutoCalculate}
              className="inline-flex min-h-[28px] items-center gap-1.5 text-xs font-medium text-[#2fe090] transition-opacity hover:opacity-80 whitespace-nowrap shrink-0"
            >
              <Calculator className="h-3.5 w-3.5" />
              <span>محاسبه از قیمت‌ها</span>
            </button>
          </div>
          <input
            id="field-profit"
            type="text"
            dir="ltr"
            inputMode="decimal"
            value={data.profit}
            onChange={(e) => updateField('profit', e.target.value)}
            placeholder="+86.04%"
            autoComplete="off"
            className={`tabular-nums min-h-[48px] w-full rounded-xl border border-white/10 bg-[#121419] px-4 text-left text-[15px] font-bold placeholder:text-[#5c5f66] focus:border-[#2fe090] focus:outline-none focus:ring-2 focus:ring-[#2fe090]/20 ${
              isNegativeProfit(data.profit) ? 'text-[#f4525a]' : 'text-[#2fe090]'
            }`}
          />
        </div>
      </div>

      {calcError && (
        <p role="alert" className="text-xs font-medium text-[#f4525a]">
          {calcError}
        </p>
      )}

      {/* Side Toggle & Leverage */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <span className="block text-sm font-medium text-[#d4d4d8]">جهت معامله</span>
          <div
            role="group"
            aria-label="جهت معامله"
            className="grid min-h-[48px] grid-cols-2 gap-1 rounded-xl border border-white/10 bg-[#121419] p-1"
          >
            <button
              type="button"
              onClick={() => handleSideChange('long')}
              aria-pressed={data.side === 'long'}
              className={`min-h-[40px] rounded-lg text-sm font-semibold transition-colors whitespace-nowrap ${
                data.side === 'long'
                  ? 'bg-[#2fe090]/15 text-[#2fe090] ring-1 ring-[#2fe090]/40'
                  : 'text-[#8e9299] hover:text-[#f4f4f3]'
              }`}
            >
              لانگ
            </button>
            <button
              type="button"
              onClick={() => handleSideChange('short')}
              aria-pressed={data.side === 'short'}
              className={`min-h-[40px] rounded-lg text-sm font-semibold transition-colors whitespace-nowrap ${
                data.side === 'short'
                  ? 'bg-[#f4525a]/15 text-[#f4525a] ring-1 ring-[#f4525a]/40'
                  : 'text-[#8e9299] hover:text-[#f4f4f3]'
              }`}
            >
              شورت
            </button>
          </div>
        </div>

        <div className="space-y-2">
          <label
            htmlFor="field-leverage"
            className="block text-sm font-medium text-[#d4d4d8]"
          >
            اهرم (X)
          </label>
          <div className="relative">
            <input
              id="field-leverage"
              type="text"
              dir="ltr"
              inputMode="numeric"
              value={data.leverage}
              onChange={(e) => updateField('leverage', e.target.value)}
              placeholder="150"
              autoComplete="off"
              className="tabular-nums min-h-[48px] w-full rounded-xl border border-white/10 bg-[#121419] px-4 pl-10 text-left text-[15px] font-semibold text-[#f4f4f3] placeholder:text-[#5c5f66] focus:border-[#2fe090] focus:outline-none focus:ring-2 focus:ring-[#2fe090]/20"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-sm font-semibold text-[#7b7f87]"
            >
              X
            </span>
          </div>
          <div className="flex flex-wrap gap-1.5 pt-0.5">
            {LEVERAGE_PRESETS.map((preset) => {
              const active = data.leverage === preset;
              return (
                <button
                  key={preset}
                  type="button"
                  onClick={() => updateField('leverage', preset)}
                  className={`tabular-nums min-h-[34px] rounded-lg px-2.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-white/15 text-[#f4f4f3]'
                      : 'bg-white/[0.04] text-[#8e9299] hover:bg-white/[0.08] hover:text-[#f4f4f3]'
                  }`}
                >
                  {preset}X
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Prices */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <label
            htmlFor="field-entry"
            className="block text-sm font-medium text-[#d4d4d8]"
          >
            قیمت ورودی ($)
          </label>
          <div className="relative">
            <input
              id="field-entry"
              type="text"
              dir="ltr"
              inputMode="decimal"
              value={data.entryPrice}
              onChange={(e) => updateField('entryPrice', e.target.value)}
              placeholder="0.07503"
              autoComplete="off"
              className="tabular-nums min-h-[48px] w-full rounded-xl border border-white/10 bg-[#121419] px-4 pl-9 text-left text-[15px] font-semibold text-[#f4f4f3] placeholder:text-[#5c5f66] focus:border-[#2fe090] focus:outline-none focus:ring-2 focus:ring-[#2fe090]/20"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-sm font-semibold text-[#7b7f87]"
            >
              $
            </span>
          </div>
        </div>

        <div className="space-y-2">
          <label
            htmlFor="field-fair"
            className="block text-sm font-medium text-[#d4d4d8]"
          >
            قیمت منصفانه ($)
          </label>
          <div className="relative">
            <input
              id="field-fair"
              type="text"
              dir="ltr"
              inputMode="decimal"
              value={data.fairPrice}
              onChange={(e) => updateField('fairPrice', e.target.value)}
              placeholder="0.07640"
              autoComplete="off"
              className="tabular-nums min-h-[48px] w-full rounded-xl border border-white/10 bg-[#121419] px-4 pl-9 text-left text-[15px] font-semibold text-[#f4f4f3] placeholder:text-[#5c5f66] focus:border-[#2fe090] focus:outline-none focus:ring-2 focus:ring-[#2fe090]/20"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-sm font-semibold text-[#7b7f87]"
            >
              $
            </span>
          </div>
        </div>
      </div>

      {/* Duration */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <label
            htmlFor="field-duration"
            className="text-sm font-medium text-[#d4d4d8]"
          >
            زمان
          </label>
          <span className="tabular-nums text-xs text-[#7b7f87]" dir="ltr">
            {data.duration}
          </span>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <div className="relative">
            <input
              id="field-hours"
              type="text"
              dir="ltr"
              inputMode="numeric"
              aria-label="ساعت"
              value={durationParts.hours}
              onChange={(e) => handleHoursChange(e.target.value)}
              placeholder="04"
              className="tabular-nums min-h-[48px] w-full rounded-xl border border-white/10 bg-[#121419] px-3.5 pl-3.5 pr-12 text-left text-[15px] font-semibold text-[#f4f4f3] placeholder:text-[#5c5f66] focus:border-[#2fe090] focus:outline-none focus:ring-2 focus:ring-[#2fe090]/20"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs font-medium text-[#7b7f87]"
            >
              ساعت
            </span>
          </div>

          <div className="relative">
            <input
              id="field-minutes"
              type="text"
              dir="ltr"
              inputMode="numeric"
              aria-label="دقیقه"
              value={durationParts.minutes}
              onChange={(e) => handleMinutesChange(e.target.value)}
              placeholder="33"
              className="tabular-nums min-h-[48px] w-full rounded-xl border border-white/10 bg-[#121419] px-3.5 pl-3.5 pr-12 text-left text-[15px] font-semibold text-[#f4f4f3] placeholder:text-[#5c5f66] focus:border-[#2fe090] focus:outline-none focus:ring-2 focus:ring-[#2fe090]/20"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs font-medium text-[#7b7f87]"
            >
              دقیقه
            </span>
          </div>

          <input
            id="field-duration"
            type="text"
            dir="ltr"
            value={data.duration}
            onChange={(e) => updateField('duration', e.target.value.toUpperCase())}
            placeholder="04H 33M"
            aria-label="متن مستقیم زمان"
            className="tabular-nums min-h-[48px] w-full rounded-xl border border-white/10 bg-[#121419] px-3 text-left text-[13px] font-medium text-[#b4b7be] placeholder:text-[#5c5f66] focus:border-[#2fe090] focus:outline-none focus:ring-2 focus:ring-[#2fe090]/20"
          />
        </div>
      </div>
    </div>
  );
}
