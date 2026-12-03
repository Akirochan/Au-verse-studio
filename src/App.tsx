/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useState } from 'react';
import {
  getRedirectResult,
  onAuthStateChanged,
  sendEmailVerification,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  User,
} from 'firebase/auth';
import { LogOut, MailCheck, RefreshCw } from 'lucide-react';
import { auth, googleAuthProvider } from './lib/firebase';
import {
  AnnouncementRecord,
  fetchCurrentUserRole,
  isOwnerEmail,
  listAnnouncements,
  listPublishedAus,
  loadCloudProjects,
  PublishedAuRecord,
  saveProjectToCloud,
  syncUserProfileToCloud,
  UserRole,
} from './lib/firestoreSync';
import { useStudioStore } from './store/useStudioStore';
import { DashboardView } from './components/DashboardView';
import { StudioWorkspace } from './components/StudioWorkspace';
import { LoginPage, mapAuthError } from './components/LoginPage';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ToastStack } from './components/ToastStack';
import { BrandLogo } from './components/BrandLogo';
import { SupportModal } from './components/modals/SupportModal';
import { AdminPanelModal } from './components/modals/AdminPanelModal';
import { PublishAuModal } from './components/modals/PublishAuModal';
import { OnlineAuReaderModal } from './components/modals/OnlineAuReaderModal';

