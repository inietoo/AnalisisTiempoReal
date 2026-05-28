import { useState, useEffect, useRef, useCallback } from 'react';
import {
  createChart,
  CandlestickSeries,
  LineSeries,
  CrosshairMode,
  type IChartApi,
  type CandlestickData,
} from 'lightweight-charts';
import {
  TrendingUp,
  TrendingDown,
  Target,
  Shield,
  BarChart3,
  Activity,
  ChevronDown,
  Search,
  Loader2,
  AlertTriangle,
  CheckCircle2,
  Minus,
} from 'lucide-react';
import type { Timeframe, TokenInfo, TradingSignal, KlineData } from '@/types/analysis';
import { TIMEFRAME_LABELS_ES } from '@/types/analysis';
import {
  getKlines,
  getLatestCandle,
  getTicker24h,
  getAllUSDTokens,
  generateTradingSignal,
  getPollingInterval,
  POPULAR_TOKENS,
} from '@/services/binance';

const TIMEFRAMES: Timeframe[] = ['1m', '5m', '15m', '1h', '4h', '1d', '1w'];

export default function TradingDashboard() {
  const [tokens, setTokens] = useState<TokenInfo[]>([]);
  const [selectedToken, setSelectedToken] = useState<string>('BTCUSDT');
  const [selectedTf, setSelectedTf] = useState<Timeframe>('1h');
  const [klines, setKlines] = useState<KlineData[]>([]);
  const [signal, setSignal] = useState<TradingSignal | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tokenDropdownOpen, setTokenDropdownOpen] = useState(false);
  const [tokenSearch, setTokenSearch] = useState('');
  const [ticker, setTicker] = useState<{
    price: number;
    change24h: number;
    high24h: number;
    low24h: number;
    volume24h: number;
  } | null>(null);
  const [isLive, setIsLive] = useState(true);
  const [lastUpdate, setLastUpdate] = useState<string>('');

  const chartContainerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);

  // Cargar tokens al montar
  useEffect(() => {
    getAllUSDTokens().then((t) => setTokens(t)).catch(() => setTokens([]));
  }, []);

  // Cargar datos al cambiar token o timeframe
  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [klinesData, tickerData] = await Promise.all([
        getKlines(selectedToken, selectedTf, 200),
        getTicker24h(selectedToken),
      ]);
      setKlines(klinesData);
      setTicker({
        price: parseFloat(tickerData.lastPrice),
        change24h: parseFloat(tickerData.priceChangePercent),
        high24h: parseFloat(tickerData.highPrice),
        low24h: parseFloat(tickerData.lowPrice),
        volume24h: parseFloat(tickerData.quoteVolume),
      });

      const sig = generateTradingSignal(klinesData);
      setSignal(sig);
    } catch (e) {
      setError('Error cargando datos del exchange. Inténtalo de nuevo.');
    } finally {
      setLoading(false);
    }
  }, [selectedToken, selectedTf]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Polling en tiempo real
  useEffect(() => {
    if (!isLive) return;

    const interval = setInterval(async () => {
      try {
        // Obtener vela mas reciente
        const latest = await getLatestCandle(selectedToken, selectedTf);
        if (!latest) return;

        setKlines((prevKlines) => {
          if (prevKlines.length === 0) return prevKlines;

          const lastKline = prevKlines[prevKlines.length - 1];

          // Si es la misma vela (mismo tiempo), actualizar
          if (latest.time === lastKline.time) {
            const updated = [...prevKlines];
            updated[updated.length - 1] = latest;
            return updated;
          }

          // Si es una vela nueva
          if (latest.time > lastKline.time) {
            // Mantener maximo 300 velas
            const updated = [...prevKlines, latest];
            if (updated.length > 300) return updated.slice(-300);
            return updated;
          }

          return prevKlines;
        });

        // Actualizar ticker
        const tickerData = await getTicker24h(selectedToken);
        setTicker({
          price: parseFloat(tickerData.lastPrice),
          change24h: parseFloat(tickerData.priceChangePercent),
          high24h: parseFloat(tickerData.highPrice),
          low24h: parseFloat(tickerData.lowPrice),
          volume24h: parseFloat(tickerData.quoteVolume),
        });

        // Actualizar timestamp
        setLastUpdate(new Date().toLocaleTimeString('es-ES'));
      } catch {
        // Silenciosamente ignorar errores de polling
      }
    }, getPollingInterval(selectedTf));

    return () => clearInterval(interval);
  }, [selectedToken, selectedTf, isLive]);

  // Crear/actualizar chart
  useEffect(() => {
    if (!chartContainerRef.current || klines.length === 0) return;

    // Limpiar chart anterior
    if (chartRef.current) {
      chartRef.current.remove();
      chartRef.current = null;
    }

    const chart = createChart(chartContainerRef.current, {
      layout: {
        background: { color: '#000d1f' },
        textColor: 'rgba(255,255,255,0.5)',
      },
      grid: {
        vertLines: { color: 'rgba(255,255,255,0.05)' },
        horzLines: { color: 'rgba(255,255,255,0.05)' },
      },
      crosshair: {
        mode: CrosshairMode.Normal,
        vertLine: { color: 'rgba(255,183,3,0.5)', width: 1, style: 2 },
        horzLine: { color: 'rgba(255,183,3,0.5)', width: 1, style: 2 },
      },
      rightPriceScale: {
        borderColor: 'rgba(255,255,255,0.1)',
        scaleMargins: { top: 0.1, bottom: 0.1 },
      },
      timeScale: {
        borderColor: 'rgba(255,255,255,0.1)',
        timeVisible: true,
        secondsVisible: false,
      },
      width: chartContainerRef.current.clientWidth,
      height: 500,
    });

    chartRef.current = chart;

    // Candlestick series - v5 API
    const candleSeries = chart.addSeries(CandlestickSeries, {
      upColor: '#22c55e',
      downColor: '#ef4444',
      borderUpColor: '#22c55e',
      borderDownColor: '#ef4444',
      wickUpColor: '#22c55e',
      wickDownColor: '#ef4444',
    });

    const candleData: CandlestickData[] = klines.map((k) => ({
      time: k.time as unknown as Parameters<typeof candleSeries.setData>[0][0]['time'] extends infer T ? T : never,
      open: k.open,
      high: k.high,
      low: k.low,
      close: k.close,
    }));

    candleSeries.setData(candleData);

    // Si tenemos señal, dibujar líneas técnicas reales
    if (signal) {
      const times = klines.map((k) =>
        k.time as unknown as Parameters<typeof candleSeries.setData>[0][0]['time'] extends infer T ? T : never
      );

      // Soporte
      const supportSeries = chart.addSeries(LineSeries, {
        color: '#22c55e',
        lineWidth: 1,
        lineStyle: 2,
        title: 'Soporte',
        lastValueVisible: false,
      });
      supportSeries.setData(times.map((t) => ({ time: t, value: signal.indicators.support })));

      // Resistencia
      const resistanceSeries = chart.addSeries(LineSeries, {
        color: '#ef4444',
        lineWidth: 1,
        lineStyle: 2,
        title: 'Resistencia',
        lastValueVisible: false,
      });
      resistanceSeries.setData(times.map((t) => ({ time: t, value: signal.indicators.resistance })));

      // Entrada
      const entrySeries = chart.addSeries(LineSeries, {
        color: '#FFB703',
        lineWidth: 2,
        lineStyle: 0,
        title: 'Entrada',
        lastValueVisible: true,
      });
      entrySeries.setData(times.map((t) => ({ time: t, value: signal.entry })));

      // Stop Loss
      const slSeries = chart.addSeries(LineSeries, {
        color: '#dc2626',
        lineWidth: 2,
        lineStyle: 0,
        title: 'Stop Loss',
        lastValueVisible: true,
      });
      slSeries.setData(times.map((t) => ({ time: t, value: signal.stopLoss })));

      // TP1
      const tp1Series = chart.addSeries(LineSeries, {
        color: '#3b82f6',
        lineWidth: 1,
        lineStyle: 2,
        title: 'TP1',
        lastValueVisible: true,
      });
      tp1Series.setData(times.map((t) => ({ time: t, value: signal.takeProfit1 })));

      // TP2
      const tp2Series = chart.addSeries(LineSeries, {
        color: '#3b82f6',
        lineWidth: 2,
        lineStyle: 0,
        title: 'TP2',
        lastValueVisible: true,
      });
      tp2Series.setData(times.map((t) => ({ time: t, value: signal.takeProfit2 })));
    }

    chart.timeScale().fitContent();

    const handleResize = () => {
      if (chartContainerRef.current && chartRef.current) {
        chartRef.current.applyOptions({
          width: chartContainerRef.current.clientWidth,
        });
      }
    };
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      if (chartRef.current) {
        chartRef.current.remove();
        chartRef.current = null;
      }
    };
  }, [klines, signal]);

  const filteredTokens = tokens.filter((t) =>
    t.symbol.toLowerCase().includes(tokenSearch.toLowerCase()) ||
    t.baseAsset.toLowerCase().includes(tokenSearch.toLowerCase())
  );

  const selectedTokenInfo = tokens.find((t) => t.symbol === selectedToken);

  const formatPrice = (price: number) => {
    if (price >= 1000) return price.toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    if (price >= 1) return price.toLocaleString('es-ES', { minimumFractionDigits: 4, maximumFractionDigits: 4 });
    return price.toLocaleString('es-ES', { minimumFractionDigits: 6, maximumFractionDigits: 8 });
  };

  const formatVolume = (vol: number) => {
    if (vol >= 1_000_000_000) return `${(vol / 1_000_000_000).toFixed(2)}B`;
    if (vol >= 1_000_000) return `${(vol / 1_000_000).toFixed(2)}M`;
    if (vol >= 1_000) return `${(vol / 1_000).toFixed(2)}K`;
    return vol.toFixed(2);
  };

  return (
    <section id="analyzer" className="relative w-full py-24 md:py-32" style={{ background: '#001233' }}>
      <div className="max-w-7xl mx-auto px-6 md:px-10">
        {/* Header */}
        <div className="text-center mb-12">
          <p className="text-caption text-amber mb-4">Análisis Técnico</p>
          <h2 className="text-heading text-white mb-4">Gráfico en tiempo real</h2>
          <p className="text-body text-white/60 max-w-lg mx-auto">
            Datos reales de Binance. Selecciona un token y timeframe para ver
            el análisis técnico con señales calculadas sobre datos reales.
          </p>
        </div>

        {/* Controls Bar */}
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 mb-6">
          {/* Token Selector */}
          <div className="relative">
            <button
              onClick={() => setTokenDropdownOpen(!tokenDropdownOpen)}
              className="glass-panel px-4 py-2.5 flex items-center gap-3 min-w-[200px] hover:bg-white/[0.08] transition-colors"
            >
              <div className="w-8 h-8 bg-amber/20 flex items-center justify-center text-amber font-mono text-xs font-bold">
                {selectedTokenInfo?.baseAsset?.[0] || '?'}
              </div>
              <div className="text-left">
                <p className="text-white text-sm font-medium">
                  {selectedTokenInfo?.baseAsset || selectedToken}
                </p>
                <p className="text-white/40 text-xs">{selectedTokenInfo?.quoteAsset || 'USDT'}</p>
              </div>
              <ChevronDown className="w-4 h-4 text-white/40 ml-auto" />
            </button>

            {tokenDropdownOpen && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setTokenDropdownOpen(false)} />
                <div className="absolute top-full left-0 mt-2 w-80 glass-panel z-50 max-h-96 overflow-hidden">
                  <div className="p-3 border-b border-white/10">
                    <div className="flex items-center gap-2 bg-white/5 px-3 py-2">
                      <Search className="w-4 h-4 text-white/40" />
                      <input
                        type="text"
                        placeholder="Buscar token..."
                        value={tokenSearch}
                        onChange={(e) => setTokenSearch(e.target.value)}
                        className="bg-transparent text-white text-sm w-full outline-none placeholder:text-white/30"
                        autoFocus
                      />
                    </div>
                  </div>
                  <div className="overflow-y-auto max-h-72 scrollbar-hide">
                    {!tokenSearch && (
                      <>
                        <p className="text-white/30 text-xs px-3 pt-3 pb-1 uppercase tracking-wider">Populares</p>
                        {POPULAR_TOKENS.filter((s) => tokens.find((t) => t.symbol === s)).map((symbol) => {
                          const t = tokens.find((tk) => tk.symbol === symbol);
                          if (!t) return null;
                          return (
                            <button
                              key={symbol}
                              onClick={() => {
                                setSelectedToken(symbol);
                                setTokenDropdownOpen(false);
                                setTokenSearch('');
                              }}
                              className={`w-full px-3 py-2.5 flex items-center gap-3 hover:bg-white/[0.05] transition-colors ${
                                selectedToken === symbol ? 'bg-amber/10' : ''
                              }`}
                            >
                              <div className="w-7 h-7 bg-amber/20 flex items-center justify-center text-amber font-mono text-[10px] font-bold">
                                {t.baseAsset[0]}
                              </div>
                              <div className="text-left">
                                <p className="text-white text-sm">{t.baseAsset}</p>
                                <p className="text-white/30 text-xs">{t.symbol}</p>
                              </div>
                              <span className={`ml-auto text-xs font-mono ${t.change24h >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                                {t.change24h >= 0 ? '+' : ''}{t.change24h.toFixed(2)}%
                              </span>
                            </button>
                          );
                        })}
                        <div className="h-px bg-white/10 mx-3 my-2" />
                      </>
                    )}
                    {filteredTokens.slice(0, 50).map((t) => (
                      <button
                        key={t.symbol}
                        onClick={() => {
                          setSelectedToken(t.symbol);
                          setTokenDropdownOpen(false);
                          setTokenSearch('');
                        }}
                        className={`w-full px-3 py-2.5 flex items-center gap-3 hover:bg-white/[0.05] transition-colors ${
                          selectedToken === t.symbol ? 'bg-amber/10' : ''
                        }`}
                      >
                        <div className="w-7 h-7 bg-amber/20 flex items-center justify-center text-amber font-mono text-[10px] font-bold">
                          {t.baseAsset[0]}
                        </div>
                        <div className="text-left">
                          <p className="text-white text-sm">{t.baseAsset}</p>
                          <p className="text-white/30 text-xs">{t.symbol}</p>
                        </div>
                        <span className={`ml-auto text-xs font-mono ${t.change24h >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                          {t.change24h >= 0 ? '+' : ''}{t.change24h.toFixed(2)}%
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Timeframe Selector */}
          <div className="flex items-center gap-1 flex-wrap">
            {TIMEFRAMES.map((tf) => (
              <button
                key={tf}
                onClick={() => setSelectedTf(tf)}
                className={`px-3 py-1.5 text-xs font-mono transition-all duration-300 ${
                  selectedTf === tf
                    ? 'bg-amber text-navy'
                    : 'bg-white/5 text-white/50 hover:bg-white/10 hover:text-white'
                }`}
              >
                {TIMEFRAME_LABELS_ES[tf]}
              </button>
            ))}
          </div>

          {/* Refresh Button */}
          <button
            onClick={loadData}
            disabled={loading}
            className="pill-cta pill-cta-outline text-xs disabled:opacity-50"
          >
            {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Activity className="w-3.5 h-3.5" />}
            {loading ? 'Cargando...' : 'Actualizar'}
          </button>
        </div>

        {/* Market Info Bar */}
        {ticker && (
          <div className="glass-panel p-4 mb-6 flex flex-wrap items-center gap-6">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setIsLive(!isLive)}
                className={`flex items-center gap-1.5 px-2.5 py-1 text-[10px] font-mono uppercase tracking-wider transition-all ${
                  isLive ? 'bg-green-500/20 text-green-400' : 'bg-white/5 text-white/40'
                }`}
                title={isLive ? 'Desactivar actualizacion en vivo' : 'Activar actualizacion en vivo'}
              >
                <span className={`w-1.5 h-1.5 rounded-full ${isLive ? 'bg-green-400 animate-pulse' : 'bg-white/30'}`} />
                {isLive ? 'En vivo' : 'Pausado'}
              </button>
              {lastUpdate && (
                <span className="text-white/20 text-[10px] font-mono">{lastUpdate}</span>
              )}
            </div>
            <div className="w-px h-8 bg-white/10" />
            <div>
              <p className="text-white/40 text-xs mb-0.5">Precio</p>
              <p className="text-white font-mono text-lg">${formatPrice(ticker.price)}</p>
            </div>
            <div>
              <p className="text-white/40 text-xs mb-0.5">24h</p>
              <p className={`font-mono text-sm ${ticker.change24h >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                {ticker.change24h >= 0 ? '+' : ''}{ticker.change24h.toFixed(2)}%
              </p>
            </div>
            <div>
              <p className="text-white/40 text-xs mb-0.5">Máx 24h</p>
              <p className="text-white/70 font-mono text-sm">${formatPrice(ticker.high24h)}</p>
            </div>
            <div>
              <p className="text-white/40 text-xs mb-0.5">Mín 24h</p>
              <p className="text-white/70 font-mono text-sm">${formatPrice(ticker.low24h)}</p>
            </div>
            <div>
              <p className="text-white/40 text-xs mb-0.5">Volumen 24h</p>
              <p className="text-white/70 font-mono text-sm">${formatVolume(ticker.volume24h)}</p>
            </div>
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="bg-red-500/10 border border-red-500/30 p-4 mb-6 flex items-center gap-3">
            <AlertTriangle className="w-5 h-5 text-red-400 shrink-0" />
            <p className="text-red-400 text-sm">{error}</p>
          </div>
        )}

        {/* Chart */}
        <div className="glass-panel p-1 mb-6">
          <div ref={chartContainerRef} style={{ width: '100%', height: '500px' }} />
        </div>

        {/* Legend */}
        {signal && (
          <div className="flex flex-wrap gap-3 mb-8">
            <div className="flex items-center gap-2">
              <div className="w-4 h-0.5 bg-green-500" style={{ borderTop: '1px dashed #22c55e' }} />
              <span className="text-green-400 text-xs font-mono">Soporte {formatPrice(signal.indicators.support)}</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-0.5 bg-red-500" style={{ borderTop: '1px dashed #ef4444' }} />
              <span className="text-red-400 text-xs font-mono">Resistencia {formatPrice(signal.indicators.resistance)}</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-1 bg-amber" />
              <span className="text-amber text-xs font-mono">Entrada {formatPrice(signal.entry)}</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-1 bg-red-600" />
              <span className="text-red-500 text-xs font-mono">SL {formatPrice(signal.stopLoss)}</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-0.5 bg-blue-500" style={{ borderTop: '1px dashed #3b82f6' }} />
              <span className="text-blue-400 text-xs font-mono">TP1 {formatPrice(signal.takeProfit1)}</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-1 bg-blue-500" />
              <span className="text-blue-400 text-xs font-mono">TP2 {formatPrice(signal.takeProfit2)}</span>
            </div>
          </div>
        )}

        {/* Signal Results */}
        {signal && (
          <div className="space-y-6">
            {/* Trade Setup */}
            <div className="glass-panel p-6">
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                  <BarChart3 className="w-5 h-5 text-amber" />
                  <h3 className="text-white font-medium">Configuración del Trade</h3>
                </div>
                <div
                  className={`flex items-center gap-2 px-3 py-1 ${
                    signal.direction === 'LONG'
                      ? 'bg-green-500/20 text-green-400'
                      : signal.direction === 'SHORT'
                      ? 'bg-red-500/20 text-red-400'
                      : 'bg-white/10 text-white/60'
                  }`}
                >
                  {signal.direction === 'LONG' ? (
                    <TrendingUp className="w-4 h-4" />
                  ) : signal.direction === 'SHORT' ? (
                    <TrendingDown className="w-4 h-4" />
                  ) : (
                    <Minus className="w-4 h-4" />
                  )}
                  <span className="text-sm font-mono font-medium">{signal.direction}</span>
                </div>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                <div className="bg-white/[0.03] p-4 border border-white/5">
                  <p className="text-white/40 text-xs mb-1">Precio de Entrada</p>
                  <p className="text-white font-mono text-lg">${formatPrice(signal.entry)}</p>
                </div>
                <div className="bg-white/[0.03] p-4 border border-white/5">
                  <p className="text-white/40 text-xs mb-1">Stop Loss</p>
                  <p className="text-red-400 font-mono text-lg">${formatPrice(signal.stopLoss)}</p>
                </div>
                <div className="bg-white/[0.03] p-4 border border-white/5">
                  <p className="text-white/40 text-xs mb-1">Take Profit (TP2)</p>
                  <p className="text-green-400 font-mono text-lg">${formatPrice(signal.takeProfit2)}</p>
                </div>
                <div className="bg-white/[0.03] p-4 border border-white/5">
                  <p className="text-white/40 text-xs mb-1">Ratio R:R</p>
                  <p className="text-amber font-mono text-lg">{signal.riskReward}</p>
                </div>
              </div>

              <div className="flex flex-wrap gap-3">
                <div className="flex items-center gap-2 bg-green-500/10 border border-green-500/20 px-3 py-2">
                  <Target className="w-3.5 h-3.5 text-green-400" />
                  <span className="text-green-400 text-xs font-mono">TP1: ${formatPrice(signal.takeProfit1)}</span>
                </div>
                <div className="flex items-center gap-2 bg-green-500/10 border border-green-500/20 px-3 py-2">
                  <Target className="w-3.5 h-3.5 text-green-400" />
                  <span className="text-green-400 text-xs font-mono">TP2: ${formatPrice(signal.takeProfit2)}</span>
                </div>
                <div className="flex items-center gap-2 bg-green-500/10 border border-green-500/20 px-3 py-2">
                  <Target className="w-3.5 h-3.5 text-green-400" />
                  <span className="text-green-400 text-xs font-mono">TP3: ${formatPrice(signal.takeProfit3)}</span>
                </div>
                <div className="flex items-center gap-2 bg-red-500/10 border border-red-500/20 px-3 py-2">
                  <Shield className="w-3.5 h-3.5 text-red-400" />
                  <span className="text-red-400 text-xs font-mono">SL: ${formatPrice(signal.stopLoss)}</span>
                </div>
              </div>
            </div>

            {/* Indicators */}
            <div className="glass-panel p-6">
              <div className="flex items-center gap-3 mb-6">
                <Activity className="w-5 h-5 text-amber" />
                <h3 className="text-white font-medium">Indicadores Técnicos</h3>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="bg-white/[0.03] p-4 border border-white/5">
                  <p className="text-white/40 text-xs mb-1">RSI (14)</p>
                  <p className={`font-mono text-lg ${
                    signal.indicators.rsi > 70 ? 'text-red-400' :
                    signal.indicators.rsi < 30 ? 'text-green-400' : 'text-amber'
                  }`}>
                    {signal.indicators.rsi.toFixed(1)}
                  </p>
                  <p className="text-white/30 text-xs mt-1">
                    {signal.indicators.rsi > 70 ? 'Sobrecompra' :
                     signal.indicators.rsi < 30 ? 'Sobreventa' : 'Neutral'}
                  </p>
                </div>
                <div className="bg-white/[0.03] p-4 border border-white/5">
                  <p className="text-white/40 text-xs mb-1">EMA 20</p>
                  <p className="text-white font-mono text-lg">${formatPrice(signal.indicators.ema20)}</p>
                </div>
                <div className="bg-white/[0.03] p-4 border border-white/5">
                  <p className="text-white/40 text-xs mb-1">EMA 50</p>
                  <p className="text-white font-mono text-lg">${formatPrice(signal.indicators.ema50)}</p>
                </div>
                <div className="bg-white/[0.03] p-4 border border-white/5">
                  <p className="text-white/40 text-xs mb-1">EMA 200</p>
                  <p className="text-white font-mono text-lg">${formatPrice(signal.indicators.ema200)}</p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4 mt-4">
                <div className="bg-white/[0.03] p-4 border border-white/5">
                  <p className="text-white/40 text-xs mb-1">MACD</p>
                  <p className={`font-mono text-lg ${signal.indicators.macdValue > signal.indicators.macdSignal ? 'text-green-400' : 'text-red-400'}`}>
                    {signal.indicators.macdValue.toFixed(4)}
                  </p>
                </div>
                <div className="bg-white/[0.03] p-4 border border-white/5">
                  <p className="text-white/40 text-xs mb-1">Tendencia</p>
                  <p className={`font-mono text-lg ${
                    signal.indicators.trend === 'ALCISTA' ? 'text-green-400' :
                    signal.indicators.trend === 'BAJISTA' ? 'text-red-400' : 'text-white/60'
                  }`}>
                    {signal.indicators.trend}
                  </p>
                </div>
              </div>
            </div>

            {/* Analysis Explanation */}
            <div className="glass-panel p-6">
              <div className="flex items-center gap-3 mb-6">
                <CheckCircle2 className="w-5 h-5 text-amber" />
                <h3 className="text-white font-medium">Justificación Técnica</h3>
              </div>
              <div className="space-y-4">
                {signal.reasoning.map((point: string, idx: number) => (
                  <div key={idx} className="flex gap-4 items-start">
                    <div className="w-6 h-6 bg-amber/20 text-amber flex items-center justify-center text-xs font-mono shrink-0 mt-0.5">
                      {idx + 1}
                    </div>
                    <p className="text-white/70 text-sm leading-relaxed">{point}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Confidence */}
            <div className="flex flex-col md:flex-row gap-4">
              <div className="flex-1 glass-panel p-6 flex items-center gap-4">
                <div className="w-16 h-16 bg-amber/10 flex items-center justify-center">
                  <span className="text-amber font-mono text-2xl font-medium">{signal.confidence}%</span>
                </div>
                <div>
                  <p className="text-white/40 text-xs mb-1">Confianza del Análisis</p>
                  <p className="text-white text-sm">
                    Basado en confluencia de indicadores técnicos reales calculados sobre datos de Binance
                  </p>
                </div>
              </div>
              <div className="flex-1 glass-panel p-6 flex items-center gap-4">
                <div className="w-16 h-16 bg-white/5 flex items-center justify-center">
                  {signal.direction === 'LONG' ? (
                    <TrendingUp className="w-6 h-6 text-green-400" />
                  ) : signal.direction === 'SHORT' ? (
                    <TrendingDown className="w-6 h-6 text-red-400" />
                  ) : (
                    <Minus className="w-6 h-6 text-white/40" />
                  )}
                </div>
                <div>
                  <p className="text-white/40 text-xs mb-1">Señal Actual</p>
                  <p className="text-white text-sm">
                    {signal.direction === 'LONG'
                      ? 'Tendencia alcista con momentum favorable'
                      : signal.direction === 'SHORT'
                      ? 'Tendencia bajista con momentum favorable'
                      : 'Sin dirección clara — esperar confirmación'}
                  </p>
                </div>
              </div>
            </div>

            {/* Disclaimer */}
            <div className="flex items-start gap-3 bg-amber/5 border border-amber/20 p-4">
              <AlertTriangle className="w-4 h-4 text-amber shrink-0 mt-0.5" />
              <p className="text-amber/70 text-xs leading-relaxed">
                Este análisis es informativo y educativo. No constituye asesoramiento financiero.
                Las señales se generan automáticamente sobre datos históricos. El trading de criptomonedas
                conlleva riesgo significativo de pérdida. Opera siempre con precaución y gestión de riesgo.
              </p>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
