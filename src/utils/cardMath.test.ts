import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_CARD_DATA,
  buildExportFileName,
  buildSubtitleParts,
  calculateRoiPercent,
  computeFittedFontSize,
  formatDuration,
  formatProfitDisplay,
  isNegativeProfit,
  normalizeDuration,
  normalizeLeverage,
  normalizePriceDisplay,
  normalizeSymbol,
  parseDurationParts,
  toEnglishDigits,
} from './cardMath';

test('converts Persian and Arabic digits accurately', () => {
  assert.equal(toEnglishDigits('۰.۰۷۵۰۳'), '0.07503');
  assert.equal(toEnglishDigits('١٥٠X'), '150X');
  assert.equal(toEnglishDigits('+۸۶.۰۴٪'), '+86.04٪');
});

test('normalizes symbol, leverage, price, and profit strings', () => {
  assert.equal(normalizeSymbol('  btc usdt '), 'BTCUSDT');
  assert.equal(normalizeSymbol('jellyjellyusdt'), 'JELLYJELLYUSDT');
  assert.equal(normalizeLeverage('۱۵۰x'), '150');
  assert.equal(normalizeLeverage('0'), '1');
  assert.equal(normalizePriceDisplay('$ ۰.۰۷۵۰۳'), '0.07503');
  assert.equal(formatProfitDisplay('۸۶.۰۴'), '+86.04%');
  assert.equal(formatProfitDisplay('-24.5'), '-24.5%');
  assert.equal(formatProfitDisplay('−12.3%'), '-12.3%');
  assert.equal(formatProfitDisplay('0'), '0.00%');
});

test('detects negative profit properly', () => {
  assert.equal(isNegativeProfit('+86.04%'), false);
  assert.equal(isNegativeProfit('0.00%'), false);
  assert.equal(isNegativeProfit('-15.20%'), true);
  assert.equal(isNegativeProfit('−۸.۴%'), true);
});

test('calculates long and short ROI percentages accurately', () => {
  const longRes = calculateRoiPercent('0.07503', '0.07640', '150', 'long');
  assert.equal(longRes.ok, true);
  if (longRes.ok) {
    assert.equal(longRes.formatted, '+273.89%');
  }

  const shortRes = calculateRoiPercent('100', '95', '20', 'short');
  assert.equal(shortRes.ok, true);
  if (shortRes.ok) {
    assert.equal(shortRes.formatted, '+100.00%');
  }

  const shortLoss = calculateRoiPercent('100', '102', '10', 'short');
  assert.equal(shortLoss.ok, true);
  if (shortLoss.ok) {
    assert.equal(shortLoss.formatted, '-20.00%');
  }

  const badInput = calculateRoiPercent('0', '100', '10', 'long');
  assert.equal(badInput.ok, false);
});

test('parses and formats duration consistently', () => {
  assert.deepEqual(parseDurationParts('04H 33M'), { hours: '04', minutes: '33' });
  assert.deepEqual(parseDurationParts('۰۲:۰۹'), { hours: '02', minutes: '09' });
  assert.equal(formatDuration('4', '5'), '04H 05M');
  assert.equal(normalizeDuration('2h 7m'), '02H 07M');
  assert.equal(normalizeDuration('04:33'), '04H 33M');
});

test('builds subtitle parts and fitted font sizes', () => {
  assert.deepEqual(buildSubtitleParts(DEFAULT_CARD_DATA.leverage, 'long'), {
    contract: 'دائمی',
    sideText: 'لانگ',
    leverageText: '150X',
  });
  assert.deepEqual(buildSubtitleParts('75', 'short'), {
    contract: 'دائمی',
    sideText: 'شورت',
    leverageText: '75X',
  });

  const fitted = computeFittedFontSize('VERYVERYLONGCOINUSDT', 56, 30, 400, (s) => s * 10);
  assert.equal(fitted, 40);
  assert.equal(buildExportFileName('BTC USDT'), 'ourbit-btcusdt-pnl.png');
});
