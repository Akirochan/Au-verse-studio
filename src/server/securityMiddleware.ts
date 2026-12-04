import type { NextFunction, Request, Response } from 'express';

interface RateBucket {
  count: number;
  resetAt: number;
}

const rateBuckets = new Map<string, RateBucket>();

interface ServerMetrics {
  startedAt: number;
  totalRequests: number;
  apiRequests: number;
  aiRequests: number;
  blockedRequests: number;
  pageViews: number;
  dailyTraffic: Record<string, { requests: number; pageViews: number; aiCalls: number }>;
  recentPaths: { path: string; method: string; status: number; at: string }[];
}

const metrics: ServerMetrics = {
  startedAt: Date.now(),
  totalRequests: 0,
  apiRequests: 0,
  aiRequests: 0,
  blockedRequests: 0,
  pageViews: 0,
  dailyTraffic: {},
  recentPaths: [],
};

function todayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

function ensureTodayBucket() {
  const key = todayKey();
  if (!metrics.dailyTraffic[key]) {
    metrics.dailyTraffic[key] = { requests: 0, pageViews: 0, aiCalls: 0 };
  }
  const keys = Object.keys(metrics.dailyTraffic).sort();
  if (keys.length > 30) {
    for (const oldKey of keys.slice(0, keys.length - 30)) {
      delete metrics.dailyTraffic[oldKey];
    }
  }
  return metrics.dailyTraffic[key];
}

export function securityHeadersMiddleware(
  _req: Request,
  res: Response,
  next: NextFunction
) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  res.setHeader(
    'Permissions-Policy',
    'camera=(), microphone=(), geolocation=()'
  );
  next();
}

export function telemetryMiddleware(
  req: Request,
  res: Response,
  next: NextFunction
) {
  metrics.totalRequests += 1;
  const bucket = ensureTodayBucket();
  bucket.requests += 1;

  if (req.path.startsWith('/api/')) {
    metrics.apiRequests += 1;
    if (req.path.startsWith('/api/ai/')) {
      metrics.aiRequests += 1;
      bucket.aiCalls += 1;
    }
  }

  res.on('finish', () => {
    if (req.path.startsWith('/api/')) {
      metrics.recentPaths.unshift({
        path: req.path,
        method: req.method,
        status: res.statusCode,
        at: new Date().toISOString(),
      });
      if (metrics.recentPaths.length > 25) {
        metrics.recentPaths.length = 25;
      }
    }
  });

  next();
}

export function createRateLimiter(options: {
  windowMs: number;
  max: number;
  keyPrefix: string;
}) {
  return (req: Request, res: Response, next: NextFunction) => {
    const ip =
      (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() ||
      req.socket.remoteAddress ||
      'unknown';
    const key = `${options.keyPrefix}:${ip}`;
    const now = Date.now();
    const existing = rateBuckets.get(key);

    if (!existing || existing.resetAt <= now) {
      rateBuckets.set(key, { count: 1, resetAt: now + options.windowMs });
      return next();
    }

    existing.count += 1;
    if (existing.count > options.max) {
      metrics.blockedRequests += 1;
      const retryAfterSec = Math.max(
        1,
        Math.ceil((existing.resetAt - now) / 1000)
      );
      res.setHeader('Retry-After', String(retryAfterSec));
      return res.status(429).json({
        error: `Rate limit exceeded. Please wait ${retryAfterSec}s before trying again.`,
      });
    }

    // Periodic cleanup
    if (rateBuckets.size > 2000) {
      for (const [bucketKey, val] of rateBuckets.entries()) {
        if (val.resetAt <= now) rateBuckets.delete(bucketKey);
      }
    }

    return next();
  };
}

export function csrfOriginGuard(
  req: Request,
  res: Response,
  next: NextFunction
) {
  if (!['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method.toUpperCase())) {
    return next();
  }
  const fetchSite = req.headers['sec-fetch-site'];
  if (fetchSite === 'cross-site') {
    metrics.blockedRequests += 1;
    return res.status(403).json({
      error: 'Cross-site state-changing request blocked by CSRF policy.',
    });
  }
  const origin = req.headers.origin;
  const forwardedHost = (req.headers['x-forwarded-host'] as string)
    ?.split(',')[0]
    ?.trim();
  const rawHost = req.headers.host;
  const allowedHosts = new Set([forwardedHost, rawHost].filter(Boolean));
  if (origin && allowedHosts.size > 0) {
    try {
      const originHost = new URL(origin).host;
      if (!allowedHosts.has(originHost)) {
        metrics.blockedRequests += 1;
        return res.status(403).json({
          error: 'Origin mismatch blocked by CSRF policy.',
        });
      }
    } catch {
      metrics.blockedRequests += 1;
      return res.status(403).json({ error: 'Invalid request origin.' });
    }
  }
  return next();
}

export function recordPageView() {
  metrics.pageViews += 1;
  const bucket = ensureTodayBucket();
  bucket.pageViews += 1;
}

export function getServerMetricsSnapshot() {
  const mem = process.memoryUsage();
  const uptimeSec = Math.floor((Date.now() - metrics.startedAt) / 1000);
  const dailySeries = Object.entries(metrics.dailyTraffic)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, data]) => ({ date, ...data }));

  return {
    status: 'healthy' as const,
    uptimeSec,
    memoryMb: Math.round(mem.rss / (1024 * 1024)),
    heapUsedMb: Math.round(mem.heapUsed / (1024 * 1024)),
    totalRequests: metrics.totalRequests,
    apiRequests: metrics.apiRequests,
    aiRequests: metrics.aiRequests,
    blockedRequests: metrics.blockedRequests,
    pageViews: metrics.pageViews,
    dailySeries,
    recentPaths: metrics.recentPaths.slice(0, 12),
    timestamp: new Date().toISOString(),
  };
}
