import express from 'express';
import aiRoutes from './aiRoutes.ts';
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
  const aiLimiter = createRateLimiter({
    windowMs: 60_000,
    max: 25,
    keyPrefix: 'ai',
  });

  app.use('/api', apiLimiter, csrfOriginGuard);
  app.use('/api/ai', aiLimiter, aiRoutes);

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      service: 'auverse-studio',
      aiConfigured: Boolean(
        process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY'
      ),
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
