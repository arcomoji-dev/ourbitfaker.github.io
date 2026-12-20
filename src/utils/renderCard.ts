import {
  CARD_HEIGHT,
  CARD_WIDTH,
  type CardData,
  buildSubtitleParts,
  computeFittedFontSize,
  isNegativeProfit,
  sanitizeCardDataForRender,
} from './cardMath';

export const TEMPLATE_IMAGE_SRC = '/assets/card-template-clean.jpg';

const LATIN_FONT = '"Plus Jakarta Sans", "Vazirmatn", system-ui, sans-serif';
const PERSIAN_FONT = '"Vazirmatn", "Plus Jakarta Sans", system-ui, sans-serif';

let cachedTemplatePromise: Promise<HTMLImageElement> | null = null;
let fontsLoaded = false;

export function loadTemplateImage(): Promise<HTMLImageElement> {
  if (cachedTemplatePromise) return cachedTemplatePromise;

  cachedTemplatePromise = new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => {
      cachedTemplatePromise = null;
      reject(new Error('بارگذاری تصویر پایه کارت با خطا مواجه شد.'));
    };
    img.src = TEMPLATE_IMAGE_SRC;
  });

  return cachedTemplatePromise;
}

export async function ensureCardFonts(): Promise<void> {
  if (fontsLoaded || typeof document === 'undefined' || !('fonts' in document)) {
    return;
  }
  try {
    await Promise.allSettled([
      document.fonts.load(`800 118px "Plus Jakarta Sans"`),
      document.fonts.load(`800 59px "Plus Jakarta Sans"`),
      document.fonts.load(`700 42px "Plus Jakarta Sans"`),
      document.fonts.load(`500 41px "Plus Jakarta Sans"`),
      document.fonts.load(`400 42px "Plus Jakarta Sans"`),
      document.fonts.load(`400 44px "Vazirmatn"`),
      document.fonts.load(`500 44px "Vazirmatn"`),
    ]);
    await document.fonts.ready;
    fontsLoaded = true;
  } catch {
    // Graceful fallback if font API throws
  }
}

export function drawCardToCanvas(
  canvas: HTMLCanvasElement,
  templateImg: HTMLImageElement,
  rawData: CardData
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  if (canvas.width !== CARD_WIDTH || canvas.height !== CARD_HEIGHT) {
    canvas.width = CARD_WIDTH;
    canvas.height = CARD_HEIGHT;
  }

  const data = sanitizeCardDataForRender(rawData);

  ctx.clearRect(0, 0, CARD_WIDTH, CARD_HEIGHT);
  ctx.drawImage(templateImg, 0, 0, CARD_WIDTH, CARD_HEIGHT);

  ctx.textBaseline = 'alphabetic';

  drawSymbol(ctx, data.symbol);
  drawSubtitle(ctx, data.leverage, data.side);
  drawProfit(ctx, data.profit);
  drawPriceRow(ctx, data.entryPrice, 475, 747, 305);
  drawPriceRow(ctx, data.fairPrice, 475, 838, 285);
  drawDuration(ctx, data.duration);
}

