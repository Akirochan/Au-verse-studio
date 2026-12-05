import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express, { type NextFunction, type Request, type Response } from 'express';
import { getApp, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth, type Auth } from 'firebase-admin/auth';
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
  const candidatePaths = [
    path.resolve(process.cwd(), 'firebase-applet-config.json'),
    path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../firebase-applet-config.json'),
  ];
  for (const configPath of candidatePaths) {
    try {
      if (!fs.existsSync(configPath)) continue;
      const raw = fs.readFileSync(configPath, 'utf8');
      const parsed = JSON.parse(raw) as { projectId?: string; firestoreDatabaseId?: string };
      return {
        projectId: process.env.FIREBASE_PROJECT_ID?.trim() || parsed.projectId || fallback.projectId,
        databaseId:
          process.env.FIREBASE_DATABASE_ID?.trim() ||
          parsed.firestoreDatabaseId ||
          fallback.databaseId,
      };
    } catch {
      // try next candidate
    }
  }
  return {
    projectId: process.env.FIREBASE_PROJECT_ID?.trim() || fallback.projectId,
    databaseId: process.env.FIREBASE_DATABASE_ID?.trim() || fallback.databaseId,
  };
}

const FIREBASE_TARGET = loadFirebaseTarget();

function getAdminAuth(): Auth {
  const app = getApps().length
    ? getApp()
    : initializeApp({ projectId: FIREBASE_TARGET.projectId });
  return getAuth(app);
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
  const dbId = FIREBASE_TARGET.databaseId || '(default)';
  const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
    FIREBASE_TARGET.projectId
  )}/databases/${encodeURIComponent(dbId)}/documents/${docPath}`;
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${idToken}` },
  });
  if (!res.ok) return null;
  const json = (await res.json()) as { fields?: Record<string, FirestoreValue> };
  return decodeFirestoreFields(json.fields);
}

function createStaffAuthMiddleware(requirement: 'view_analytics' | 'owner_or_admin') {
  return async (req: Request, res: Response, next: NextFunction) => {
    const authHeader = req.headers.authorization || '';
    const match = authHeader.match(/^Bearer\s+(.+)$/i);
    const idToken = match?.[1]?.trim();
    if (!idToken) {
      return res.status(401).json({ error: 'Authentication required.' });
    }

    try {
      const adminAuth = getAdminAuth();
      const decoded = await adminAuth.verifyIdToken(idToken);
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
        requirement === 'view_analytics'
          ? fetchFirestoreDocWithToken('site_settings/global', idToken)
          : Promise.resolve(null),
      ]);

      if (!userDoc) {
        return res.status(403).json({ error: 'Admin or staff profile required.' });
      }

      const status = typeof userDoc.status === 'string' ? userDoc.status : 'active';
      const rawSuspendedUntil = userDoc.suspendedUntil;
      const suspendedUntilMs =
        typeof rawSuspendedUntil === 'string' ? Date.parse(rawSuspendedUntil) : NaN;
      const isExpiredSuspension =
        (status === 'banned' || status === 'suspended') &&
        Number.isFinite(suspendedUntilMs) &&
        suspendedUntilMs <= Date.now();
      if (status !== 'active' && !isExpiredSuspension) {
        return res.status(403).json({ error: 'Account is not in good standing.' });
      }

      const role = typeof userDoc.role === 'string' ? userDoc.role : 'creator';
      if (requirement === 'owner_or_admin') {
        if (role !== 'owner' && role !== 'super_admin' && role !== 'admin') {
          return res.status(403).json({ error: 'Owner or admin access required.' });
        }
        return next();
      }

      if (!isStaffRole(role)) {
        return res.status(403).json({ error: 'Staff access required.' });
      }

      const roleMatrix =
        (settingsDoc?.rolePermissions as RolePermissionsMatrix | undefined) ??
        DEFAULT_ROLE_PERMISSIONS;
      const customPermissions =
        (userDoc.customPermissions as Record<string, boolean> | undefined) ?? undefined;
      if (!hasPermission(role, 'view_analytics', roleMatrix, customPermissions)) {
        return res.status(403).json({ error: 'Missing view_analytics permission.' });
      }

      return next();
    } catch (err) {
      console.warn(
        '[AdminAuth] Rejected request:',
        err instanceof Error ? err.message : err
      );
      return res.status(401).json({ error: 'Invalid or expired authentication token.' });
    }
  };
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

  app.get(
    '/api/admin/metrics',
    createStaffAuthMiddleware('view_analytics'),
    (_req, res) => {
      res.json(getServerMetricsSnapshot());
    }
  );

  app.post(
    '/api/admin/sync-auth-users',
    createStaffAuthMiddleware('owner_or_admin'),
    (_req, res) => {
      return res.status(501).json({
        error:
          'Server-side Firebase Admin user listing is not available on a Google-hosted (Starter Tier) project. Use client-side sync from sign-in logs or upgrade the project to standard Google Cloud.',
      });
    }
  );

  return app;
}
