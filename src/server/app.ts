import fs from 'node:fs';
import path from 'node:path';
import express, { type NextFunction, type Request, type Response } from 'express';
import { cert, getApps, initializeApp, type ServiceAccount } from 'firebase-admin/app';
import { getAuth, type Auth, type UserRecord } from 'firebase-admin/auth';
import {
  FieldValue,
  getFirestore,
  Timestamp,
  type Firestore,
} from 'firebase-admin/firestore';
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
      projectId: process.env.FIREBASE_PROJECT_ID?.trim() || parsed.projectId || fallback.projectId,
      databaseId:
        process.env.FIREBASE_DATABASE_ID?.trim() ||
        parsed.firestoreDatabaseId ||
        fallback.databaseId,
    };
  } catch {
    return {
      projectId: process.env.FIREBASE_PROJECT_ID?.trim() || fallback.projectId,
      databaseId: process.env.FIREBASE_DATABASE_ID?.trim() || fallback.databaseId,
    };
  }
}

const FIREBASE_TARGET = loadFirebaseTarget();

let cachedHasServiceAccount: boolean | null = null;

function loadServiceAccountFromEnv(): (ServiceAccount & { projectId: string }) | null {
  const rawJson = process.env.FIREBASE_SERVICE_ACCOUNT_JSON?.trim();
  if (rawJson) {
    try {
      const parsed = JSON.parse(rawJson) as Record<string, unknown>;
      const clientEmail =
        typeof parsed.client_email === 'string'
          ? parsed.client_email
          : typeof parsed.clientEmail === 'string'
            ? parsed.clientEmail
            : '';
      const privateKeyRaw =
        typeof parsed.private_key === 'string'
          ? parsed.private_key
          : typeof parsed.privateKey === 'string'
            ? parsed.privateKey
            : '';
      const projectId =
        (typeof parsed.project_id === 'string' && parsed.project_id) ||
        (typeof parsed.projectId === 'string' && parsed.projectId) ||
        FIREBASE_TARGET.projectId;
      if (clientEmail && privateKeyRaw) {
        return {
          projectId,
          clientEmail,
          privateKey: privateKeyRaw.replace(/\\n/g, '\n'),
        };
      }
    } catch (err) {
      console.error(
        '[FirebaseAdmin] Failed parsing FIREBASE_SERVICE_ACCOUNT_JSON:',
        err instanceof Error ? err.message : err
      );
    }
  }

  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL?.trim();
  const privateKeyRaw = process.env.FIREBASE_PRIVATE_KEY?.trim();
  if (clientEmail && privateKeyRaw) {
    const unwrapped =
      (privateKeyRaw.startsWith('"') && privateKeyRaw.endsWith('"')) ||
      (privateKeyRaw.startsWith("'") && privateKeyRaw.endsWith("'"))
        ? privateKeyRaw.slice(1, -1)
        : privateKeyRaw;
    return {
      projectId: process.env.FIREBASE_PROJECT_ID?.trim() || FIREBASE_TARGET.projectId,
      clientEmail,
      privateKey: unwrapped.replace(/\\n/g, '\n'),
    };
  }

  return null;
}

