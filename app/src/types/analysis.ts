export type Timeframe = '1m' | '5m' | '15m' | '1h' | '4h' | '1d' | '1w';

export interface KlineData {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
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

export const TIMEFRAME_LABELS_ES: Record<Timeframe, string> = {
  '1m': '1 min',
  '5m': '5 min',
  '15m': '15 min',
  '1h': '1 hora',
  '4h': '4 horas',
  '1d': '1 día',
  '1w': '1 semana',
};
