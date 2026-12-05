import fs from 'node:fs';
import path from 'node:path';
import express, { type NextFunction, type Request, type Response } from 'express';
import { getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import {
  DEFAULT_ROLE_PERMISSIONS,
  hasPermission,
  isStaffRole,
  type RolePermissionsMatrix,
} from '../types/moderation.ts';
import {
  createRateLimiter,
  csrfOriginGuard,
  getServerMetricsSnapshot,
  recordPageView,
  securityHeadersMiddleware,
  telemetryMiddleware,
} from './securityMiddleware.ts';

const OWNER_EMAILS = new Set([
  'adsmerbaldera@gmail.com',
  'nicogerali6@gmail.com',
  'adsmercodmac@gmail.com',
]);

function loadFirebaseTarget(): { projectId: string; databaseId: string } {
  const fallback = {
    projectId: 'gen-lang-client-0336509549',
    databaseId: 'ai-studio-986ecd14-722f-4cde-85bb-71da21618715',
  };
  try {
    const raw = fs.readFileSync(
      path.resolve(process.cwd(), 'firebase-applet-config.json'),
      'utf8'
    );
    const parsed = JSON.parse(raw) as { projectId?: string; firestoreDatabaseId?: string };
    return {
      projectId: parsed.projectId || fallback.projectId,
      databaseId: parsed.firestoreDatabaseId || fallback.databaseId,
    };
  } catch {
    return fallback;
  }
}

const FIREBASE_TARGET = loadFirebaseTarget();

function getAdminAuth() {
  if (getApps().length === 0) {
    initializeApp({ projectId: FIREBASE_TARGET.projectId });
  }
  return getAuth();
}

type FirestoreValue = {
  stringValue?: string;
  booleanValue?: boolean;
  timestampValue?: string;
  nullValue?: null;
  mapValue?: { fields?: Record<string, FirestoreValue> };
};

function decodeFirestoreFields(fields?: Record<string, FirestoreValue>): Record<string, unknown> {
  if (!fields) return {};
  const out: Record<string, unknown> = {};
  for (const [key, val] of Object.entries(fields)) {
    if ('stringValue' in val) out[key] = val.stringValue;
    else if ('booleanValue' in val) out[key] = val.booleanValue;
    else if ('timestampValue' in val) out[key] = val.timestampValue;
    else if ('nullValue' in val) out[key] = null;
    else if (val.mapValue) out[key] = decodeFirestoreFields(val.mapValue.fields);
  }
  return out;
}

async function fetchFirestoreDocWithToken(
  docPath: string,
  idToken: string
): Promise<Record<string, unknown> | null> {
  const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
    FIREBASE_TARGET.projectId
  )}/databases/${encodeURIComponent(
    FIREBASE_TARGET.databaseId
  )}/documents/${docPath}`;
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${idToken}` },
  });
  if (!res.ok) return null;
  const json = (await res.json()) as { fields?: Record<string, FirestoreValue> };
  return decodeFirestoreFields(json.fields);
}

async function requireAdminMetricsAuth(
  req: Request,
  res: Response,
  next: NextFunction
) {
  const authHeader = req.headers.authorization || '';
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  const idToken = match?.[1]?.trim();
  if (!idToken) {
    return res.status(401).json({ error: 'Authentication required.' });
  }

  try {
    const decoded = await getAdminAuth().verifyIdToken(idToken);
    if (!decoded.uid) {
      return res.status(401).json({ error: 'Invalid authentication token.' });
    }
    if (decoded.email && decoded.email_verified === false) {
      return res.status(403).json({ error: 'Verified email required.' });
    }

    const emailLower = (decoded.email || '').trim().toLowerCase();
    if (OWNER_EMAILS.has(emailLower)) {
      return next();
    }

    const [userDoc, settingsDoc] = await Promise.all([
      fetchFirestoreDocWithToken(`users/${decoded.uid}`, idToken),
      fetchFirestoreDocWithToken('site_settings/global', idToken),
    ]);

    if (!userDoc) {
      return res.status(403).json({ error: 'Admin or staff profile required.' });
    }

    const status = typeof userDoc.status === 'string' ? userDoc.status : 'active';
    const suspendedUntil =
      typeof userDoc.suspendedUntil === 'string' ? Date.parse(userDoc.suspendedUntil) : NaN;
    const isExpiredSuspension =
      (status === 'banned' || status === 'suspended') &&
      Number.isFinite(suspendedUntil) &&
      suspendedUntil <= Date.now();
    if (status !== 'active' && !isExpiredSuspension) {
      return res.status(403).json({ error: 'Account is not in good standing.' });
    }

    const role = typeof userDoc.role === 'string' ? userDoc.role : 'creator';
    if (!isStaffRole(role)) {
      return res.status(403).json({ error: 'Staff access required.' });
    }

    const roleMatrix = (settingsDoc?.rolePermissions as RolePermissionsMatrix | undefined) ??
      DEFAULT_ROLE_PERMISSIONS;
    const customPermissions =
      (userDoc.customPermissions as Record<string, boolean> | undefined) ?? undefined;
    if (!hasPermission(role, 'view_analytics', roleMatrix, customPermissions)) {
      return res.status(403).json({ error: 'Missing view_analytics permission.' });
    }

    return next();
  } catch (err) {
    console.warn('[AdminMetricsAuth] Rejected request:', err instanceof Error ? err.message : err);
    return res.status(401).json({ error: 'Invalid or expired authentication token.' });
  }
}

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

  app.get('/api/admin/metrics', requireAdminMetricsAuth, (_req, res) => {
    res.json(getServerMetricsSnapshot());
  });

  return app;
}

