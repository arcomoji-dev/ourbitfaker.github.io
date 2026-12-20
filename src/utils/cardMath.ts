export type PositionSide = 'long' | 'short';

export interface CardData {
  symbol: string;
  profit: string;
  leverage: string;
  side: PositionSide;
  entryPrice: string;
  fairPrice: string;
  duration: string;
}

export interface SavedCard extends CardData {
  id: string;
  savedAt: number;
}

export const CARD_WIDTH = 1080;
export const CARD_HEIGHT = 1095;

export const DEFAULT_CARD_DATA: CardData = {
  symbol: 'JELLYJELLYUSDT',
  profit: '+86.04%',
  leverage: '150',
  side: 'long',
  entryPrice: '0.07503',
  fairPrice: '0.07640',
  duration: '04H 33M',
};

const PERSIAN_DIGITS = '۰۱۲۳۴۵۶۷۸۹';
const ARABIC_DIGITS = '٠١٢٣٤٥٦٧٨٩';

export function toEnglishDigits(input: string): string {
  let result = '';
  for (const ch of input) {
    const pIdx = PERSIAN_DIGITS.indexOf(ch);
    if (pIdx !== -1) {
      result += String(pIdx);
      continue;
    }
    const aIdx = ARABIC_DIGITS.indexOf(ch);
    if (aIdx !== -1) {
      result += String(aIdx);
      continue;
    }
    result += ch;
  }
  return result;
}

export function parseNumericInput(raw: string): number | null {
  const cleaned = toEnglishDigits(raw)
    .replace(/[$%\s,٬،]/g, '')
    .replace(/[−–—]/g, '-')
    .trim();
  if (!cleaned || cleaned === '-' || cleaned === '+' || cleaned === '.') {
    return null;
  }
  const value = Number(cleaned);
  return Number.isFinite(value) ? value : null;
}

export function normalizeSymbol(raw: string): string {
  const cleaned = toEnglishDigits(raw)
    .toUpperCase()
    .replace(/[^A-Z0-9/_-]/g, '');
  return cleaned || 'BTCUSDT';
}

export function normalizeLeverage(raw: string): string {
  const cleaned = toEnglishDigits(raw)
    .replace(/[^0-9.]/g, '')
    .trim();
  if (!cleaned) return '1';
  const num = Number(cleaned);
  if (!Number.isFinite(num) || num <= 0) return '1';
  const clamped = Math.min(num, 1000);
  return Number.isInteger(clamped) ? String(clamped) : String(Number(clamped.toFixed(1)));
}

export function normalizePriceDisplay(raw: string): string {
  const cleaned = toEnglishDigits(raw)
    .replace(/[$\s,٬،]/g, '')
    .replace(/[^0-9.]/g, '');
  return cleaned || '0';
}

export function formatProfitDisplay(raw: string): string {
  const normalized = toEnglishDigits(raw)
    .replace(/[−–—]/g, '-')
    .replace(/[%\s,٬،]/g, '')
    .trim();

  if (!normalized) return '+0.00%';

  const isNegative = normalized.startsWith('-');
  const unsigned = normalized.replace(/^[+-]/, '');
  const numericOnly = unsigned.replace(/[^0-9.]/g, '');

  if (!numericOnly) return '+0.00%';
  const num = Number(numericOnly);
  if (!Number.isFinite(num)) return '+0.00%';
  if (num === 0) return '0.00%';

  return `${isNegative ? '-' : '+'}${numericOnly}%`;
}

export function isNegativeProfit(profit: string): boolean {
  const trimmed = toEnglishDigits(profit).replace(/[−–—]/g, '-').trim();
  if (!trimmed.startsWith('-')) return false;
  const num = parseNumericInput(trimmed);
  return num !== null && num < 0;
}