function drawSymbol(ctx: CanvasRenderingContext2D, symbol: string): void {
  ctx.save();
  ctx.direction = 'ltr';
  ctx.textAlign = 'right';
  ctx.fillStyle = '#F3F3F2';

  const baseSize = 59;
  const maxWidth = 485;
  const fontSize = computeFittedFontSize(symbol, baseSize, 30, maxWidth, (size, text) => {
    ctx.font = `800 ${size}px ${LATIN_FONT}`;
    return ctx.measureText(text).width;
  });

  ctx.font = `800 ${fontSize}px ${LATIN_FONT}`;
  if ('letterSpacing' in ctx) {
    (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = '-0.3px';
  }
  ctx.fillText(symbol, 1038, 381);
  ctx.restore();
}

function drawSubtitle(
  ctx: CanvasRenderingContext2D,
  leverage: string,
  side: CardData['side']
): void {
  const { contract, sideText, leverageText } = buildSubtitleParts(leverage, side);
  const baselineY = 463;
  const color = '#9E9DA1';
  const dividerColor = 'rgba(158, 157, 161, 0.75)';
  const gap = 19;
  const dividerHeight = 36;
  const dividerTop = baselineY - 30;

  ctx.save();
  ctx.fillStyle = color;
  let cursorX = 1036;

  // Draw right-aligned "دائمی"
  ctx.direction = 'rtl';
  ctx.textAlign = 'right';
  ctx.font = `400 44px ${PERSIAN_FONT}`;
  ctx.fillText(contract, cursorX, baselineY);
  const contractWidth = ctx.measureText(contract).width;
  cursorX -= contractWidth + gap;

  // First vertical bar
  ctx.fillStyle = dividerColor;
  ctx.fillRect(cursorX - 2.2, dividerTop, 2.2, dividerHeight);
  cursorX -= 2.2 + gap;

  // Side text: "لانگ" or "شورت"
  ctx.fillStyle = color;
  ctx.direction = 'rtl';
  ctx.textAlign = 'right';
  ctx.font = `400 44px ${PERSIAN_FONT}`;
  ctx.fillText(sideText, cursorX, baselineY);
  const sideWidth = ctx.measureText(sideText).width;
  cursorX -= sideWidth + gap;

  // Second vertical bar
  ctx.fillStyle = dividerColor;
  ctx.fillRect(cursorX - 2.2, dividerTop, 2.2, dividerHeight);
  cursorX -= 2.2 + gap;

  // Leverage text: "150X"
  ctx.fillStyle = color;
  ctx.direction = 'ltr';
  ctx.textAlign = 'right';
  ctx.font = `400 42px ${LATIN_FONT}`;
  if ('letterSpacing' in ctx) {
    (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = '0.4px';
  }
  ctx.fillText(leverageText, cursorX, baselineY - 1);
  ctx.restore();
}

function drawProfit(ctx: CanvasRenderingContext2D, profit: string): void {
  const negative = isNegativeProfit(profit);
  const textColor = negative ? '#F0525A' : '#2ED68A';
  const glowColor = negative ? 'rgba(240, 82, 90, 0.30)' : 'rgba(46, 214, 138, 0.28)';

  ctx.save();
  ctx.direction = 'ltr';
  ctx.textAlign = 'right';

  const baseSize = 117;
  const maxWidth = 490;
  const fontSize = computeFittedFontSize(profit, baseSize, 58, maxWidth, (size, text) => {
    ctx.font = `800 ${size}px ${LATIN_FONT}`;
    return ctx.measureText(text).width;
  });

  ctx.font = `800 ${fontSize}px ${LATIN_FONT}`;
  if ('letterSpacing' in ctx) {
    (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = '-1.8px';
  }
  ctx.fillStyle = textColor;
  ctx.shadowColor = glowColor;
  ctx.shadowBlur = 9;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 0;
  ctx.fillText(profit, 1036, 650);
  ctx.restore();
}

function drawPriceRow(
  ctx: CanvasRenderingContext2D,
  price: string,
  leftX: number,
  baselineY: number,
  maxWidth: number
): void {
  const displayMeasure = `$ ${price}`;

  ctx.save();
  ctx.direction = 'ltr';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#F3F3F2';

  const baseSize = 42;
  const fontSize = computeFittedFontSize(displayMeasure, baseSize, 24, maxWidth, (size, text) => {
    ctx.font = `700 ${size}px ${LATIN_FONT}`;
    return ctx.measureText(text).width;
  });

  ctx.font = `700 ${fontSize}px ${LATIN_FONT}`;
  if ('letterSpacing' in ctx) {
    (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = '0.2px';
  }
  const dollarGap = Math.round(fontSize * 0.88);
  ctx.fillText('$', leftX, baselineY);
  ctx.fillText(price, leftX + dollarGap, baselineY);
  ctx.restore();
}

function drawDuration(ctx: CanvasRenderingContext2D, duration: string): void {
  ctx.save();
  ctx.direction = 'ltr';
  ctx.textAlign = 'right';
  ctx.fillStyle = '#929297';

  const baseSize = 41;
  const maxWidth = 360;
  const fontSize = computeFittedFontSize(duration, baseSize, 24, maxWidth, (size, text) => {
    ctx.font = `500 ${size}px ${LATIN_FONT}`;
    return ctx.measureText(text).width;
  });

  ctx.font = `500 ${fontSize}px ${LATIN_FONT}`;
  if ('letterSpacing' in ctx) {
    (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = '0.9px';
  }
  ctx.fillText(duration, 1033, 1047);
  ctx.restore();
}

export async function canvasToPngBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) {
          resolve(blob);
        } else {
          reject(new Error('تولید فایل PNG ناموفق بود.'));
        }
      },
      'image/png',
      1
    );
  });
}
