import express from 'express';
import {
  createRateLimiter,
  csrfOriginGuard,
  getServerMetricsSnapshot,
  recordPageView,
  securityHeadersMiddleware,
  telemetryMiddleware,
} from './securityMiddleware.ts';

export function createApiApp() {
  const app = express();

  app.set('trust proxy', 1);
  app.use(securityHeadersMiddleware);
  app.use(telemetryMiddleware);
  app.use(express.json({ limit: '10mb' }));

  const apiLimiter = createRateLimiter({
    windowMs: 60_000,
    max: 120,
    keyPrefix: 'api',
  });

  app.use('/api', apiLimiter, csrfOriginGuard);

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      service: 'auverse-studio',
    });
  });

  app.post('/api/analytics/pageview', (_req, res) => {
    recordPageView();
    res.json({ ok: true });
  });

  app.get('/api/admin/metrics', (_req, res) => {
    res.json(getServerMetricsSnapshot());
  });

  return app;
}