export default function App() {
  const {
    viewMode,
    hydrateFromStorage,
    setUserUid,
    mergeCloudProjects,
    projects,
    activeProjectId,
    setSaveStatus,
    pushToast,
    setAdminModalOpen,
    setSupportModalOpen,
    setPublishModalOpen,
  } = useStudioStore();

  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authRedirectError, setAuthRedirectError] = useState('');
  const [, setVerifyTick] = useState(0);
  const [userRole, setUserRole] = useState<UserRole>('user');
  const [announcements, setAnnouncements] = useState<AnnouncementRecord[]>([]);
  const [publishedAus, setPublishedAus] = useState<PublishedAuRecord[]>([]);
  const [readingAu, setReadingAu] = useState<PublishedAuRecord | null>(null);
  const [checkingVerify, setCheckingVerify] = useState(false);

  const effectiveEmail =
    authUser?.email || authUser?.providerData?.find((p) => p?.email)?.email || null;
  const effectiveRole: UserRole =
    authUser?.emailVerified && isOwnerEmail(effectiveEmail) ? 'owner' : userRole;
  const isAdmin = effectiveRole === 'owner' || effectiveRole === 'admin';

  const hydrateVerifiedUser = useCallback(
    async (user: User) => {
      const userEmail =
        user.email || user.providerData?.find((p) => p?.email)?.email || null;
      if (isOwnerEmail(userEmail)) {
        setUserRole('owner');
      }
      try {
        setSaveStatus('syncing');
        await syncUserProfileToCloud({
          uid: user.uid,
          displayName: user.displayName,
          email: userEmail,
          photoURL: user.photoURL,
        }).catch((err) => {
          console.error('User profile sync error:', err);
        });

        const [role, cloudProjects, annList, pubList] = await Promise.all([
          fetchCurrentUserRole(user.uid, userEmail).catch(
            () => (isOwnerEmail(userEmail) ? 'owner' : 'user') as UserRole
          ),
          loadCloudProjects(user.uid).catch(() => []),
          listAnnouncements().catch(() => [] as AnnouncementRecord[]),
          listPublishedAus().catch(() => [] as PublishedAuRecord[]),
        ]);
        setUserRole(isOwnerEmail(userEmail) ? 'owner' : role);
        mergeCloudProjects(cloudProjects);
        setAnnouncements(annList);
        setPublishedAus(pubList);
        setSaveStatus('saved');
      } catch (err) {
        console.error('Cloud hydration error:', err);
        setSaveStatus('saved');
      }
    },
    [mergeCloudProjects, setSaveStatus]
  );

  useEffect(() => {
    hydrateFromStorage();
    getRedirectResult(auth).catch((err) => {
      if (err) {
        setAuthRedirectError(mapAuthError(err));
      }
    });
    const unsub = onAuthStateChanged(auth, async (user) => {
      setAuthUser(user);
      setAuthLoading(false);
      setUserUid(user ? user.uid : null);

      if (!user) {
        setUserRole('user');
        setAnnouncements([]);
        setPublishedAus([]);
        setReadingAu(null);
        return;
      }

      if (!user.emailVerified) {
        setUserRole('user');
        setSaveStatus('offline');
        return;
      }

      await hydrateVerifiedUser(user);
    });
    return () => unsub();
  }, [hydrateFromStorage, hydrateVerifiedUser, setUserUid, setSaveStatus]);

  // Debounced autosave to Firestore when authenticated with verified email
  useEffect(() => {
    if (!authUser || !authUser.emailVerified) return;
    const activeProject = projects.find((p) => p.id === activeProjectId);
    if (!activeProject) return;
    setSaveStatus('saving');
    const timer = setTimeout(async () => {
      try {
        await saveProjectToCloud(authUser.uid, activeProject);
        setSaveStatus('saved');
      } catch {
        setSaveStatus('offline');
      }
    }, 1800);
    return () => clearTimeout(timer);
  }, [authUser, projects, activeProjectId, setSaveStatus]);

  const handleSignOut = async () => {
    try {
      await signOut(auth);
      useStudioStore.getState().setViewMode('dashboard');
      setUserRole('user');
      setAdminModalOpen(false);
      setSupportModalOpen(false);
      setPublishModalOpen(false);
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
    if (!activeProject) return;
    try {
      setSaveStatus('syncing');
      await saveProjectToCloud(authUser.uid, activeProject);
      setSaveStatus('saved');
      pushToast({ type: 'success', title: 'Project synced to cloud' });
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
        await hydrateVerifiedUser(refreshed);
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
      await signInWithPopup(auth, googleAuthProvider);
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
    if (isAdmin) {
      setAdminModalOpen(true);
    } else {
      setSupportModalOpen(true);
    }
  };

  const handleOpenAdminPanel = () => {
    if (isAdmin) {
      setAdminModalOpen(true);
    }
  };

  const reloadAnnouncements = async () => {
    try {
      const latest = await listAnnouncements();
      setAnnouncements(latest);
    } catch {
      // Ignore refresh error
    }
  };

  const reloadPublishedAus = async () => {
    try {
      const latest = await listPublishedAus();
      setPublishedAus(latest);
    } catch {
      // Ignore refresh error
    }
  };

  const handlePublishProjectFromDashboard = (projectId: string) => {
    useStudioStore.setState({ activeProjectId: projectId });
    setPublishModalOpen(true);
  };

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
      ) : viewMode === 'dashboard' ? (
        <DashboardView
          authUser={authUser}
          userRole={effectiveRole}
          isAdmin={isAdmin}
          latestAnnouncement={announcements[0] || null}
          publishedAus={publishedAus}
          onRefreshPublished={reloadPublishedAus}
          onReadPublishedAu={(au) => setReadingAu(au)}
          onPublishProject={handlePublishProjectFromDashboard}
          onSignOut={handleSignOut}
          onOpenSupport={handleOpenSupport}
          onOpenAdminPanel={handleOpenAdminPanel}
        />
      ) : (
        <StudioWorkspace
          authUser={authUser}
          userRole={effectiveRole}
          isAdmin={isAdmin}
          onSyncNow={handleSyncNow}
          onSignOut={handleSignOut}
          onOpenSupport={handleOpenSupport}
          onOpenAdminPanel={handleOpenAdminPanel}
        />
      )}

      {authUser && authUser.emailVerified && (
        <>
          <SupportModal
            authUser={authUser}
            isAdmin={isAdmin}
            onOpenAdminPanel={handleOpenAdminPanel}
          />
          <AdminPanelModal
            authUser={authUser}
            userRole={effectiveRole}
            isAdmin={isAdmin}
            onAnnouncementChanged={reloadAnnouncements}
            onPublishedChanged={reloadPublishedAus}
          />
          <PublishAuModal
            authUser={authUser}
            userRole={effectiveRole}
            onPublished={reloadPublishedAus}
          />
          <OnlineAuReaderModal
            au={readingAu}
            onClose={() => setReadingAu(null)}
            authUser={authUser}
            userRole={effectiveRole}
            isAdmin={isAdmin}
            onDeleted={(id) =>
              setPublishedAus((prev) => prev.filter((item) => item.id !== id))
            }
          />
        </>
      )}

      <ToastStack />
    </ErrorBoundary>
  );
}