function getAdminServices(): {
  auth: Auth;
  db: Firestore | null;
  hasServiceAccount: boolean;
} {
  const serviceAccount = loadServiceAccountFromEnv();
  if (getApps().length === 0) {
    if (serviceAccount) {
      initializeApp({
        credential: cert(serviceAccount),
        projectId: serviceAccount.projectId || FIREBASE_TARGET.projectId,
      });
      cachedHasServiceAccount = true;
    } else {
      initializeApp({ projectId: FIREBASE_TARGET.projectId });
      cachedHasServiceAccount = false;
    }
  } else if (cachedHasServiceAccount === null) {
    cachedHasServiceAccount = Boolean(serviceAccount);
  }

  const app = getApps()[0];
  const hasServiceAccount = Boolean(cachedHasServiceAccount && serviceAccount);
  const db = hasServiceAccount ? getFirestore(app, FIREBASE_TARGET.databaseId) : null;
  return {
    auth: getAuth(app),
    db,
    hasServiceAccount,
  };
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

function createStaffAuthMiddleware(requirement: 'view_analytics' | 'owner_or_admin') {
  return async (req: Request, res: Response, next: NextFunction) => {
    const authHeader = req.headers.authorization || '';
    const match = authHeader.match(/^Bearer\s+(.+)$/i);
    const idToken = match?.[1]?.trim();
    if (!idToken) {
      return res.status(401).json({ error: 'Authentication required.' });
    }

    try {
      const services = getAdminServices();
      const decoded = await services.auth.verifyIdToken(idToken);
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

      let userDoc: Record<string, unknown> | null = null;
      let settingsDoc: Record<string, unknown> | null = null;

      if (services.db) {
        const [userSnap, settingsSnap] = await Promise.all([
          services.db.collection('users').doc(decoded.uid).get(),
          requirement === 'view_analytics'
            ? services.db.collection('site_settings').doc('global').get()
            : Promise.resolve(null),
        ]);
        userDoc = userSnap.exists ? (userSnap.data() as Record<string, unknown>) : null;
        settingsDoc = settingsSnap?.exists
          ? (settingsSnap.data() as Record<string, unknown>)
          : null;
      } else {
        const [restUser, restSettings] = await Promise.all([
          fetchFirestoreDocWithToken(`users/${decoded.uid}`, idToken),
          requirement === 'view_analytics'
            ? fetchFirestoreDocWithToken('site_settings/global', idToken)
            : Promise.resolve(null),
        ]);
        userDoc = restUser;
        settingsDoc = restSettings;
      }

      if (!userDoc) {
        return res.status(403).json({ error: 'Admin or staff profile required.' });
      }

      const status = typeof userDoc.status === 'string' ? userDoc.status : 'active';
      const rawSuspendedUntil = userDoc.suspendedUntil;
      const suspendedUntilMs =
        rawSuspendedUntil &&
        typeof rawSuspendedUntil === 'object' &&
        'toDate' in rawSuspendedUntil &&
        typeof (rawSuspendedUntil as { toDate: () => Date }).toDate === 'function'
          ? (rawSuspendedUntil as { toDate: () => Date }).toDate().getTime()
          : typeof rawSuspendedUntil === 'string'
            ? Date.parse(rawSuspendedUntil)
            : NaN;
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

function buildUsername(displayName: string, email: string): string {
  const base = (displayName || email.split('@')[0] || 'creator')
    .toLowerCase()
    .replace(/[^a-z0-9_.-]/g, '')
    .slice(0, 28);
  return base || 'au_creator';
}

function buildMissingUserDocument(u: UserRecord): Record<string, unknown> | null {
  const uid = (u.uid || '').trim();
  if (!uid || !/^[a-zA-Z0-9_-]{1,128}$/.test(uid)) return null;
  const email = (
    u.email ||
    u.providerData?.find((p) => p?.email)?.email ||
    ''
  )
    .trim()
    .slice(0, 200);
  if (email.length < 3) return null;

  const displayName =
    (u.displayName || email.split('@')[0] || 'AU Creator').trim().slice(0, 100) || 'AU Creator';
  const username = buildUsername(displayName, email);
  const isGoogle = Boolean(u.providerData?.some((p) => p?.providerId === 'google.com'));
  const authProvider = isGoogle ? 'google' : 'password';

  const createdMs = u.metadata?.creationTime ? Date.parse(u.metadata.creationTime) : NaN;
  const createdAt = Number.isFinite(createdMs)
    ? Timestamp.fromMillis(createdMs)
    : FieldValue.serverTimestamp();

  const lastSignInMs = u.metadata?.lastSignInTime ? Date.parse(u.metadata.lastSignInTime) : NaN;
  const lastLoginAt = Number.isFinite(lastSignInMs)
    ? new Date(lastSignInMs).toISOString()
    : undefined;

  return {
    uid,
    displayName,
    username,
    email,
    ...(u.photoURL ? { photoURL: u.photoURL.slice(0, 2000) } : {}),
    role: 'creator',
    verifiedCreator: false,
    status: 'active',
    authProvider,
    emailVerified: Boolean(u.emailVerified),
    ...(lastLoginAt ? { lastLoginAt, lastActiveAt: lastLoginAt } : {}),
    loginHistory: [],
    createdAt,
    updatedAt: FieldValue.serverTimestamp(),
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
    async (_req, res) => {
      const services = getAdminServices();
      if (!services.hasServiceAccount || !services.db) {
        return res.status(503).json({
          error:
            'Firebase service account credentials are not configured on the server. Add FIREBASE_SERVICE_ACCOUNT_JSON (or FIREBASE_CLIENT_EMAIL and FIREBASE_PRIVATE_KEY) in Vercel Project Settings -> Environment Variables.',
        });
      }

      try {
        let scanned = 0;
        let created = 0;
        let skipped = 0;
        let pageToken: string | undefined;
        const usersCollection = services.db.collection('users');

        do {
          const page = await services.auth.listUsers(1000, pageToken);
          pageToken = page.pageToken;
          scanned += page.users.length;

          const candidates: Array<{ uid: string; data: Record<string, unknown> }> = [];
          for (const authUser of page.users) {
            const payload = buildMissingUserDocument(authUser);
            if (!payload) {
              skipped += 1;
              continue;
            }
            candidates.push({ uid: authUser.uid, data: payload });
          }

          for (let i = 0; i < candidates.length; i += 100) {
            const chunk = candidates.slice(i, i + 100);
            const refs = chunk.map((c) => usersCollection.doc(c.uid));
            const snaps = await services.db.getAll(...refs);

            for (let idx = 0; idx < chunk.length; idx += 1) {
              if (snaps[idx]?.exists) {
                skipped += 1;
                continue;
              }
              try {
                await refs[idx].create(chunk[idx].data);
                created += 1;
              } catch (writeErr: unknown) {
                const code =
                  typeof writeErr === 'object' && writeErr !== null && 'code' in writeErr
                    ? (writeErr as { code?: unknown }).code
                    : undefined;
                if (code === 6 || code === 'ALREADY_EXISTS') {
                  skipped += 1;
                } else {
                  console.error(
                    `[SyncAuthUsers] Failed creating users/${chunk[idx].uid}:`,
                    writeErr
                  );
                  skipped += 1;
                }
              }
            }
          }
        } while (pageToken);

        return res.json({ ok: true, scanned, created, skipped });
      } catch (err) {
        console.error('[SyncAuthUsers] Backfill failed:', err);
        return res.status(500).json({
          error:
            err instanceof Error
              ? err.message
              : 'Failed syncing users from Firebase Authentication.',
        });
      }
    }
  );

  return app;
}


