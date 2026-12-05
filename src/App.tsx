/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  getRedirectResult,
  onAuthStateChanged,
  sendEmailVerification,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  User,
} from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { LogOut, MailCheck, RefreshCw, Scale, ShieldAlert, Wrench } from 'lucide-react';
import { auth, db, googleAuthProvider } from './lib/firebase';
import {
  AnnouncementRecord,
  deleteProjectFromCloud,
  fetchCurrentUserRole,
  getPublishedAuById,
  inferSignInMethod,
  isOwnerEmail,
  isPublishedAuAccessibleViaDirectLink,
  isPublishedAuScheduledFuture,
  listAnnouncements,
  listPublishedAus,
  loadCloudProjects,
  PublishedAuRecord,
  recordSignIn,
  respondToRoleInvite,
  saveProjectToCloud,
  UserRole,
  UserSyncResult,
} from './lib/firestoreSync';
import {
  DEFAULT_WEBSITE_SETTINGS,
  getPublicProfile,
  getWebsiteSettings,
  liftExpiredBansForUser,
  listFollowing,
  listMyNotifications,
  listPublicProfiles,
  reconcileAnnouncementNotificationsForUser,
} from './lib/moderationSync';
import { startActiveTimeTracker } from './lib/leaderboardSync';
import { useStudioStore } from './store/useStudioStore';
import {
  AccountStatus,
  formatRoleLabel,
  isStaffRole,
  PublicProfileRecord,
  UserNotificationRecord,
  WebsiteSettingsRecord,
} from './types/moderation';
import { AnnouncementBanner } from './components/AnnouncementBanner';
import { DashboardView } from './components/DashboardView';
import { StudioWorkspace } from './components/StudioWorkspace';
import { AdminConsoleView } from './components/admin/AdminConsoleView';
import { LoginPage, mapAuthError } from './components/LoginPage';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ToastStack } from './components/ToastStack';
import { BottomNav } from './components/BottomNav';
import { BrandLogo } from './components/BrandLogo';
import { SupportModal } from './components/modals/SupportModal';
import { PublishAuModal } from './components/modals/PublishAuModal';
import { OnlineAuReaderModal } from './components/modals/OnlineAuReaderModal';
import { ProfileModal } from './components/modals/ProfileModal';
import { NotificationsModal } from './components/modals/NotificationsModal';
import { PrivacySettingsModal } from './components/modals/PrivacySettingsModal';
import { ReportModal } from './components/modals/ReportModal';
import { AppealsSafetyModal } from './components/modals/AppealsSafetyModal';
import { TransparencyModal } from './components/modals/TransparencyModal';
import { ProfileEffectsOverlay } from './components/ProfileEffectsOverlay';

const SESSION_START_KEY = 'auverse_session_start_v1';

