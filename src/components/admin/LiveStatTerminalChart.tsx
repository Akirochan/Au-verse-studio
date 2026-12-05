import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react';
import { AdminWorkspaceContext } from './adminTypes';

export type StatTerminalTimeframe = '15M' | '1H' | '24H' | '7D';
export type StatTerminalMetricKey = 'platform_index' | 'users_directory' | 'server_traffic' | 'au_engagement';

interface OhlcCandle {
  index: number;
  startMs: number;
  endMs: number;
  label: string;
  shortLabel: string;
  open: number;
  high: number;
  low: number;
  close: number;
  eventCount: number;
  summary: string;
}

interface MetricDescriptor {
  key: StatTerminalMetricKey;
  label: string;
  shortLabel: string;
  subtitle: string;
  decimals: number;
}

const TIMEFRAMES: StatTerminalTimeframe[] = ['15M', '1H', '24H', '7D'];

const METRICS: MetricDescriptor[] = [
  {
    key: 'platform_index',
    label: 'AUVERSE Index',
    shortLabel: 'Index',
    subtitle: 'Live composite stream of accounts, sign-ins, published AUs, reports & API requests',
    decimals: 1,
  },
  {
    key: 'users_directory',
    label: 'Directory Pulse',
    shortLabel: 'Users',
    subtitle: 'Cumulative accounts across Users, Public Profiles & Sign-In Logs with session spikes',
    decimals: 1,
  },
  {
    key: 'server_traffic',
    label: 'Traffic & Requests',
    shortLabel: 'Traffic',
    subtitle: 'Live Express server requests, page views & recent endpoint hits',
    decimals: 0,
  },
  {
    key: 'au_engagement',
    label: 'Content & Engagement',
    shortLabel: 'AUs',
    subtitle: 'Cumulative published AUs weighted by live views, likes, favorites & comments',
    decimals: 1,
  },
];

function getBucketSpec(tf: StatTerminalTimeframe): { bucketMs: number; count: number } {
  switch (tf) {
    case '15M':
      return { bucketMs: 15 * 60 * 1000, count: 36 };
    case '1H':
      return { bucketMs: 60 * 60 * 1000, count: 36 };
    case '24H':
      return { bucketMs: 24 * 60 * 60 * 1000, count: 28 };
    case '7D':
      return { bucketMs: 7 * 24 * 60 * 60 * 1000, count: 24 };
  }
}

function formatAxisTime(ms: number, tf: StatTerminalTimeframe): string {
  const d = new Date(ms);
  if (tf === '15M' || tf === '1H') {
    const day = d.getDate();
    const mon = d.toLocaleString('en-US', { month: 'short' });
    const hh = String(d.getHours()).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');
    return `${day} ${mon} ${hh}:${mm}`;
  }
  const day = d.getDate();
  const mon = d.toLocaleString('en-US', { month: 'short' });
  return `${day} ${mon}`;
}

function formatSplitPrice(val: number, decimals: number): {
  lead: string;
  focus: string;
  sup: string;
} {
  const safe = Number.isFinite(val) ? val : 0;
  const fixed = decimals > 0 ? safe.toFixed(decimals) : String(Math.round(safe));
  const [intPart, decPart] = fixed.split('.');
  if (intPart.length <= 2) {
    return {
      lead: '',
      focus: intPart,
      sup: decPart ? `.${decPart}` : '',
    };
  }
  const splitIdx = intPart.length - 2;
  return {
    lead: intPart.slice(0, splitIdx),
    focus: intPart.slice(splitIdx),
    sup: decPart ? `.${decPart}` : '',
  };
}

function parseMs(iso: string | undefined | null): number | null {
  if (!iso) return null;
  const ms = Date.parse(iso);
  return Number.isFinite(ms) ? ms : null;
}

interface TimelineStep {
  atMs: number;
  delta: number;
  swingUp?: number;
  swingDown?: number;
  tag: string;
}

