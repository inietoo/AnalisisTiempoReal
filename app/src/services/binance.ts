// ==========================================
// Binance API Service - Datos en tiempo real
// ==========================================

export type Timeframe = '1m' | '5m' | '15m' | '1h' | '4h' | '1d' | '1w';

export interface KlineData {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface Ticker24h {
  symbol: string;
  lastPrice: string;
  priceChange: string;
  priceChangePercent: string;
  highPrice: string;
  lowPrice: string;
  volume: string;
  quoteVolume: string;
}

export interface TokenInfo {
  symbol: string;
  baseAsset: string;
  quoteAsset: string;
  price: number;
  change24h: number;
  high24h: number;
  low24h: number;
  volume24h: number;
}

const BINANCE_API = 'https://api.binance.com';
const TIMEFRAME_MAP: Record<Timeframe, string> = {
  '1m': '1m',
  '5m': '5m',
  '15m': '15m',
  '1h': '1h',
  '4h': '4h',
  '1d': '1d',
  '1w': '1w',
};

// Obtener velas (klines) históricas
export async function getKlines(
  symbol: string,
  timeframe: Timeframe,
  limit: number = 150
): Promise<KlineData[]> {
  const interval = TIMEFRAME_MAP[timeframe];
  const url = `${BINANCE_API}/api/v3/klines?symbol=${symbol}&interval=${interval}&limit=${limit}`;

  const response = await fetch(url);
  if (!response.ok) throw new Error('Error obteniendo datos del exchange');

  const data = await response.json();

  return data.map((k: any[]) => ({
    time: k[0] / 1000,
    open: parseFloat(k[1]),
    high: parseFloat(k[2]),
    low: parseFloat(k[3]),
    close: parseFloat(k[4]),
    volume: parseFloat(k[5]),
  }));
}

// Obtener ticker 24h para un símbolo
export async function getTicker24h(symbol: string): Promise<Ticker24h> {
  const url = `${BINANCE_API}/api/v3/ticker/24hr?symbol=${symbol}`;
  const response = await fetch(url);
  if (!response.ok) throw new Error('Error obteniendo ticker');
  return response.json();
}

// Obtener precio actual
export async function getCurrentPrice(symbol: string): Promise<number> {
  const url = `${BINANCE_API}/api/v3/ticker/price?symbol=${symbol}`;
  const response = await fetch(url);
  if (!response.ok) throw new Error('Error obteniendo precio');
  const data = await response.json();
  return parseFloat(data.price);
}

// Obtener todos los tickers 24h (filtrar USDT)
export async function getAllUSDTokens(): Promise<TokenInfo[]> {
  const url = `${BINANCE_API}/api/v3/ticker/24hr`;
  const response = await fetch(url);
  if (!response.ok) throw new Error('Error obteniendo tokens');

  const data: Ticker24h[] = await response.json();

  return data
    .filter((t) => t.symbol.endsWith('USDT') && !t.symbol.includes('UP') && !t.symbol.includes('DOWN'))
    .map((t) => ({
      symbol: t.symbol,
      baseAsset: t.symbol.replace('USDT', ''),
      quoteAsset: 'USDT',
      price: parseFloat(t.lastPrice),
      change24h: parseFloat(t.priceChangePercent),
      high24h: parseFloat(t.highPrice),
      low24h: parseFloat(t.lowPrice),
      volume24h: parseFloat(t.quoteVolume),
    }))
    .filter((t) => t.volume24h > 1_000_000) // Solo tokens con volumen > $1M
    .sort((a, b) => b.volume24h - a.volume24h);
}

// ==========================================
// Cálculos Técnicos Reales
// ==========================================

// SMA (Media Móvil Simple)
export function calculateSMA(data: number[], period: number): number[] {
  const result: number[] = [];
  for (let i = 0; i < data.length; i++) {
    if (i < period - 1) {
      result.push(NaN);
      continue;
    }
    let sum = 0;
    for (let j = 0; j < period; j++) {
      sum += data[i - j];
    }
    result.push(sum / period);
  }
  return result;
}

// EMA (Media Móvil Exponencial)
export function calculateEMA(data: number[], period: number): number[] {
  const result: number[] = [];
  const multiplier = 2 / (period + 1);

  for (let i = 0; i < data.length; i++) {
    if (i === 0) {
      result.push(data[0]);
    } else if (i < period - 1) {
      result.push(NaN);
    } else if (i === period - 1) {
      // Primera EMA = SMA
      let sum = 0;
      for (let j = 0; j < period; j++) {
        sum += data[j];
      }
      result.push(sum / period);
    } else {
      result.push((data[i] - result[i - 1]) * multiplier + result[i - 1]);
    }
  }
  return result;
}

// RSI (Índice de Fuerza Relativa)
export function calculateRSI(closes: number[], period: number = 14): number[] {
  const result: number[] = [];
  let avgGain = 0;
  let avgLoss = 0;

  for (let i = 0; i < closes.length; i++) {
    if (i === 0) {
      result.push(NaN);
      continue;
    }

    const change = closes[i] - closes[i - 1];
    const gain = change > 0 ? change : 0;
    const loss = change < 0 ? -change : 0;

    if (i < period) {
      result.push(NaN);
      avgGain += gain / period;
      avgLoss += loss / period;
    } else if (i === period) {
      avgGain = (avgGain * (period - 1) + gain) / period;
      avgLoss = (avgLoss * (period - 1) + loss) / period;

      if (avgLoss === 0) {
        result.push(100);
      } else {
        const rs = avgGain / avgLoss;
        result.push(100 - 100 / (1 + rs));
      }
    } else {
      avgGain = (avgGain * (period - 1) + gain) / period;
      avgLoss = (avgLoss * (period - 1) + loss) / period;

      if (avgLoss === 0) {
        result.push(100);
      } else {
        const rs = avgGain / avgLoss;
        result.push(100 - 100 / (1 + rs));
      }
    }
  }
  return result;
}

// MACD
export function calculateMACD(
  data: number[],
  fastPeriod: number = 12,
  slowPeriod: number = 26,
  signalPeriod: number = 9
): { macd: number[]; signal: number[]; histogram: number[] } {
  const emaFast = calculateEMA(data, fastPeriod);
  const emaSlow = calculateEMA(data, slowPeriod);

  const macd: number[] = [];
  for (let i = 0; i < data.length; i++) {
    if (isNaN(emaFast[i]) || isNaN(emaSlow[i])) {
      macd.push(NaN);
    } else {
      macd.push(emaFast[i] - emaSlow[i]);
    }
  }

  // Señal = EMA del MACD
  const validMacd = macd.filter((v) => !isNaN(v));
  const signalEMA = calculateEMA(validMacd, signalPeriod);

  // Reconstruir array de señal alineado
  const signal: number[] = [];
  let emaIdx = 0;
  for (let i = 0; i < macd.length; i++) {
    if (isNaN(macd[i])) {
      signal.push(NaN);
    } else {
      signal.push(emaIdx < signalEMA.length ? signalEMA[emaIdx] : NaN);
      emaIdx++;
    }
  }

  // Histograma = MACD - Señal
  const histogram: number[] = [];
  for (let i = 0; i < macd.length; i++) {
    if (isNaN(macd[i]) || isNaN(signal[i])) {
      histogram.push(NaN);
    } else {
      histogram.push(macd[i] - signal[i]);
    }
  }

  return { macd, signal, histogram };
}

// Detectar pivots (soporte/resistencia)
export function findPivotHighs(
  highs: number[],
  leftBars: number = 5,
  rightBars: number = 5
): { index: number; value: number }[] {
  const pivots: { index: number; value: number }[] = [];
  for (let i = leftBars; i < highs.length - rightBars; i++) {
    let isPivot = true;
    for (let j = 1; j <= leftBars; j++) {
      if (highs[i] <= highs[i - j]) {
        isPivot = false;
        break;
      }
    }
    if (isPivot) {
      for (let j = 1; j <= rightBars; j++) {
        if (highs[i] <= highs[i + j]) {
          isPivot = false;
          break;
        }
      }
    }
    if (isPivot) pivots.push({ index: i, value: highs[i] });
  }
  return pivots;
}

export function findPivotLows(
  lows: number[],
  leftBars: number = 5,
  rightBars: number = 5
): { index: number; value: number }[] {
  const pivots: { index: number; value: number }[] = [];
  for (let i = leftBars; i < lows.length - rightBars; i++) {
    let isPivot = true;
    for (let j = 1; j <= leftBars; j++) {
      if (lows[i] >= lows[i - j]) {
        isPivot = false;
        break;
      }
    }
    if (isPivot) {
      for (let j = 1; j <= rightBars; j++) {
        if (lows[i] >= lows[i + j]) {
          isPivot = false;
          break;
        }
      }
    }
    if (isPivot) pivots.push({ index: i, value: lows[i] });
  }
  return pivots;
}

// Calcular niveles de soporte y resistencia
export function calculateSupportResistance(
  klines: KlineData[]
): {
  resistance: number;
  support: number;
  resistanceHistory: number[];
  supportHistory: number[];
} {
  const closes = klines.map((k) => k.close);
  const highs = klines.map((k) => k.high);
  const lows = klines.map((k) => k.low);

  const pivotHighs = findPivotHighs(highs, 3, 3);
  const pivotLows = findPivotLows(lows, 3, 3);

  // Agrupar pivots cercanos
  const clusterPivots = (
    pivots: { index: number; value: number }[],
    tolerance: number
  ): number[] => {
    if (pivots.length === 0) return [];
    const sorted = [...pivots].sort((a, b) => a.value - b.value);
    const clusters: number[][] = [];
    let current: number[] = [sorted[0].value];

    for (let i = 1; i < sorted.length; i++) {
      if (sorted[i].value - current[0] <= tolerance) {
        current.push(sorted[i].value);
      } else {
        clusters.push(current);
        current = [sorted[i].value];
      }
    }
    clusters.push(current);

    return clusters.map(
      (c) => c.reduce((sum, v) => sum + v, 0) / c.length
    );
  };

  const avgPrice = closes.reduce((s, c) => s + c, 0) / closes.length;
  const tolerance = avgPrice * 0.015; // 1.5%

  const resistanceClusters = clusterPivots(pivotHighs, tolerance);
  const supportClusters = clusterPivots(pivotLows, tolerance);

  // La resistencia actual = cluster más cercano por encima del precio actual
  const currentPrice = closes[closes.length - 1];
  let resistance = resistanceClusters.find((r) => r > currentPrice) ||
    Math.max(...highs.slice(-20));
  let support = supportClusters
    .slice()
    .reverse()
    .find((s) => s < currentPrice) || Math.min(...lows.slice(-20));

  return {
    resistance,
    support,
    resistanceHistory: resistanceClusters,
    supportHistory: supportClusters,
  };
}

// Generar señal de trading basada en análisis técnico real
export interface TradingSignal {
  direction: 'LONG' | 'SHORT' | 'NEUTRAL';
  entry: number;
  stopLoss: number;
  takeProfit1: number;
  takeProfit2: number;
  takeProfit3: number;
  confidence: number;
  riskReward: string;
  reasoning: string[];
  indicators: {
    rsi: number;
    ema20: number;
    ema50: number;
    ema200: number;
    macdValue: number;
    macdSignal: number;
    trend: string;
    support: number;
    resistance: number;
  };
}

export function generateTradingSignal(klines: KlineData[]): TradingSignal {
  const closes = klines.map((k) => k.close);
  const currentPrice = closes[closes.length - 1];

  // Indicadores
  const ema20 = calculateEMA(closes, 20);
  const ema50 = calculateEMA(closes, 50);
  const ema200 = calculateEMA(closes, 200);
  const rsiValues = calculateRSI(closes, 14);
  const macdResult = calculateMACD(closes);

  const currentEMA20 = ema20[ema20.length - 1];
  const currentEMA50 = ema50[ema50.length - 1];
  const currentEMA200 = ema200[ema200.length - 1];
  const currentRSI = rsiValues[rsiValues.length - 1];
  const currentMACD = macdResult.macd[macdResult.macd.length - 1];
  const currentMACDSignal = macdResult.signal[macdResult.signal.length - 1];

  // Soportes y resistencias
  const { support, resistance } = calculateSupportResistance(klines);

  // Determinar tendencia
  let trend = 'LATERAL';
  const priceAboveEma20 = currentPrice > currentEMA20;
  const priceAboveEma50 = currentPrice > currentEMA50;
  const ema20AboveEma50 = currentEMA20 > currentEMA50;
  const macdBullish = currentMACD > currentMACDSignal;

  if (priceAboveEma20 && priceAboveEma50 && ema20AboveEma50) {
    trend = 'ALCISTA';
  } else if (!priceAboveEma20 && !priceAboveEma50 && !ema20AboveEma50) {
    trend = 'BAJISTA';
  }

  // Generar señal
  let direction: 'LONG' | 'SHORT' | 'NEUTRAL' = 'NEUTRAL';
  const reasoning: string[] = [];
  let confidence = 50;

  // Señal LONG
  if (
    trend === 'ALCISTA' &&
    currentRSI > 40 &&
    currentRSI < 75 &&
    macdBullish
  ) {
    direction = 'LONG';
    confidence = 70;
    reasoning.push(
      'Tendencia alcista confirmada: precio por encima de EMA20 y EMA50, con EMA20 > EMA50'
    );
    reasoning.push(`RSI en ${currentRSI.toFixed(1)} — zona de impulso alcista sin sobrecompra`);
    reasoning.push('MACD por encima de la línea de señal — momentum alcista activo');

    if (currentPrice > currentEMA200) {
      confidence += 10;
      reasoning.push('Precio por encima de EMA200 — tendencia alcista de largo plazo confirmada');
    }

    // Retroceso a soporte
    const distToSupport = ((currentPrice - support) / currentPrice) * 100;
    if (distToSupport < 3) {
      confidence += 10;
      reasoning.push(`Precio cerca del soporte (${support.toFixed(2)}) — zona de compra óptima`);
    }
  }
  // Señal SHORT
  else if (
    trend === 'BAJISTA' &&
    currentRSI < 60 &&
    currentRSI > 25 &&
    !macdBullish
  ) {
    direction = 'SHORT';
    confidence = 70;
    reasoning.push(
      'Tendencia bajista confirmada: precio por debajo de EMA20 y EMA50, con EMA20 < EMA50'
    );
    reasoning.push(`RSI en ${currentRSI.toFixed(1)} — momentum bajista sin sobreventa`);
    reasoning.push('MACD por debajo de la línea de señal — momentum bajista activo');

    if (currentPrice < currentEMA200) {
      confidence += 10;
      reasoning.push('Precio por debajo de EMA200 — tendencia bajista de largo plazo confirmada');
    }

    // Cerca de resistencia
    const distToResistance = ((resistance - currentPrice) / currentPrice) * 100;
    if (distToResistance < 3) {
      confidence += 10;
      reasoning.push(`Precio cerca de la resistencia (${resistance.toFixed(2)}) — zona de venta óptima`);
    }
  }
  // NEUTRAL
  else {
    reasoning.push(`Tendencia ${trend.toLowerCase()} sin dirección clara`);
    reasoning.push(`RSI en ${currentRSI.toFixed(1)} — sin señal definida`);

    if (macdBullish) {
      reasoning.push('MACD alcista pero otros indicadores no confirman entrada');
    } else {
      reasoning.push('MACD bajista pero otros indicadores no confirman entrada');
    }
  }

  // Calcular niveles con ATR
  const atr = calculateATR(klines, 14);
  const currentATR = atr[atr.length - 1];

  let entry: number, stopLoss: number, takeProfit1: number, takeProfit2: number, takeProfit3: number;

  if (direction === 'LONG') {
    // LONG: compramos bajo, vendemos alto
    // entry < TP1 < TP2 < TP3  y  SL < entry
    entry = currentPrice;
    stopLoss = Math.max(entry - currentATR * 1.5, support * 0.995);
    takeProfit1 = entry + currentATR * 1.5;
    takeProfit2 = entry + currentATR * 2.5;
    takeProfit3 = Math.min(entry + currentATR * 4, resistance * 0.998);
    // Asegurar orden: TP1 < TP2 < TP3
    if (takeProfit2 <= takeProfit1) takeProfit2 = takeProfit1 + currentATR;
    if (takeProfit3 <= takeProfit2) takeProfit3 = takeProfit2 + currentATR;
  } else if (direction === 'SHORT') {
    // SHORT: vendemos alto, compramos bajo
    // TP3 < TP2 < TP1 < entry  y  SL > entry
    entry = currentPrice;
    stopLoss = Math.min(entry + currentATR * 1.5, resistance * 1.005);
    takeProfit1 = entry - currentATR * 1.5;
    takeProfit2 = entry - currentATR * 2.5;
    takeProfit3 = Math.max(entry - currentATR * 4, support * 1.002);
    // Asegurar orden: TP3 < TP2 < TP1
    if (takeProfit2 >= takeProfit1) takeProfit2 = takeProfit1 - currentATR;
    if (takeProfit3 >= takeProfit2) takeProfit3 = takeProfit2 - currentATR;
  } else {
    entry = currentPrice;
    stopLoss = currentPrice - currentATR * 1.5;
    takeProfit1 = currentPrice + currentATR * 1.5;
    takeProfit2 = takeProfit1;
    takeProfit3 = takeProfit1;
  }

  const risk = Math.abs(entry - stopLoss);
  const reward = Math.abs(takeProfit2 - entry);
  const rr = risk > 0 ? (reward / risk).toFixed(1) : '0';

  confidence = Math.min(95, Math.max(30, confidence));

  return {
    direction,
    entry: Math.round(entry * 100) / 100,
    stopLoss: Math.round(stopLoss * 100) / 100,
    takeProfit1: Math.round(takeProfit1 * 100) / 100,
    takeProfit2: Math.round(takeProfit2 * 100) / 100,
    takeProfit3: Math.round(takeProfit3 * 100) / 100,
    confidence,
    riskReward: `1:${rr}`,
    reasoning,
    indicators: {
      rsi: Math.round(currentRSI * 10) / 10,
      ema20: Math.round(currentEMA20 * 100) / 100,
      ema50: Math.round(currentEMA50 * 100) / 100,
      ema200: Math.round(currentEMA200 * 100) / 100,
      macdValue: Math.round(currentMACD * 10000) / 10000,
      macdSignal: Math.round(currentMACDSignal * 10000) / 10000,
      trend,
      support: Math.round(support * 100) / 100,
      resistance: Math.round(resistance * 100) / 100,
    },
  };
}

// ATR (Average True Range)
function calculateATR(klines: KlineData[], period: number = 14): number[] {
  const tr: number[] = [];
  for (let i = 0; i < klines.length; i++) {
    if (i === 0) {
      tr.push(klines[i].high - klines[i].low);
    } else {
      const a = klines[i].high - klines[i].low;
      const b = Math.abs(klines[i].high - klines[i - 1].close);
      const c = Math.abs(klines[i].low - klines[i - 1].close);
      tr.push(Math.max(a, b, c));
    }
  }

  const atr: number[] = [];
  for (let i = 0; i < tr.length; i++) {
    if (i < period) {
      atr.push(NaN);
    } else if (i === period) {
      let sum = 0;
      for (let j = 1; j <= period; j++) {
        sum += tr[j];
      }
      atr.push(sum / period);
    } else {
      atr.push((atr[i - 1] * (period - 1) + tr[i]) / period);
    }
  }
  return atr;
}

// Obtener solo la vela mas reciente para actualizacion en tiempo real
export async function getLatestCandle(
  symbol: string,
  timeframe: Timeframe
): Promise<KlineData | null> {
  try {
    const interval = TIMEFRAME_MAP[timeframe];
    const url = `${BINANCE_API}/api/v3/klines?symbol=${symbol}&interval=${interval}&limit=2`;
    const response = await fetch(url);
    if (!response.ok) return null;
    const data = await response.json();
    if (data.length === 0) return null;
    const last = data[data.length - 1];
    return {
      time: last[0] / 1000,
      open: parseFloat(last[1]),
      high: parseFloat(last[2]),
      low: parseFloat(last[3]),
      close: parseFloat(last[4]),
      volume: parseFloat(last[5]),
    };
  } catch {
    return null;
  }
}

// Intervalo de polling segun timeframe (en milisegundos)
export function getPollingInterval(timeframe: Timeframe): number {
  switch (timeframe) {
    case '1m': return 10000;   // 10 segundos
    case '5m': return 15000;   // 15 segundos
    case '15m': return 20000;  // 20 segundos
    case '1h': return 30000;   // 30 segundos
    case '4h': return 60000;   // 1 minuto
    case '1d': return 120000;  // 2 minutos
    case '1w': return 300000;  // 5 minutos
  }
}

// Labels de timeframe en español
export const TIMEFRAME_LABELS_ES: Record<Timeframe, string> = {
  '1m': '1 min',
  '5m': '5 min',
  '15m': '15 min',
  '1h': '1 hora',
  '4h': '4 horas',
  '1d': '1 día',
  '1w': '1 semana',
};

// Tokens populares predefinidos
export const POPULAR_TOKENS: string[] = [
  'BTCUSDT',
  'ETHUSDT',
  'SOLUSDT',
  'XRPUSDT',
  'DOGEUSDT',
  'ADAUSDT',
  'AVAXUSDT',
  'LINKUSDT',
  'DOTUSDT',
  'MATICUSDT',
  'LTCUSDT',
  'BCHUSDT',
];