export default function App() {
  const {
    viewMode,
    setViewMode,
    hydrateFromStorage,
    setUserUid,
    mergeCloudProjects,
    projects,
    activeProjectId,
    dirtyProjectIds,
    pendingDeleteProjectIds,
    setSaveStatus,
    clearProjectDirty,
    clearPendingDeleteProject,
    pushToast,
    setSupportModalOpen,
    setPublishModalOpen,
    setProfileModalOpen,
    setViewingProfileUid,
    setNotificationsModalOpen,
    setPrivacyModalOpen,
    setAppealsModalOpen,
    setTransparencyModalOpen,
    setReportModalTarget,
    isProfileModalOpen,
    hideAllProfileEffects,
  } = useStudioStore();

  const inFlightSavesRef = useRef<Map<string, Promise<void>>>(new Map());
  const inFlightDeletesRef = useRef<Set<string>>(new Set());

  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authRedirectError, setAuthRedirectError] = useState('');
  const [, setVerifyTick] = useState(0);
  const [userRole, setUserRole] = useState<UserRole>('creator');
  const [accountStatus, setAccountStatus] = useState<AccountStatus>('active');
  const [publishingRestricted, setPublishingRestricted] = useState(false);
  const [commentingRestricted, setCommentingRestricted] = useState(false);
  const [banReason, setBanReason] = useState<string | null>(null);
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(false);

  const [announcements, setAnnouncements] = useState<AnnouncementRecord[]>([]);
  const [publishedAus, setPublishedAus] = useState<PublishedAuRecord[]>([]);
  const [publicProfiles, setPublicProfiles] = useState<Record<string, PublicProfileRecord>>({});
  const [websiteSettings, setWebsiteSettings] =
    useState<WebsiteSettingsRecord>(DEFAULT_WEBSITE_SETTINGS);
  const [myNotifications, setMyNotifications] = useState<UserNotificationRecord[]>([]);
  const [myFollowingIds, setMyFollowingIds] = useState<Set<string>>(() => new Set());
  const [followingLoaded, setFollowingLoaded] = useState(false);
  const [profilesLoaded, setProfilesLoaded] = useState(false);
  const [readingAu, setReadingAu] = useState<PublishedAuRecord | null>(null);
  const [checkingVerify, setCheckingVerify] = useState(false);
  const [deepLinkChecked, setDeepLinkChecked] = useState(false);

  const effectiveEmail =
    authUser?.email || authUser?.providerData?.find((p) => p?.email)?.email || null;
  const effectiveRole: UserRole =
    authUser?.emailVerified && isOwnerEmail(effectiveEmail) ? 'owner' : userRole;
  const isStaff = isStaffRole(effectiveRole);

  const myProfile = authUser ? publicProfiles[authUser.uid] || null : null;

  const unreadNotificationsCount = useMemo(
    () => myNotifications.filter((n) => !n.read && !n.archived).length,
    [myNotifications]
  );

  // Record anonymized pageview telemetry on initial mount
  useEffect(() => {
    fetch('/api/analytics/pageview', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ path: window.location.pathname }),
    }).catch(() => undefined);
  }, []);

  const refreshPublicProfiles = useCallback(async () => {
    try {
      const list = await listPublicProfiles();
      const map: Record<string, PublicProfileRecord> = {};
      for (const p of list) {
        map[p.uid] = p;
      }
      setPublicProfiles(map);
    } catch {
      // Ignore transient error
    }
  }, []);

  const refreshMyFollowing = useCallback(async () => {
    if (!authUser) return;
    try {
      const list = await listFollowing(authUser.uid);
      setMyFollowingIds(new Set(list.map((f) => f.uid)));
    } catch {
      // Ignore transient refresh error
    } finally {
      setFollowingLoaded(true);
    }
  }, [authUser]);

  const handleProfileSaved = useCallback(
    async (updatedProfile?: PublicProfileRecord | null) => {
      if (updatedProfile?.uid) {
        setPublicProfiles((prev) => ({
          ...prev,
          [updatedProfile.uid]: updatedProfile,
        }));
      }
      if (authUser?.uid) {
        getDoc(doc(db, 'users', authUser.uid))
          .then((snap) => {
            if (snap.exists()) {
              setTwoFactorEnabled(Boolean(snap.data().twoFactorEnabled));
            }
          })
          .catch(() => undefined);
      }
      await Promise.all([
        refreshPublicProfiles(),
        refreshMyFollowing(),
        listPublishedAus({ uid: authUser?.uid, isStaff })
          .then((latest) => setPublishedAus(latest))
          .catch(() => undefined),
      ]);
    },
    [authUser?.uid, isStaff, refreshMyFollowing, refreshPublicProfiles]
  );

  const reloadNotifications = useCallback(async () => {
    if (!authUser) return;
    try {
      const [latestNotifs, latestAnns] = await Promise.all([
        listMyNotifications(authUser.uid),
        listAnnouncements().catch(() => announcements),
      ]);
      const reconciled = await reconcileAnnouncementNotificationsForUser({
        uid: authUser.uid,
        role: effectiveRole,
        verifiedCreator: publicProfiles[authUser.uid]?.verifiedCreator,
        announcements: latestAnns,
        existingNotifications: latestNotifs,
      });
      setMyNotifications(reconciled);
    } catch {
      // Ignore refresh error
    }
  }, [announcements, authUser, effectiveRole, publicProfiles]);

  const reloadAnnouncements = useCallback(async () => {
    try {
      const latest = await listAnnouncements();
      setAnnouncements(latest);
      if (authUser?.emailVerified) {
        const currentNotifs = await listMyNotifications(authUser.uid).catch(() => myNotifications);
        const reconciled = await reconcileAnnouncementNotificationsForUser({
          uid: authUser.uid,
          role: effectiveRole,
          verifiedCreator: publicProfiles[authUser.uid]?.verifiedCreator,
          announcements: latest,
          existingNotifications: currentNotifs,
        });
        setMyNotifications(reconciled);
      }
    } catch {
      // Ignore refresh error
    }
  }, [authUser, effectiveRole, myNotifications, publicProfiles]);

  const reloadPublishedAus = useCallback(async () => {
    try {
      const latest = await listPublishedAus({
        uid: authUser?.uid,
        isStaff,
      });
      setPublishedAus(latest);
    } catch {
      // Ignore refresh error
    }
  }, [authUser?.uid, isStaff]);

  const handleRespondRoleInvite = useCallback(
    async (notif: UserNotificationRecord, decision: 'accept' | 'decline') => {
      if (!authUser) return;
      try {
        const res = await respondToRoleInvite({
          notificationId: notif.id,
          uid: authUser.uid,
          email: authUser.email || notif.inviteEmail || '',
          displayName: myProfile?.displayName || authUser.displayName || authUser.email || 'Creator',
          decision,
          invitedRole: notif.invitedRole,
          actorId: notif.actorId,
        });
        setMyNotifications((prev) =>
          prev.map((n) =>
            n.id === notif.id ||
            (n.type === 'role_invite' && (n.inviteStatus ?? 'pending') === 'pending')
              ? { ...n, inviteStatus: res.status, read: true }
              : n
          )
        );
        if (res.status === 'accepted' && res.role) {
          setUserRole(res.role);
          await Promise.all([
            refreshPublicProfiles(),
            reloadPublishedAus(),
            reloadNotifications(),
          ]);
          pushToast({
            type: 'success',
            title: `Accepted ${formatRoleLabel(res.role)} role`,
            message: 'Your new role and permissions are now active.',
          });
        } else {
          await reloadNotifications();
          pushToast({
            type: 'info',
            title: 'Role invitation declined',
          });
        }
      } catch (err) {
        pushToast({
          type: 'error',
          title: 'Could not process invite',
          message: err instanceof Error ? err.message : 'Please try again.',
        });
      }
    },
    [authUser, myProfile?.displayName, pushToast, refreshPublicProfiles, reloadNotifications, reloadPublishedAus]
  );

  const reloadWebsiteSettings = useCallback(async () => {
    try {
      const settings = await getWebsiteSettings();
      setWebsiteSettings(settings);
    } catch {
      // Ignore refresh error
    }
  }, []);

  const hydrateVerifiedUser = useCallback(
    async (user: User, preSyncedResult?: UserSyncResult) => {
      const userEmail =
        user.email || user.providerData?.find((p) => p?.email)?.email || null;
      if (isOwnerEmail(userEmail)) {
        setUserRole('owner');
      }
      try {
        setSaveStatus('syncing');
        const syncRes =
          preSyncedResult ??
          (await recordSignIn(user, inferSignInMethod(user), {
            source: 'auth_state',
            onWarning: (msg) =>
              pushToast({
                type: 'warning',
                title: 'Sign-in record warning',
                message: msg,
              }),
          }).catch((err) => {
            console.error('User profile sync error:', err);
            return undefined;
          }));

        // Track session start timestamp to enforce staff Force-Logout
        const existingSessionStart = sessionStorage.getItem(SESSION_START_KEY);
        if (!existingSessionStart) {
          sessionStorage.setItem(SESSION_START_KEY, new Date().toISOString());
        } else if (
          syncRes?.forceLogoutAt &&
          new Date(syncRes.forceLogoutAt).getTime() > new Date(existingSessionStart).getTime()
        ) {
          sessionStorage.removeItem(SESSION_START_KEY);
          await signOut(auth);
          pushToast({
            type: 'warning',
            title: 'Session ended by administrator',
            message: 'Please sign in again to continue.',
          });
          return;
        }

        if (syncRes?.status) {
          setAccountStatus(syncRes.status);
        }
        setPublishingRestricted(Boolean(syncRes?.publishingRestricted));
        setCommentingRestricted(Boolean(syncRes?.commentingRestricted));
        setBanReason(syncRes?.banReason || null);
        if (
          syncRes &&
          (syncRes.status !== 'active' || syncRes.publishingRestricted || syncRes.commentingRestricted) &&
          syncRes.suspendedUntil &&
          new Date(syncRes.suspendedUntil).getTime() <= Date.now()
        ) {
          const lifted = await liftExpiredBansForUser(user.uid);
          if (lifted) {
            setAccountStatus('active');
            setPublishingRestricted(false);
            setCommentingRestricted(false);
            setBanReason(null);
          }
        }

        const resolvedStaffHint =
          isOwnerEmail(userEmail) || isStaffRole(syncRes?.role);
        const [
          role,
          cloudProjects,
          annList,
          pubList,
          profilesList,
          settings,
          notifs,
          followingList,
          userDocSnap,
        ] = await Promise.all([
          fetchCurrentUserRole(user.uid, userEmail).catch(
            () => (isOwnerEmail(userEmail) ? 'owner' : 'creator') as UserRole
          ),
          loadCloudProjects(user.uid).catch(() => []),
          listAnnouncements().catch(() => [] as AnnouncementRecord[]),
          listPublishedAus({ uid: user.uid, isStaff: resolvedStaffHint }).catch(
            () => [] as PublishedAuRecord[]
          ),
          listPublicProfiles().catch(() => [] as PublicProfileRecord[]),
          getWebsiteSettings().catch(() => DEFAULT_WEBSITE_SETTINGS),
          listMyNotifications(user.uid).catch(() => [] as UserNotificationRecord[]),
          listFollowing(user.uid).catch(() => []),
          getDoc(doc(db, 'users', user.uid)).catch(() => null),
        ]);

        const resolvedFinalRole: UserRole = isOwnerEmail(userEmail) ? 'owner' : role;
        setUserRole(resolvedFinalRole);
        if (userDocSnap && userDocSnap.exists()) {
          const d = userDocSnap.data();
          const expMs =
            typeof d.suspendedUntil?.toDate === 'function'
              ? d.suspendedUntil.toDate().getTime()
              : typeof d.suspendedUntil === 'string'
                ? new Date(d.suspendedUntil).getTime()
                : NaN;
          const isExpired = Number.isFinite(expMs) && expMs <= Date.now();
          if (isExpired && (d.status !== 'active' || d.publishingRestricted || d.commentingRestricted)) {
            await liftExpiredBansForUser(user.uid);
            setAccountStatus('active');
            setPublishingRestricted(false);
            setCommentingRestricted(false);
            setBanReason(null);
          } else {
            if (typeof d.status === 'string') {
              setAccountStatus(d.status as AccountStatus);
            }
            setPublishingRestricted(Boolean(d.publishingRestricted));
            setCommentingRestricted(Boolean(d.commentingRestricted));
            setBanReason(typeof d.banReason === 'string' ? d.banReason : null);
          }
          setTwoFactorEnabled(Boolean(d.twoFactorEnabled));
        }

        mergeCloudProjects(cloudProjects);
        setAnnouncements(annList);
        setPublishedAus(pubList);
        const profileMap: Record<string, PublicProfileRecord> = {};
        for (const p of profilesList) {
          profileMap[p.uid] = p;
        }
        setPublicProfiles(profileMap);
        setProfilesLoaded(true);
        setMyFollowingIds(new Set(followingList.map((f) => f.uid)));
        setFollowingLoaded(true);
        const myPref = profileMap[user.uid]?.themePreference;
        if (myPref === 'dark' || myPref === 'light') {
          useStudioStore.getState().setUiTheme(myPref);
        } else if (myPref === 'system' && typeof window !== 'undefined') {
          const prefersDark = window.matchMedia?.('(prefers-color-scheme: dark)').matches;
          useStudioStore.getState().setUiTheme(prefersDark ? 'dark' : 'light');
        }
        setWebsiteSettings(settings);
        const reconciledNotifs = await reconcileAnnouncementNotificationsForUser({
          uid: user.uid,
          role: resolvedFinalRole,
          verifiedCreator: Boolean(profileMap[user.uid]?.verifiedCreator),
          announcements: annList,
          existingNotifications: notifs,
        }).catch(() => notifs);
        setMyNotifications(reconciledNotifs);
        setSaveStatus('saved');
      } catch (err) {
        console.error('Cloud hydration error:', err);
        setSaveStatus('saved');
      }
    },
    [mergeCloudProjects, pushToast, setSaveStatus]
  );

  useEffect(() => {
    hydrateFromStorage();
    getRedirectResult(auth)
      .then(async (cred) => {
        if (cred?.user) {
          await recordSignIn(cred.user, 'google', {
            source: 'auth_action',
            onWarning: (msg) =>
              pushToast({
                type: 'warning',
                title: 'Sign-in record warning',
                message: msg,
              }),
          });
        }
      })
      .catch((err) => {
        if (err) {
          setAuthRedirectError(mapAuthError(err));
        }
      });
    const unsub = onAuthStateChanged(auth, async (user) => {
      setAuthUser(user);
      setAuthLoading(false);
      setUserUid(user ? user.uid : null);

      if (!user) {
        sessionStorage.removeItem(SESSION_START_KEY);
        setUserRole('creator');
        setAccountStatus('active');
        setPublishingRestricted(false);
        setCommentingRestricted(false);
        setBanReason(null);
        setAnnouncements([]);
        setPublishedAus([]);
        setPublicProfiles({});
        setMyNotifications([]);
        setMyFollowingIds(new Set());
        setFollowingLoaded(false);
        setProfilesLoaded(false);
        setReadingAu(null);
        setDeepLinkChecked(false);
        return;
      }

      const syncRes = await recordSignIn(user, inferSignInMethod(user), {
        source: 'auth_state',
        onWarning: (msg) =>
          pushToast({
            type: 'warning',
            title: 'Sign-in record warning',
            message: msg,
          }),
      });

      if (!user.emailVerified) {
        setUserRole('creator');
        setSaveStatus('offline');
        return;
      }

      await hydrateVerifiedUser(user, syncRes);
    });
    return () => unsub();
  }, [hydrateFromStorage, hydrateVerifiedUser, pushToast, setUserUid, setSaveStatus]);

  const canViewAuthorWorks = useCallback(
    (authorId: string, authorProfileOverride?: PublicProfileRecord | null): boolean => {
      if (!authUser) return false;
      if (authorId === authUser.uid || isStaff) return true;
      const authorProfile = authorProfileOverride ?? publicProfiles[authorId];
      if (authorProfile?.privacy?.profileVisibility !== 'private') return true;
      return myFollowingIds.has(authorId);
    },
    [authUser, isStaff, myFollowingIds, publicProfiles]
  );

  const visiblePublishedAus = useMemo(() => {
    if (!authUser) return [];
    if (!followingLoaded || !profilesLoaded) {
      return isStaff
        ? publishedAus
        : publishedAus.filter((au) => au.authorId === authUser.uid);
    }
    return publishedAus.filter((au) => canViewAuthorWorks(au.authorId));
  }, [authUser, canViewAuthorWorks, followingLoaded, isStaff, profilesLoaded, publishedAus]);

  // Handle ?au=<publishId> and ?profile=<uid> shareable URL deep links
  useEffect(() => {
    if (
      !authUser ||
      !authUser.emailVerified ||
      !followingLoaded ||
      !profilesLoaded ||
      deepLinkChecked
    ) {
      return;
    }
    setDeepLinkChecked(true);
    const params = new URLSearchParams(window.location.search);
    const auParam = params.get('au');
    const profileParam = params.get('profile');

    if (profileParam && !auParam) {
      const existingProfile = publicProfiles[profileParam];
      if (existingProfile || profileParam === authUser.uid) {
        setViewingProfileUid(profileParam);
        setProfileModalOpen(true);
      } else {
        getPublicProfile(profileParam)
          .then((fetched) => {
            if (!fetched) {
              pushToast({ type: 'warning', title: 'Creator profile not found' });
              return;
            }
            setPublicProfiles((prev) => ({ ...prev, [profileParam]: fetched }));
            setViewingProfileUid(profileParam);
            setProfileModalOpen(true);
          })
          .catch(() => {
            pushToast({ type: 'warning', title: 'Creator profile unavailable' });
          });
      }
      return;
    }

    if (!auParam) return;
    getPublishedAuById(auParam)
      .then(async (found) => {
        if (!found) {
          pushToast({
            type: 'warning',
            title: 'Shared AU not found or private',
          });
          return;
        }
        const authorProfile =
          publicProfiles[found.authorId] ??
          (await getPublicProfile(found.authorId).catch(() => null));
        if (authorProfile) {
          setPublicProfiles((prev) =>
            prev[found.authorId] ? prev : { ...prev, [found.authorId]: authorProfile }
          );
        }
        if (!isPublishedAuAccessibleViaDirectLink(found, authUser.uid, isStaff)) {
          if (isPublishedAuScheduledFuture(found) && found.scheduledPublishAt) {
            pushToast({
              type: 'warning',
              title: 'This AU is scheduled for later',
              message: `Opens ${new Date(found.scheduledPublishAt).toLocaleString()}.`,
            });
          } else {
            pushToast({
              type: 'warning',
              title: 'This AU is private or unavailable',
            });
          }
          return;
        }
        if (!canViewAuthorWorks(found.authorId, authorProfile)) {
          pushToast({
            type: 'warning',
            title: 'This AU is private',
            message: 'Follow the creator and wait for approval to read their AUs.',
          });
          return;
        }
        setReadingAu(found);
      })
      .catch(() => undefined);
  }, [
    authUser,
    canViewAuthorWorks,
    deepLinkChecked,
    followingLoaded,
    isStaff,
    profilesLoaded,
    publicProfiles,
    pushToast,
    setProfileModalOpen,
    setViewingProfileUid,
  ]);

  // Close an open AU if access is revoked (e.g., unfollowing a private author),
  // but never reject while the following list or profiles are still loading.
  useEffect(() => {
    if (!readingAu || !authUser || !followingLoaded || !profilesLoaded) return;
    if (!canViewAuthorWorks(readingAu.authorId)) {
      setReadingAu(null);
      pushToast({
        type: 'warning',
        title: 'This account is private',
        message: 'Only approved followers can view this AU.',
      });
    }
  }, [authUser, canViewAuthorWorks, followingLoaded, profilesLoaded, pushToast, readingAu]);

  // Periodic check for Force-Logout & fresh notifications
  useEffect(() => {
    if (!authUser || !authUser.emailVerified) return;
    const timer = window.setInterval(async () => {
      try {
        const snap = await getDoc(doc(db, 'users', authUser.uid));
        if (!snap.exists()) return;
        const data = snap.data();
        const sessionStart = sessionStorage.getItem(SESSION_START_KEY);
        if (
          typeof data.forceLogoutAt === 'string' &&
          sessionStart &&
          new Date(data.forceLogoutAt).getTime() > new Date(sessionStart).getTime()
        ) {
          sessionStorage.removeItem(SESSION_START_KEY);
          await signOut(auth);
          pushToast({
            type: 'warning',
            title: 'Session terminated by administrator',
            message: 'Please sign in again.',
          });
          return;
        }
        const expMs =
          typeof data.suspendedUntil?.toDate === 'function'
            ? data.suspendedUntil.toDate().getTime()
            : typeof data.suspendedUntil === 'string'
              ? new Date(data.suspendedUntil).getTime()
              : NaN;
        const isExpired = Number.isFinite(expMs) && expMs <= Date.now();
        if (
          isExpired &&
          (data.status !== 'active' || data.publishingRestricted || data.commentingRestricted)
        ) {
          const lifted = await liftExpiredBansForUser(authUser.uid);
          if (lifted) {
            setAccountStatus('active');
            setPublishingRestricted(false);
            setCommentingRestricted(false);
            setBanReason(null);
            return;
          }
        }
        if (typeof data.status === 'string') {
          setAccountStatus(data.status as AccountStatus);
        }
        setPublishingRestricted(Boolean(data.publishingRestricted));
        setCommentingRestricted(Boolean(data.commentingRestricted));
        setBanReason(typeof data.banReason === 'string' ? data.banReason : null);
        await reloadNotifications();
      } catch {
        // Ignore transient offline error
      }
    }, 30000);
    return () => clearInterval(timer);
  }, [authUser, pushToast, reloadNotifications]);

  const flushDirtyProjects = useCallback(async () => {
    if (!authUser || !authUser.emailVerified || accountStatus !== 'active') return;
    const state = useStudioStore.getState();
    const idsToSave = [...state.dirtyProjectIds];
    if (idsToSave.length === 0) {
      if (state.pendingDeleteProjectIds.length === 0) {
        setSaveStatus('saved');
      }
      return;
    }

    setSaveStatus('saving');
    let hadError = false;

    await Promise.all(
      idsToSave.map(async (projectId) => {
        const existingFlight = inFlightSavesRef.current.get(projectId);
        if (existingFlight) {
          await existingFlight.catch(() => undefined);
        }
        const latestState = useStudioStore.getState();
        if (!latestState.dirtyProjectIds.includes(projectId)) return;
        const proj = latestState.projects.find((p) => p.id === projectId);
        if (!proj) return;
        const snapshotUpdatedAt = proj.updatedAt;

        const savePromise = (async () => {
          await saveProjectToCloud(authUser.uid, proj);
          clearProjectDirty(proj.id, snapshotUpdatedAt);
        })();

        inFlightSavesRef.current.set(projectId, savePromise);
        try {
          await savePromise;
        } catch {
          hadError = true;
        } finally {
          if (inFlightSavesRef.current.get(projectId) === savePromise) {
            inFlightSavesRef.current.delete(projectId);
          }
        }
      })
    );

    const remainingDirty = useStudioStore.getState().dirtyProjectIds;
    if (hadError) {
      setSaveStatus('offline');
    } else if (remainingDirty.length === 0) {
      setSaveStatus('saved');
    } else {
      // Another edit happened while saving; schedule follow-up flush
      setSaveStatus('saving');
    }
  }, [accountStatus, authUser, clearProjectDirty, setSaveStatus]);

  const flushPendingDeletes = useCallback(async () => {
    if (!authUser || !authUser.emailVerified || accountStatus !== 'active') return;
    const ids = [...useStudioStore.getState().pendingDeleteProjectIds];
    if (ids.length === 0) return;

    await Promise.all(
      ids.map(async (projectId) => {
        if (inFlightDeletesRef.current.has(projectId)) return;
        inFlightDeletesRef.current.add(projectId);
        try {
          await deleteProjectFromCloud(authUser.uid, projectId);
          clearPendingDeleteProject(projectId);
        } catch {
          // Will retry on next online/hydration cycle
        } finally {
          inFlightDeletesRef.current.delete(projectId);
        }
      })
    );
  }, [accountStatus, authUser, clearPendingDeleteProject]);

  // Debounced multi-project autosave when dirty projects change (never cancelled by switching projects)
  useEffect(() => {
    if (!authUser || !authUser.emailVerified || accountStatus !== 'active') return;
    if (dirtyProjectIds.length === 0) return;
    setSaveStatus('saving');
    const timer = window.setTimeout(() => {
      flushDirtyProjects().catch(() => undefined);
    }, 1500);
    return () => window.clearTimeout(timer);
  }, [accountStatus, authUser, dirtyProjectIds, flushDirtyProjects, setSaveStatus]);

  // Flush dirty projects immediately on project switch or view mode change
  useEffect(() => {
    if (!authUser || !authUser.emailVerified || accountStatus !== 'active') return;
    if (useStudioStore.getState().dirtyProjectIds.length > 0) {
      flushDirtyProjects().catch(() => undefined);
    }
  }, [activeProjectId, viewMode, accountStatus, authUser, flushDirtyProjects]);

  // Process pending cloud deletions & retry sync on reconnect
  useEffect(() => {
    if (!authUser || !authUser.emailVerified || accountStatus !== 'active') return;
    if (pendingDeleteProjectIds.length > 0) {
      flushPendingDeletes().catch(() => undefined);
    }
  }, [accountStatus, authUser, pendingDeleteProjectIds, flushPendingDeletes]);

  // Flush on page hide / tab background / reconnect & warn if changes are unsaved on unload
  useEffect(() => {
    if (!authUser || !authUser.emailVerified || accountStatus !== 'active') return;

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        flushDirtyProjects().catch(() => undefined);
        flushPendingDeletes().catch(() => undefined);
      }
    };
    const handlePageHide = () => {
      flushDirtyProjects().catch(() => undefined);
      flushPendingDeletes().catch(() => undefined);
    };
    const handleOnline = () => {
      flushDirtyProjects().catch(() => undefined);
      flushPendingDeletes().catch(() => undefined);
    };
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      const s = useStudioStore.getState();
      if (
        s.dirtyProjectIds.length > 0 ||
        s.pendingDeleteProjectIds.length > 0 ||
        s.saveStatus === 'saving' ||
        s.saveStatus === 'syncing' ||
        inFlightSavesRef.current.size > 0
      ) {
        e.preventDefault();
        e.returnValue = '';
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('pagehide', handlePageHide);
    window.addEventListener('online', handleOnline);
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('pagehide', handlePageHide);
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [accountStatus, authUser, flushDirtyProjects, flushPendingDeletes]);

  // Real active screen/writing/reading time tracker with idle cutoff
  useEffect(() => {
    if (!authUser || !authUser.emailVerified || accountStatus !== 'active') return;
    return startActiveTimeTracker({
      uid: authUser.uid,
      getContext: () => {
        const s = useStudioStore.getState();
        return {
          isWriting: s.viewMode === 'editor',
          isReading: s.isReadingAu,
        };
      },
    });
  }, [authUser, accountStatus]);

  const handleSignOut = async () => {
    try {
      if (authUser?.emailVerified && accountStatus === 'active') {
        await Promise.all([
          flushDirtyProjects().catch(() => undefined),
          flushPendingDeletes().catch(() => undefined),
        ]);
      }
      sessionStorage.removeItem(SESSION_START_KEY);
      await signOut(auth);
      setViewMode('dashboard');
      setUserRole('creator');
      setAccountStatus('active');
      setPublishingRestricted(false);
      setCommentingRestricted(false);
      setBanReason(null);
      setSaveStatus('saved');
      setSupportModalOpen(false);
      setPublishModalOpen(false);
      setProfileModalOpen(false);
      setNotificationsModalOpen(false);
      setPrivacyModalOpen(false);
      setAppealsModalOpen(false);
      setTransparencyModalOpen(false);
      setReportModalTarget(null);
      setReadingAu(null);
      pushToast({ type: 'info', title: 'Signed out' });
    } catch (err) {
      pushToast({
        type: 'error',
        title: 'Sign-out failed',
        message: err instanceof Error ? err.message : undefined,
      });
    }
  };

  const handleSyncNow = async () => {
    if (!authUser) return;
    if (!authUser.emailVerified) {
      pushToast({
        type: 'warning',
        title: 'Email verification required',
        message: 'Verify your email address before syncing projects to the cloud.',
      });
      return;
    }
    const activeProject = projects.find((p) => p.id === activeProjectId);
    if (!activeProject && useStudioStore.getState().dirtyProjectIds.length === 0) return;
    try {
      setSaveStatus('syncing');
      await flushDirtyProjects();
      await flushPendingDeletes();
      if (activeProject && !useStudioStore.getState().dirtyProjectIds.includes(activeProject.id)) {
        const snapUpdated = activeProject.updatedAt;
        await saveProjectToCloud(authUser.uid, activeProject);
        clearProjectDirty(activeProject.id, snapUpdated);
      }
      setSaveStatus(useStudioStore.getState().dirtyProjectIds.length === 0 ? 'saved' : 'offline');
      pushToast({ type: 'success', title: 'Workspace synced to cloud' });
    } catch (err) {
      setSaveStatus('offline');
      pushToast({
        type: 'error',
        title: 'Sync failed',
        message: err instanceof Error ? err.message : undefined,
      });
    }
  };

  const handleRefreshVerification = async () => {
    if (!auth.currentUser) return;
    setCheckingVerify(true);
    try {
      await auth.currentUser.reload();
      await auth.currentUser.getIdToken(true);
      const refreshed = auth.currentUser;
      setAuthUser(refreshed);
      setVerifyTick((t) => t + 1);
      if (refreshed.emailVerified) {
        pushToast({ type: 'success', title: 'Email verified', message: 'Loading your studio...' });
        const syncRes = await recordSignIn(refreshed, inferSignInMethod(refreshed), {
          source: 'verify_refresh',
          onWarning: (msg) =>
            pushToast({
              type: 'warning',
              title: 'Sign-in record warning',
              message: msg,
            }),
        });
        await hydrateVerifiedUser(refreshed, syncRes);
      } else {
        pushToast({
          type: 'info',
          title: 'Still waiting for verification',
          message: 'Please click the link sent to your email inbox first.',
        });
      }
    } catch (err) {
      pushToast({
        type: 'error',
        title: 'Could not refresh status',
        message: err instanceof Error ? err.message : undefined,
      });
    } finally {
      setCheckingVerify(false);
    }
  };

  const handleResendVerification = async () => {
    if (!auth.currentUser) return;
    try {
      await sendEmailVerification(auth.currentUser);
      pushToast({ type: 'success', title: 'Verification email sent' });
    } catch (err) {
      pushToast({
        type: 'error',
        title: 'Unable to send email right now',
        message: err instanceof Error ? err.message : undefined,
      });
    }
  };

  const handleVerifyWithGoogle = async () => {
    try {
      const cred = await signInWithPopup(auth, googleAuthProvider);
      await recordSignIn(cred.user, 'google', {
        source: 'auth_action',
        onWarning: (msg) =>
          pushToast({
            type: 'warning',
            title: 'Sign-in record warning',
            message: msg,
          }),
      });
      pushToast({ type: 'success', title: 'Signed in with Google' });
    } catch (err) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code: unknown }).code)
          : '';
      if (
        code === 'auth/popup-blocked' ||
        code === 'auth/operation-not-supported-in-this-environment'
      ) {
        await signInWithRedirect(auth, googleAuthProvider);
      } else {
        pushToast({
          type: 'error',
          title: 'Google sign-in failed',
          message: mapAuthError(err),
        });
      }
    }
  };

  const handleOpenSupport = () => {
    setSupportModalOpen(true);
  };

  const handleOpenAdminPanel = () => {
    if (isStaff) {
      setViewMode('admin');
    }
  };

  const handleOpenProfile = (uid?: string) => {
    setViewingProfileUid(uid || authUser?.uid || null);
    setProfileModalOpen(true);
  };

  const handlePublishProjectFromDashboard = (projectId: string) => {
    useStudioStore.setState({ activeProjectId: projectId });
    setPublishModalOpen(true);
  };

  const handleOpenAuById = async (publishId: string) => {
    const existing = visiblePublishedAus.find((a) => a.id === publishId);
    if (existing) {
      if (!isPublishedAuAccessibleViaDirectLink(existing, authUser?.uid, isStaff)) {
        if (isPublishedAuScheduledFuture(existing) && existing.scheduledPublishAt) {
          pushToast({
            type: 'warning',
            title: 'This AU is scheduled for later',
            message: `Opens ${new Date(existing.scheduledPublishAt).toLocaleString()}.`,
          });
        } else {
          pushToast({
            type: 'warning',
            title: 'This AU is private or unavailable',
          });
        }
        return;
      }
      setReadingAu(existing);
      return;
    }
    const fetched = await getPublishedAuById(publishId).catch(() => null);
    if (!fetched) {
      pushToast({
        type: 'warning',
        title: 'AU not found or unavailable',
      });
      return;
    }
    const authorProfile =
      publicProfiles[fetched.authorId] ??
      (await getPublicProfile(fetched.authorId).catch(() => null));
    if (authorProfile) {
      setPublicProfiles((prev) =>
        prev[fetched.authorId] ? prev : { ...prev, [fetched.authorId]: authorProfile }
      );
    }
    if (!isPublishedAuAccessibleViaDirectLink(fetched, authUser?.uid, isStaff)) {
      if (isPublishedAuScheduledFuture(fetched) && fetched.scheduledPublishAt) {
        pushToast({
          type: 'warning',
          title: 'This AU is scheduled for later',
          message: `Opens ${new Date(fetched.scheduledPublishAt).toLocaleString()}.`,
        });
      } else {
        pushToast({
          type: 'warning',
          title: 'This AU is private or unavailable',
        });
      }
      return;
    }
    if (followingLoaded && profilesLoaded && !canViewAuthorWorks(fetched.authorId, authorProfile)) {
      pushToast({
        type: 'warning',
        title: 'This AU is private',
        message: 'Only approved followers can view this creator’s AUs.',
      });
      return;
    }
    setReadingAu(fetched);
  };

  const isRestrictedStanding =
    Boolean(authUser?.emailVerified) && accountStatus !== 'active' && !isStaff;
  const isMaintenanceBlocked =
    Boolean(authUser?.emailVerified) && websiteSettings.maintenanceMode && !isStaff;

  return (
    <ErrorBoundary>
      {authLoading ? (
        <div className="min-h-screen bg-slate-50 dark:bg-[#070B14] text-slate-900 dark:text-slate-100 flex items-center justify-center">
          <div className="text-center space-y-3">
            <BrandLogo size={40} className="justify-center" />
            <div className="text-xs text-slate-400">Checking session...</div>
          </div>
        </div>
      ) : !authUser ? (
        <LoginPage
          initialError={authRedirectError}
          onSuccessToast={(title, message) =>
            pushToast({ type: 'success', title, message })
          }
          onWarningToast={(title, message) =>
            pushToast({ type: 'warning', title, message })
          }
        />
      ) : !authUser.emailVerified ? (
        <div className="min-h-screen bg-slate-50 dark:bg-[#070B14] text-slate-900 dark:text-slate-100 flex items-center justify-center p-6">
          <div className="max-w-md w-full rounded-[24px] bg-white dark:bg-[#0A101F] border border-slate-200 dark:border-white/15 p-7 space-y-5 shadow-2xl">
            <BrandLogo size={36} subtitle="Verify your email address" />
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-base font-bold font-display">
                <MailCheck className="w-5 h-5 text-sky-400 shrink-0" />
                <span>Check your inbox to continue</span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                We sent a verification link to{' '}
                <span className="font-semibold text-slate-900 dark:text-white">
                  {authUser.email}
                </span>
                . Check Spam/Junk if you don&apos;t see it, click the link, then press refresh below. Or sign in with Google below for instant verification.
              </p>
            </div>
            <div className="space-y-2.5">
              <button
                onClick={handleRefreshVerification}
                disabled={checkingVerify}
                className="w-full py-2.5 px-4 rounded-xl bg-sky-500 hover:bg-sky-400 disabled:opacity-50 text-slate-950 font-semibold text-xs flex items-center justify-center gap-2"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${checkingVerify ? 'animate-spin' : ''}`} />
                {checkingVerify ? 'Checking...' : 'I Verified — Enter Studio'}
              </button>
              <button
                onClick={handleVerifyWithGoogle}
                className="w-full py-2.5 px-4 rounded-xl border border-sky-500/40 bg-sky-500/10 text-sky-600 dark:text-sky-300 text-xs font-semibold hover:bg-sky-500/20"
              >
                Continue with Google (Instant Verify)
              </button>
              <button
                onClick={handleResendVerification}
                className="w-full py-2.5 px-4 rounded-xl border border-slate-200 dark:border-white/15 text-xs font-semibold hover:border-sky-400"
              >
                Resend Verification Email
              </button>
              <button
                onClick={handleSignOut}
                className="w-full py-2 text-xs text-slate-500 hover:text-rose-400 flex items-center justify-center gap-1.5"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign Out / Switch Account
              </button>
            </div>
            <div className="pt-2 border-t border-slate-200 dark:border-white/10 text-center text-[11px] text-slate-400">
              AUVERSE Studio · Developer: arce
            </div>
          </div>
        </div>
      ) : isRestrictedStanding ? (
        <div className="min-h-screen bg-[#070B14] text-slate-100 flex items-center justify-center p-6">
          <div className="max-w-lg w-full rounded-[24px] bg-[#0A101F] border border-rose-500/35 p-7 space-y-5 shadow-2xl">
            <BrandLogo size={34} subtitle="Account Standing Notice" />
            <div className="flex items-start gap-3 p-4 rounded-2xl bg-rose-500/10 border border-rose-500/25">
              <ShieldAlert className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <div className="text-sm font-bold text-rose-300 uppercase">
                  Account {accountStatus}
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Access to AUVERSE Studio is currently restricted due to an active moderation action on your account. You can review your account standing and submit an appeal below.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                onClick={() => setAppealsModalOpen(true)}
                className="flex-1 py-2.5 px-4 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-xs flex items-center justify-center gap-1.5"
              >
                <Scale className="w-4 h-4" />
                Open Safety & Appeals
              </button>
              <button
                onClick={() => setTransparencyModalOpen(true)}
                className="py-2.5 px-4 rounded-xl border border-white/15 text-xs font-semibold hover:border-sky-400"
              >
                Policies
              </button>
              <button
                onClick={handleSignOut}
                className="py-2.5 px-4 rounded-xl border border-white/15 text-xs font-semibold text-rose-400 hover:border-rose-400/50"
              >
                Sign Out
              </button>
            </div>
          </div>
        </div>
      ) : isMaintenanceBlocked ? (
        <div className="min-h-screen bg-[#070B14] text-slate-100 flex items-center justify-center p-6">
          <div className="max-w-md w-full rounded-[24px] bg-[#0A101F] border border-amber-500/35 p-7 space-y-5 shadow-2xl text-center">
            <BrandLogo size={36} className="justify-center" />
            <Wrench className="w-8 h-8 text-amber-400 mx-auto" />
            <div className="space-y-2">
              <h1 className="text-lg font-bold font-display">Scheduled Maintenance</h1>
              <p className="text-xs text-slate-300 leading-relaxed">
                {websiteSettings.maintenanceMessage}
              </p>
            </div>
            <button
              onClick={handleSignOut}
              className="w-full py-2.5 rounded-xl border border-white/15 text-xs font-semibold hover:border-sky-400"
            >
              Sign Out
            </button>
          </div>
        </div>
      ) : viewMode === 'admin' && isStaff ? (
        <AdminConsoleView
          authUser={authUser}
          userRole={effectiveRole}
          onExitAdmin={() => setViewMode('dashboard')}
          onAnnouncementChanged={reloadAnnouncements}
          onPublishedChanged={reloadPublishedAus}
          onSettingsChanged={reloadWebsiteSettings}
          onOpenAuReader={(au) => setReadingAu(au)}
          onViewProfile={(uid) => handleOpenProfile(uid)}
        />
      ) : viewMode === 'editor' ? (
        <StudioWorkspace
          authUser={authUser}
          userRole={effectiveRole}
          isAdmin={isStaff}
          unreadNotificationsCount={unreadNotificationsCount}
          onSyncNow={handleSyncNow}
          onSignOut={handleSignOut}
          onOpenSupport={handleOpenSupport}
          onOpenAdminPanel={handleOpenAdminPanel}
          onOpenProfile={() => handleOpenProfile(authUser.uid)}
          onOpenNotifications={() => setNotificationsModalOpen(true)}
        />
      ) : (
        <DashboardView
          authUser={authUser}
          userRole={effectiveRole}
          isAdmin={isStaff}
          myProfile={myProfile}
          myFollowingIds={myFollowingIds}
          publicProfiles={publicProfiles}
          websiteSettings={websiteSettings}
          unreadNotificationsCount={unreadNotificationsCount}
          latestAnnouncement={announcements[0] || null}
          publishedAus={visiblePublishedAus}
          onRefreshPublished={reloadPublishedAus}
          onReadPublishedAu={(au) => setReadingAu(au)}
          onPublishProject={handlePublishProjectFromDashboard}
          onSignOut={handleSignOut}
          onOpenSupport={handleOpenSupport}
          onOpenAdminPanel={handleOpenAdminPanel}
          onOpenProfile={handleOpenProfile}
          onOpenNotifications={() => setNotificationsModalOpen(true)}
          onOpenPrivacy={() => setPrivacyModalOpen(true)}
          onOpenAppeals={() => setAppealsModalOpen(true)}
          onOpenTransparency={() => setTransparencyModalOpen(true)}
        />
      )}

      {/* Floating Glassmorphism Announcement Banner */}
      {authUser && authUser.emailVerified && !isRestrictedStanding && !isMaintenanceBlocked && (
        <AnnouncementBanner
          announcements={announcements}
          currentUid={authUser.uid}
          currentRole={effectiveRole}
          isVerifiedCreator={myProfile?.verifiedCreator}
          publicProfiles={publicProfiles}
          onViewProfile={(uid) => handleOpenProfile(uid)}
        />
      )}

      {/* Authenticated Modals */}
      {authUser && authUser.emailVerified && (
        <>
          <AppealsSafetyModal
            authUser={authUser}
            userStatus={accountStatus}
            onOpenTransparency={() => setTransparencyModalOpen(true)}
            onStandingUpdated={() => {
              setAccountStatus('active');
              setPublishingRestricted(false);
              setCommentingRestricted(false);
              setBanReason(null);
            }}
          />
          <TransparencyModal websiteSettings={websiteSettings} />

          {!isRestrictedStanding && !isMaintenanceBlocked && (
            <>
              <SupportModal
                authUser={authUser}
                isAdmin={isStaff}
                onOpenAdminPanel={handleOpenAdminPanel}
              />
              <PublishAuModal
                authUser={authUser}
                userRole={effectiveRole}
                myProfile={myProfile}
                categories={websiteSettings.categories}
                publishedAus={publishedAus}
                publishingRestricted={publishingRestricted && !isStaff}
                restrictionReason={banReason}
                onPublished={reloadPublishedAus}
              />
              <OnlineAuReaderModal
                au={readingAu}
                allAus={visiblePublishedAus}
                onSelectAu={(nextAu) => setReadingAu(nextAu)}
                onClose={() => setReadingAu(null)}
                authUser={authUser}
                userRole={effectiveRole}
                isAdmin={isStaff}
                commentingRestricted={commentingRestricted && !isStaff}
                publicProfiles={publicProfiles}
                onViewProfile={(uid) => handleOpenProfile(uid)}
                onFollowChanged={refreshMyFollowing}
                onDeleted={(id) =>
                  setPublishedAus((prev) => prev.filter((item) => item.id !== id))
                }
                onUpdated={reloadPublishedAus}
              />
              <ProfileModal
                authUser={authUser}
                userRole={effectiveRole}
                myProfile={myProfile}
                publicProfiles={publicProfiles}
                publishedAus={visiblePublishedAus}
                twoFactorEnabledInitial={twoFactorEnabled}
                onProfileSaved={handleProfileSaved}
                onFollowChanged={refreshMyFollowing}
                onReadPublishedAu={(au) => setReadingAu(au)}
                onOpenPrivacy={() => setPrivacyModalOpen(true)}
                onOpenAppeals={() => setAppealsModalOpen(true)}
              />
              <NotificationsModal
                notifications={myNotifications}
                announcements={announcements}
                onReload={reloadNotifications}
                onOpenAuById={handleOpenAuById}
                onViewProfile={(uid) => handleOpenProfile(uid)}
                onOpenAppeals={() => setAppealsModalOpen(true)}
                onRespondRoleInvite={handleRespondRoleInvite}
              />
              <PrivacySettingsModal
                authUserUid={authUser.uid}
                myProfile={myProfile}
                twoFactorEnabledInitial={twoFactorEnabled}
                onSaved={handleProfileSaved}
              />
              <ReportModal authUser={authUser} />
            </>
          )}
        </>
      )}

      {authUser &&
        authUser.emailVerified &&
        !isRestrictedStanding &&
        !isMaintenanceBlocked &&
        !(viewMode === 'admin' && isStaff) && (
          <BottomNav unreadNotificationsCount={unreadNotificationsCount} />
        )}

      {authUser &&
        authUser.emailVerified &&
        !isRestrictedStanding &&
        !isMaintenanceBlocked &&
        !(viewMode === 'admin' && isStaff) &&
        !isProfileModalOpen &&
        !hideAllProfileEffects &&
        myProfile?.profileEffect?.enabled &&
        myProfile.profileEffect.scope === 'site_wide' && (
          <ProfileEffectsOverlay
            settings={myProfile.profileEffect}
            accentColor={myProfile.accentColor}
            variant="fullscreen"
          />
        )}

      <ToastStack />
    </ErrorBoundary>
  );
}