export function LiveStatTerminalChart({ ctx }: { ctx: AdminWorkspaceContext }) {
  const [timeframe, setTimeframe] = useState<StatTerminalTimeframe>('1H');
  const [metric, setMetric] = useState<StatTerminalMetricKey>('platform_index');
  const [metricMenuOpen, setMetricMenuOpen] = useState(false);
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const [nowTick, setNowTick] = useState(() => Date.now());
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [canvasWidth, setCanvasWidth] = useState(640);

  // Subtle live clock tick every 15s so the rightmost live candle advances on time boundaries
  useEffect(() => {
    const id = window.setInterval(() => setNowTick(Date.now()), 15000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const updateWidth = () => {
      const next = Math.round(el.getBoundingClientRect().width);
      if (next > 120) setCanvasWidth(next);
    };
    updateWidth();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(updateWidth);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const descriptor = useMemo(
    () => METRICS.find((m) => m.key === metric) || METRICS[0],
    [metric]
  );

  const candles = useMemo<OhlcCandle[]>(() => {
    const { bucketMs, count } = getBucketSpec(timeframe);
    const alignedEnd = Math.ceil(nowTick / bucketMs) * bucketMs;
    const windowStart = alignedEnd - count * bucketMs;

    const steps: TimelineStep[] = [];
    let baseLevel = 0;

    if (metric === 'users_directory') {
      // Every real user adds +1 cumulative level at creation time; logins produce authentic intrabucket activity
      for (const u of ctx.users) {
        const ms = parseMs(u.createdAt) ?? parseMs(u.lastLoginAt) ?? parseMs(u.updatedAt);
        const isRestricted =
          u.status === 'banned' || u.status === 'suspended' || u.status === 'disabled';
        if (ms === null || ms < windowStart) {
          baseLevel += 1;
        } else if (ms <= alignedEnd) {
          steps.push({
            atMs: ms,
            delta: 1,
            swingUp: 0.4,
            swingDown: isRestricted ? 0.4 : 0.1,
            tag: 'new_user',
          });
        }
        const activeMs = parseMs(u.lastActiveAt || u.lastLoginAt);
        if (activeMs !== null && activeMs >= windowStart && activeMs <= alignedEnd) {
          steps.push({
            atMs: activeMs,
            delta: 0,
            swingUp: 0.5,
            swingDown: isRestricted ? 0.45 : 0.15,
            tag: 'session',
          });
        }
      }
      for (const ev of ctx.loginEvents) {
        const ms = parseMs(ev.createdAt);
        if (ms !== null && ms >= windowStart && ms <= alignedEnd) {
          steps.push({
            atMs: ms,
            delta: 0,
            swingUp: ev.emailVerified ? 0.6 : 0.35,
            swingDown: ev.emailVerified ? 0.1 : 0.45,
            tag: 'signin',
          });
        }
      }
    } else if (metric === 'server_traffic') {
      const daily = ctx.serverMetrics?.dailySeries || [];
      const recentPaths = ctx.serverMetrics?.recentPaths || [];
      const liveTotal = ctx.serverMetrics?.totalRequests ?? 0;

      if (timeframe === '24H' || timeframe === '7D') {
        for (const d of daily) {
          const ms = parseMs(`${d.date}T12:00:00.000Z`);
          if (ms === null) continue;
          if (ms < windowStart) {
            baseLevel += d.requests;
          } else if (ms <= alignedEnd) {
            steps.push({
              atMs: ms,
              delta: d.requests,
              swingUp: Math.max(1, d.pageViews * 0.25),
              swingDown: Math.max(0.5, d.aiCalls * 0.4),
              tag: 'daily_traffic',
            });
          }
        }
      } else {
        const recentCount = recentPaths.length;
        baseLevel = Math.max(0, liveTotal - recentCount);
        for (const hit of recentPaths) {
          const ms = parseMs(hit.at);
          const isErr = hit.status >= 400;
          if (ms === null || ms < windowStart) {
            baseLevel += 1;
          } else if (ms <= alignedEnd) {
            steps.push({
              atMs: ms,
              delta: 1,
              swingUp: isErr ? 0.2 : 0.8,
              swingDown: isErr ? 1.2 : 0.2,
              tag: isErr ? 'http_error' : 'http_hit',
            });
          }
        }
      }
    } else if (metric === 'au_engagement') {
      for (const au of ctx.publishedAus) {
        const ms = parseMs(au.createdAt);
        const weight =
          1 +
          (au.likesCount || 0) * 0.4 +
          (au.favoritesCount || 0) * 0.6 +
          (au.repostsCount || 0) * 0.8 +
          (au.commentsCount || 0) * 0.5 +
          (au.viewsCount || 0) * 0.05;
        if (ms === null || ms < windowStart) {
          baseLevel += weight;
        } else if (ms <= alignedEnd) {
          steps.push({
            atMs: ms,
            delta: weight,
            swingUp: Math.max(0.6, (au.likesCount + au.repostsCount) * 0.2),
            swingDown: 0.3,
            tag: 'au_publish',
          });
        }
        const updMs = parseMs(au.updatedAt);
        if (updMs !== null && updMs > (ms ?? 0) && updMs >= windowStart && updMs <= alignedEnd) {
          steps.push({
            atMs: updMs,
            delta: 0,
            swingUp: 0.7,
            swingDown: 0.2,
            tag: 'au_update',
          });
        }
      }
    } else {
      // platform_index: composite weighted score across users, sign-ins, published AUs, audit logs, reports & server requests
      for (const u of ctx.users) {
        const ms = parseMs(u.createdAt) ?? parseMs(u.lastLoginAt);
        const val = u.verifiedCreator ? 12 : 10;
        if (ms === null || ms < windowStart) {
          baseLevel += val;
        } else if (ms <= alignedEnd) {
          steps.push({ atMs: ms, delta: val, swingUp: 2.4, swingDown: 0.8, tag: 'user' });
        }
      }
      for (const ev of ctx.loginEvents) {
        const ms = parseMs(ev.createdAt);
        if (ms === null || ms < windowStart) {
          baseLevel += 1.5;
        } else if (ms <= alignedEnd) {
          steps.push({
            atMs: ms,
            delta: 1.5,
            swingUp: 2.1,
            swingDown: ev.emailVerified ? 0.5 : 1.9,
            tag: 'login',
          });
        }
      }
      for (const au of ctx.publishedAus) {
        const ms = parseMs(au.createdAt);
        const val = 6 + (au.likesCount || 0) * 0.2 + (au.viewsCount || 0) * 0.02;
        if (ms === null || ms < windowStart) {
          baseLevel += val;
        } else if (ms <= alignedEnd) {
          steps.push({ atMs: ms, delta: val, swingUp: 2.5, swingDown: 0.6, tag: 'au' });
        }
      }
      for (const r of ctx.reports) {
        const ms = parseMs(r.createdAt);
        const isResolved = r.status === 'resolved' || r.status === 'rejected';
        const delta = isResolved ? 0.8 : -2.2;
        if (ms === null || ms < windowStart) {
          baseLevel += delta;
        } else if (ms <= alignedEnd) {
          steps.push({
            atMs: ms,
            delta,
            swingUp: isResolved ? 1.4 : 0.4,
            swingDown: isResolved ? 0.4 : 2.8,
            tag: 'report',
          });
        }
      }
      for (const log of ctx.auditLogs) {
        const ms = parseMs(log.createdAt);
        const isPenalty = log.action.includes('ban') || log.action.includes('delete') || log.action.includes('suspend');
        const delta = isPenalty ? -1.4 : 1.1;
        if (ms === null || ms < windowStart) {
          baseLevel += delta;
        } else if (ms <= alignedEnd) {
          steps.push({
            atMs: ms,
            delta,
            swingUp: isPenalty ? 0.5 : 1.8,
            swingDown: isPenalty ? 2.2 : 0.5,
            tag: 'audit',
          });
        }
      }
      for (const hit of ctx.serverMetrics?.recentPaths || []) {
        const ms = parseMs(hit.at);
        const isErr = hit.status >= 400;
        const delta = isErr ? -0.6 : 0.35;
        if (ms === null || ms < windowStart) {
          baseLevel += delta;
        } else if (ms <= alignedEnd) {
          steps.push({
            atMs: ms,
            delta,
            swingUp: isErr ? 0.1 : 0.9,
            swingDown: isErr ? 1.4 : 0.2,
            tag: 'traffic',
          });
        }
      }
    }

    steps.sort((a, b) => a.atMs - b.atMs);

    const out: OhlcCandle[] = [];
    let running = Math.max(0, baseLevel);
    let stepCursor = 0;

    for (let i = 0; i < count; i += 1) {
      const startMs = windowStart + i * bucketMs;
      const endMs = startMs + bucketMs;
      const open = running;
      let high = open;
      let low = open;
      let eventCount = 0;
      const tags = new Set<string>();

      while (stepCursor < steps.length && steps[stepCursor].atMs < endMs) {
        const st = steps[stepCursor];
        stepCursor += 1;
        eventCount += 1;
        tags.add(st.tag);
        const nextVal = Math.max(0, running + st.delta);
        high = Math.max(high, running + (st.swingUp ?? 0), nextVal);
        low = Math.max(0, Math.min(low, running - (st.swingDown ?? 0), nextVal));
        running = nextVal;
      }

      const close = running;
      // Ensure non-zero wick clarity if open===close but activity occurred
      if (high === low && eventCount > 0) {
        high += descriptor.decimals > 0 ? 0.2 : 1;
      }

      out.push({
        index: i,
        startMs,
        endMs,
        label: formatAxisTime(startMs, timeframe),
        shortLabel: new Date(startMs).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        open,
        high,
        low,
        close,
        eventCount,
        summary:
          eventCount > 0
            ? `${eventCount} live event${eventCount === 1 ? '' : 's'} (${Array.from(tags).slice(0, 3).join(', ')})`
            : 'Steady state',
      });
    }

    // Anchor live endpoint cleanly to exact authoritative total for Users / Traffic
    if (out.length > 0 && metric === 'users_directory') {
      const last = out[out.length - 1];
      const exactUsers = ctx.users.length;
      last.close = exactUsers;
      last.high = Math.max(last.high, exactUsers);
      last.low = Math.min(last.low, exactUsers);
    } else if (out.length > 0 && metric === 'server_traffic' && ctx.serverMetrics) {
      const last = out[out.length - 1];
      const exactReq = ctx.serverMetrics.totalRequests;
      last.close = exactReq;
      last.high = Math.max(last.high, exactReq);
      last.low = Math.min(last.low, exactReq);
    }

    return out;
  }, [ctx.auditLogs, ctx.loginEvents, ctx.publishedAus, ctx.reports, ctx.serverMetrics, ctx.users, descriptor.decimals, metric, nowTick, timeframe]);

  const summary = useMemo(() => {
    if (candles.length === 0) {
      return {
        min: 0,
        max: 10,
        live: 0,
        prevClose: 0,
        peak: 0,
        avg: 0,
        bullish: true,
        activeEvents: 0,
      };
    }
    let min = Infinity;
    let max = -Infinity;
    let sumClose = 0;
    let activeEvents = 0;
    for (const c of candles) {
      if (c.low < min) min = c.low;
      if (c.high > max) max = c.high;
      sumClose += c.close;
      activeEvents += c.eventCount;
    }
    const last = candles[candles.length - 1];
    const first = candles[0];
    const prev = candles.length > 1 ? candles[candles.length - 2] : first;
    const span = Math.max(descriptor.decimals > 0 ? 1.5 : 4, max - min);
    const pad = span * 0.14;
    return {
      min: Math.max(0, min - pad),
      max: max + pad,
      live: last.close,
      prevClose: prev.close,
      peak: max,
      avg: sumClose / candles.length,
      bullish: last.close >= first.open,
      activeEvents,
    };
  }, [candles, descriptor.decimals]);

  const activeCandle = hoverIdx !== null && candles[hoverIdx] ? candles[hoverIdx] : null;
  const displayLeftVal = activeCandle ? activeCandle.open : summary.prevClose;
  const displayRightVal = activeCandle ? activeCandle.close : summary.live;
  const isRightBearish = displayRightVal < displayLeftVal;

  const leftFormatted = formatSplitPrice(displayLeftVal, descriptor.decimals);
  const rightFormatted = formatSplitPrice(displayRightVal, descriptor.decimals);

  const cycleTimeframe = (dir: -1 | 1) => {
    const idx = TIMEFRAMES.indexOf(timeframe);
    const nextIdx = (idx + dir + TIMEFRAMES.length) % TIMEFRAMES.length;
    setTimeframe(TIMEFRAMES[nextIdx]);
    setHoverIdx(null);
  };

  // Chart geometry computed dynamically from observed container pixel width
  const svgWidth = Math.max(300, canvasWidth);
  const svgHeight = svgWidth < 460 ? 310 : 370;
  const padLeft = 10;
  const padRight = svgWidth < 460 ? 58 : 70;
  const padTop = 50;
  const padBottom = 26;
  const plotW = Math.max(120, svgWidth - padLeft - padRight);
  const plotH = Math.max(120, svgHeight - padTop - padBottom);

  const yRange = Math.max(0.01, summary.max - summary.min);
  const yOf = (val: number) => padTop + (1 - (val - summary.min) / yRange) * plotH;
  const candleStep = plotW / Math.max(1, candles.length);
  const candleBodyW = Math.max(3, Math.min(11, candleStep * 0.64));

  const yTicks = useMemo(() => {
    const rows = 9;
    const ticks: number[] = [];
    for (let i = 0; i <= rows; i += 1) {
      ticks.push(summary.min + (yRange * i) / rows);
    }
    return ticks;
  }, [summary.min, yRange]);

  const xTickIndices = useMemo(() => {
    const targetTicks = svgWidth < 480 ? 3 : 4;
    if (candles.length <= 1) return [0];
    const indices: number[] = [];
    for (let i = 0; i < targetTicks; i += 1) {
      const idx = Math.round(((candles.length - 1) * (i + 0.3)) / targetTicks);
      if (idx >= 0 && idx < candles.length && !indices.includes(idx)) {
        indices.push(idx);
      }
    }
    return indices;
  }, [candles.length, svgWidth]);

  const handlePointerMove = (clientX: number, rect: DOMRect) => {
    const x = clientX - rect.left - padLeft;
    if (x < 0 || x > plotW) {
      setHoverIdx(null);
      return;
    }
    const idx = Math.min(candles.length - 1, Math.max(0, Math.floor(x / candleStep)));
    setHoverIdx(idx);
  };

  const liveY = yOf(summary.live);
  const peakY = yOf(summary.peak);
  const avgY = yOf(summary.avg);

  const fmtNum = (n: number) =>
    descriptor.decimals > 0 ? n.toFixed(descriptor.decimals) : String(Math.round(n));

  return (
    <div className="rounded-2xl overflow-hidden border border-sky-400/20 bg-[#05080F] shadow-[0_20px_50px_-24px_rgba(2,6,23,0.95)] select-none">
      {/* Top Split Telemetry Header (Trading Terminal Style) */}
      <div className="grid grid-cols-[1fr_auto_1fr] items-stretch border-b border-white/10">
        {/* Left Readout Block */}
        <div
          className={`px-3 sm:px-5 py-2 sm:py-2.5 flex flex-col justify-between transition-colors duration-200 ${
            isRightBearish ? 'bg-[#DF4A38]' : 'bg-[#179B8E]'
          }`}
        >
          <div className="text-[10px] sm:text-[11px] font-bold tracking-wider uppercase text-white/90">
            {activeCandle ? 'OPEN' : 'PREV'}
          </div>
          <div className="font-mono-nums font-bold text-white leading-none flex items-baseline justify-end sm:justify-center gap-0.5 py-0.5">
            {leftFormatted.lead && (
              <span className="text-base sm:text-xl opacity-90">{leftFormatted.lead}</span>
            )}
            <span className="text-2xl sm:text-3xl tracking-tight">{leftFormatted.focus}</span>
            {leftFormatted.sup && (
              <sup className="text-xs sm:text-sm font-bold opacity-95 -top-2">
                {leftFormatted.sup}
              </sup>
            )}
          </div>
        </div>

        {/* Center Timeframe / Step Control */}
        <div className="bg-[#090D16] px-2.5 sm:px-5 py-2 flex items-center justify-center gap-2 sm:gap-5 border-x border-white/10 min-w-[116px] sm:min-w-[164px]">
          <button
            type="button"
            onClick={() => cycleTimeframe(-1)}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-300 hover:text-white hover:bg-white/10 active:scale-95 transition"
            aria-label="Previous timeframe"
            title="Shorter timeframe"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <div className="text-center min-w-[42px]">
            <div className="text-sm sm:text-base font-bold font-mono-nums text-white tracking-wide">
              {timeframe}
            </div>
          </div>
          <button
            type="button"
            onClick={() => cycleTimeframe(1)}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-300 hover:text-white hover:bg-white/10 active:scale-95 transition"
            aria-label="Next timeframe"
            title="Longer timeframe"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {/* Right Live Readout Block */}
        <div
          className={`px-3 sm:px-5 py-2 sm:py-2.5 flex flex-col justify-between transition-colors duration-200 ${
            isRightBearish ? 'bg-[#DF4A38]' : 'bg-[#179B8E]'
          }`}
        >
          <div className="flex items-center justify-between text-[10px] sm:text-[11px] font-bold tracking-wider uppercase text-white/90">
            <span>{activeCandle ? 'CLOSE' : 'LIVE'}</span>
            {ctx.liveConnected && !activeCandle && (
              <span className="inline-flex items-center gap-1 text-[9px] font-mono-nums bg-black/20 px-1.5 py-0.5 rounded">
                <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                SYNC
              </span>
            )}
          </div>
          <div className="font-mono-nums font-bold text-white leading-none flex items-baseline justify-end sm:justify-center gap-0.5 py-0.5">
            {rightFormatted.lead && (
              <span className="text-base sm:text-xl opacity-90">{rightFormatted.lead}</span>
            )}
            <span className="text-2xl sm:text-3xl tracking-tight">{rightFormatted.focus}</span>
            {rightFormatted.sup && (
              <sup className="text-xs sm:text-sm font-bold opacity-95 -top-2">
                {rightFormatted.sup}
              </sup>
            )}
          </div>
        </div>
      </div>

      {/* Interactive Chart Canvas */}
      <div
        ref={containerRef}
        className="relative w-full bg-[#05080F]"
        onMouseLeave={() => setHoverIdx(null)}
      >
        {/* Overlay Header Row (Index Selector + Quick Metric Switcher) */}
        <div className="absolute top-2.5 left-3 right-16 z-20 flex flex-wrap items-start justify-between gap-2 pointer-events-none">
          <div className="pointer-events-auto relative">
            <button
              type="button"
              onClick={() => setMetricMenuOpen((v) => !v)}
              className="inline-flex items-center gap-1 text-xs sm:text-sm font-bold text-sky-400 hover:text-sky-300 transition"
            >
              <span>{descriptor.label}</span>
              <ChevronDown className="w-3.5 h-3.5" />
              <span className="text-slate-200 font-mono-nums ml-1">{timeframe}</span>
            </button>
            <p className="text-[11px] text-slate-400 leading-snug max-w-md mt-0.5 line-clamp-1">
              {activeCandle
                ? `${activeCandle.label} · O ${fmtNum(activeCandle.open)}  H ${fmtNum(activeCandle.high)}  L ${fmtNum(activeCandle.low)}  C ${fmtNum(activeCandle.close)} · ${activeCandle.summary}`
                : descriptor.subtitle}
            </p>

            {metricMenuOpen && (
              <div className="mt-1.5 w-60 rounded-xl bg-[#0B1325]/95 border border-sky-400/25 shadow-2xl p-1.5 backdrop-blur-xl z-30">
                {METRICS.map((m) => (
                  <button
                    key={m.key}
                    type="button"
                    onClick={() => {
                      setMetric(m.key);
                      setMetricMenuOpen(false);
                      setHoverIdx(null);
                    }}
                    className={`w-full text-left px-3 py-2 rounded-lg text-xs transition ${
                      m.key === metric
                        ? 'bg-sky-500/20 text-sky-300 font-bold'
                        : 'text-slate-300 hover:bg-white/5 hover:text-white'
                    }`}
                  >
                    <div>{m.label}</div>
                    <div className="text-[10px] text-slate-400 font-normal truncate">
                      {m.shortLabel} telemetry
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="hidden md:flex items-center gap-1 bg-white/[0.04] border border-white/10 rounded-lg p-0.5 pointer-events-auto">
            {METRICS.map((m) => (
              <button
                key={m.key}
                type="button"
                onClick={() => {
                  setMetric(m.key);
                  setHoverIdx(null);
                }}
                className={`px-2 py-1 rounded-md text-[10px] font-semibold transition whitespace-nowrap ${
                  m.key === metric
                    ? 'bg-sky-500/25 text-sky-300'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {m.shortLabel}
              </button>
            ))}
          </div>
        </div>

        <svg
          width={svgWidth}
          height={svgHeight}
          viewBox={`0 0 ${svgWidth} ${svgHeight}`}
          className="block w-full touch-pan-y cursor-crosshair"
          onMouseMove={(e) => handlePointerMove(e.clientX, e.currentTarget.getBoundingClientRect())}
          onTouchMove={(e) => {
            if (e.touches[0]) {
              handlePointerMove(e.touches[0].clientX, e.currentTarget.getBoundingClientRect());
            }
          }}
        >
          {/* Horizontal Dashed Grid + Right Axis Labels */}
          {yTicks.map((val, idx) => {
            const y = yOf(val);
            return (
              <g key={idx}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={svgWidth - padRight}
                  y2={y}
                  stroke="rgba(148, 163, 184, 0.13)"
                  strokeDasharray="2 4"
                  strokeWidth={1}
                />
                <text
                  x={svgWidth - padRight + 8}
                  y={y + 3.5}
                  fill="#CBD5E1"
                  fontSize={10.5}
                  fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                >
                  {fmtNum(val)}
                </text>
              </g>
            );
          })}

          {/* Vertical Dashed Grid + Bottom X-Axis Timestamps */}
          {xTickIndices.map((idx) => {
            const c = candles[idx];
            if (!c) return null;
            const cx = padLeft + (idx + 0.5) * candleStep;
            return (
              <g key={idx}>
                <line
                  x1={cx}
                  y1={padTop}
                  x2={cx}
                  y2={padTop + plotH}
                  stroke="rgba(148, 163, 184, 0.11)"
                  strokeDasharray="2 4"
                  strokeWidth={1}
                />
                <text
                  x={cx}
                  y={svgHeight - 8}
                  textAnchor="middle"
                  fill="#94A3B8"
                  fontSize={10.5}
                  fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                >
                  {c.label}
                </text>
              </g>
            );
          })}

          {/* Axis Divider Line */}
          <line
            x1={svgWidth - padRight}
            y1={padTop - 4}
            x2={svgWidth - padRight}
            y2={padTop + plotH}
            stroke="rgba(148, 163, 184, 0.18)"
            strokeWidth={1}
          />
          <line
            x1={padLeft}
            y1={padTop + plotH}
            x2={svgWidth - padRight}
            y2={padTop + plotH}
            stroke="rgba(148, 163, 184, 0.18)"
            strokeWidth={1}
          />

          {/* Candlesticks (Wick + Body) */}
          {candles.map((c, idx) => {
            const bullish = c.close >= c.open;
            const color = bullish ? '#26A69A' : '#EF5350';
            const cx = padLeft + (idx + 0.5) * candleStep;
            const yHigh = yOf(c.high);
            const yLow = yOf(c.low);
            const yOpen = yOf(c.open);
            const yClose = yOf(c.close);
            const bodyTop = Math.min(yOpen, yClose);
            const bodyH = Math.max(2, Math.abs(yClose - yOpen));
            const isHovered = hoverIdx === idx;

            return (
              <g key={c.index}>
                {isHovered && (
                  <rect
                    x={padLeft + idx * candleStep}
                    y={padTop}
                    width={candleStep}
                    height={plotH}
                    fill="rgba(56, 189, 248, 0.08)"
                  />
                )}
                {/* High-Low Wick */}
                <line
                  x1={cx}
                  y1={yHigh}
                  x2={cx}
                  y2={yLow}
                  stroke={color}
                  strokeWidth={isHovered ? 2 : 1.35}
                />
                {/* Open-Close Body */}
                <rect
                  x={cx - candleBodyW / 2}
                  y={bodyTop}
                  width={candleBodyW}
                  height={bodyH}
                  fill={color}
                  rx={0.5}
                />
              </g>
            );
          })}

          {/* AVG Reference Dashed Line */}
          <g>
            <line
              x1={padLeft}
              y1={avgY}
              x2={svgWidth - padRight}
              y2={avgY}
              stroke="#94A3B8"
              strokeDasharray="3 3"
              strokeWidth={1}
              opacity={0.55}
            />
            <text
              x={padLeft + 4}
              y={avgY - 4}
              fill="#94A3B8"
              fontSize={10}
              fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
            >
              AVG
            </text>
          </g>

          {/* PEAK Threshold Dashed Line + Boxed Tag */}
          <g>
            <line
              x1={padLeft}
              y1={peakY}
              x2={svgWidth - padRight}
              y2={peakY}
              stroke="#EF5350"
              strokeDasharray="3 3"
              strokeWidth={1}
              opacity={0.85}
            />
            <text
              x={padLeft + 4}
              y={Math.max(padTop + 10, peakY - 4)}
              fill="#EF5350"
              fontSize={10.5}
              fontWeight="700"
              fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
            >
              PEAK
            </text>
            <g
              transform={`translate(${svgWidth - padRight + 2}, ${Math.max(
                padTop,
                Math.min(padTop + plotH - 18, peakY - 9)
              )})`}
            >
              <rect
                x={0}
                y={0}
                width={padRight - 6}
                height={18}
                rx={2}
                fill="#090D16"
                stroke="#EF5350"
                strokeWidth={1}
              />
              <text
                x={(padRight - 6) / 2}
                y={12.5}
                textAnchor="middle"
                fill="#EF5350"
                fontSize={10}
                fontWeight="700"
                fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
              >
                {fmtNum(summary.peak)}
              </text>
            </g>
          </g>

          {/* LIVE Price Dashed Line + Solid Boxed Tag */}
          <g>
            <line
              x1={padLeft}
              y1={liveY}
              x2={svgWidth - padRight}
              y2={liveY}
              stroke={isRightBearish ? '#EF5350' : '#26A69A'}
              strokeDasharray="3 3"
              strokeWidth={1.15}
            />
            <g
              transform={`translate(${svgWidth - padRight + 2}, ${Math.max(
                padTop,
                Math.min(padTop + plotH - 18, liveY - 9)
              )})`}
            >
              <rect
                x={0}
                y={0}
                width={padRight - 6}
                height={18}
                rx={2}
                fill={isRightBearish ? '#EF5350' : '#26A69A'}
              />
              <text
                x={(padRight - 6) / 2}
                y={12.5}
                textAnchor="middle"
                fill="#05080F"
                fontSize={10.5}
                fontWeight="800"
                fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
              >
                {fmtNum(summary.live)}
              </text>
            </g>
          </g>

          {/* Interactive Crosshair */}
          {activeCandle && (
            <g pointerEvents="none">
              <line
                x1={padLeft + (activeCandle.index + 0.5) * candleStep}
                y1={padTop}
                x2={padLeft + (activeCandle.index + 0.5) * candleStep}
                y2={padTop + plotH}
                stroke="rgba(56, 189, 248, 0.55)"
                strokeDasharray="3 3"
              />
              <line
                x1={padLeft}
                y1={yOf(activeCandle.close)}
                x2={svgWidth - padRight}
                y2={yOf(activeCandle.close)}
                stroke="rgba(56, 189, 248, 0.4)"
                strokeDasharray="3 3"
              />
            </g>
          )}
        </svg>
      </div>

      {/* Bottom Terminal Legend Bar */}
      <div className="px-3.5 sm:px-5 py-2.5 border-t border-white/10 bg-[#070B14] flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono-nums text-slate-400">
        <div className="flex flex-wrap items-center gap-3.5">
          <span className="inline-flex items-center gap-1.5 text-slate-300">
            <span className="w-2.5 h-2.5 rounded-[2px] bg-[#26A69A]" />
            Growth / Sign-In
          </span>
          <span className="inline-flex items-center gap-1.5 text-slate-300">
            <span className="w-2.5 h-2.5 rounded-[2px] bg-[#EF5350]" />
            Sanction / Drop
          </span>
          <span>
            Events in window: <strong className="text-white">{summary.activeEvents}</strong>
          </span>
        </div>
        <div className="flex items-center gap-3">
          <span>
            Users: <strong className="text-sky-300">{ctx.users.length}</strong>
          </span>
          <span>
            Logins: <strong className="text-emerald-300">{ctx.loginEvents.length}</strong>
          </span>
          <span>
            AUs: <strong className="text-white">{ctx.publishedAus.length}</strong>
          </span>
        </div>
      </div>
    </div>
  );
}