export function calculateRoiPercent(
  entryPriceRaw: string,
  fairPriceRaw: string,
  leverageRaw: string,
  side: PositionSide
): { ok: true; value: number; formatted: string } | { ok: false; error: string } {
  const entry = parseNumericInput(entryPriceRaw);
  const fair = parseNumericInput(fairPriceRaw);
  const lev = parseNumericInput(leverageRaw);

  if (entry === null || entry <= 0) {
    return { ok: false, error: 'قیمت ورودی باید عددی بزرگ‌تر از صفر باشد.' };
  }
  if (fair === null || fair <= 0) {
    return { ok: false, error: 'قیمت منصفانه باید عددی بزرگ‌تر از صفر باشد.' };
  }
  if (lev === null || lev <= 0) {
    return { ok: false, error: 'اهرم باید عددی بزرگ‌تر از صفر باشد.' };
  }

  const rawRatio = side === 'long' ? (fair - entry) / entry : (entry - fair) / entry;
  const roi = rawRatio * lev * 100;
  const rounded = Number(roi.toFixed(2));
  const absStr = Math.abs(rounded).toFixed(2);
  const formatted = rounded > 0 ? `+${absStr}%` : rounded < 0 ? `-${absStr}%` : '0.00%';

  return { ok: true, value: rounded, formatted };
}

export function parseDurationParts(raw: string): { hours: string; minutes: string } {
  const clean = toEnglishDigits(raw).toUpperCase();
  const hMatch = clean.match(/(\d+)\s*H/);
  const mMatch = clean.match(/(\d+)\s*M/);
  if (hMatch || mMatch) {
    return {
      hours: (hMatch?.[1] ?? '0').padStart(2, '0'),
      minutes: (mMatch?.[1] ?? '0').padStart(2, '0'),
    };
  }
  const nums = clean.match(/\d+/g);
  if (nums && nums.length >= 2) {
    return {
      hours: nums[0].padStart(2, '0'),
      minutes: nums[1].padStart(2, '0'),
    };
  }
  if (nums && nums.length === 1) {
    return { hours: nums[0].padStart(2, '0'), minutes: '00' };
  }
  return { hours: '00', minutes: '00' };
}

export function formatDuration(hoursRaw: string, minutesRaw: string): string {
  const h = Math.max(0, Math.min(999, Math.floor(parseNumericInput(hoursRaw) ?? 0)));
  const m = Math.max(0, Math.min(59, Math.floor(parseNumericInput(minutesRaw) ?? 0)));
  return `${String(h).padStart(2, '0')}H ${String(m).padStart(2, '0')}M`;
}

export function normalizeDuration(raw: string): string {
  const clean = toEnglishDigits(raw).toUpperCase().replace(/\s+/g, ' ').trim();
  if (!clean) return '00H 00M';
  if (/^\d{1,3}H\s+\d{1,2}M$/.test(clean)) {
    const { hours, minutes } = parseDurationParts(clean);
    return formatDuration(hours, minutes);
  }
  const parts = parseDurationParts(clean);
  if (clean.includes('H') || clean.includes('M') || clean.includes(':')) {
    return formatDuration(parts.hours, parts.minutes);
  }
  return clean;
}

export function buildSubtitleParts(leverage: string, side: PositionSide) {
  return {
    contract: 'دائمی',
    sideText: side === 'long' ? 'لانگ' : 'شورت',
    leverageText: `${normalizeLeverage(leverage)}X`,
  };
}

export function computeFittedFontSize(
  text: string,
  baseSize: number,
  minSize: number,
  maxWidth: number,
  measureWidth: (fontSize: number, text: string) => number
): number {
  if (!text || maxWidth <= 0) return baseSize;
  const widthAtBase = measureWidth(baseSize, text);
  if (widthAtBase <= maxWidth) return baseSize;
  const scaled = Math.floor((baseSize * maxWidth) / widthAtBase);
  return Math.max(minSize, scaled);
}

export function sanitizeCardDataForRender(data: CardData): CardData {
  return {
    symbol: normalizeSymbol(data.symbol),
    profit: formatProfitDisplay(data.profit),
    leverage: normalizeLeverage(data.leverage),
    side: data.side === 'short' ? 'short' : 'long',
    entryPrice: normalizePriceDisplay(data.entryPrice),
    fairPrice: normalizePriceDisplay(data.fairPrice),
    duration: normalizeDuration(data.duration),
  };
}

export function buildExportFileName(symbol: string): string {
  const safeSymbol = normalizeSymbol(symbol).replace(/[^A-Z0-9_-]/g, '');
  return `ourbit-${safeSymbol.toLowerCase()}-pnl.png`;
}
