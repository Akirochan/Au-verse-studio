import React, { useState } from 'react';
import {
  ArrowRight,
  Eye,
  EyeOff,
  Lock,
  Mail,
  User as UserIcon,
} from 'lucide-react';
import {
  browserLocalPersistence,
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  setPersistence,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  updateProfile,
} from 'firebase/auth';
import { auth, googleAuthProvider } from '../lib/firebase';
import { recordSignIn, setPendingAuthIntent } from '../lib/firestoreSync';
import { BrandLogo } from './BrandLogo';

type AuthMode = 'signin' | 'signup' | 'reset';

export function mapAuthError(err: unknown): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code: unknown }).code)
      : '';
  switch (code) {
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/user-disabled':
      return 'This account has been disabled.';
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'Incorrect email or password. If your account uses Gmail, click "Continue with Google" below or use "Forgot password?" to set a password.';
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Try signing in or click "Continue with Google" below.';
    case 'auth/weak-password':
      return 'Password must be at least 6 characters long.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a moment and try again.';
    case 'auth/popup-closed-by-user':
      return 'Google sign-in popup was closed before finishing. Try again or use "Google Redirect Sign-In" below.';
    case 'auth/popup-blocked':
      return 'Popup was blocked by your browser. Use "Google Redirect Sign-In" below.';
    case 'auth/account-exists-with-different-credential':
      return 'This email is already linked to another sign-in method. Sign in with your original method or Google.';
    case 'auth/operation-not-allowed':
      return 'Email/Password sign-in is not yet enabled in Firebase Console (Authentication → Sign-in method → Email/Password). Use "Continue with Google" below or enable it in your Firebase project settings.';
    case 'auth/unauthorized-domain': {
      const host = typeof window !== 'undefined' ? window.location.hostname : 'your Vercel domain';
      return `This domain (${host}) is not authorized for Google sign-in yet. Add "${host}" in Firebase Console → Authentication → Settings → Authorized domains.`;
    }
    default:
      return err instanceof Error ? err.message : 'Unable to authenticate. Please try again.';
  }
}

export function LoginPage({
  onSuccessToast,
  onWarningToast,
  initialError,
}: {
  onSuccessToast: (title: string, message?: string) => void;
  onWarningToast?: (title: string, message?: string) => void;
  initialError?: string;
}) {
  const [mode, setMode] = useState<AuthMode>('signin');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState(initialError || '');
  const [infoMsg, setInfoMsg] = useState('');

  const handleGoogleSignIn = async (preferRedirect = false) => {
    setErrorMsg('');
    setInfoMsg('');
    setSubmitting(true);
    setPendingAuthIntent({ method: 'google', email: '' });
    try {
      await setPersistence(auth, browserLocalPersistence);
      if (preferRedirect) {
        await signInWithRedirect(auth, googleAuthProvider);
        return;
      }
      const cred = await signInWithPopup(auth, googleAuthProvider);
      await recordSignIn(cred.user, 'google', {
        source: 'auth_action',
        onWarning: (msg) => onWarningToast?.('Sign-in record warning', msg),
      });
      onSuccessToast('Welcome back', 'Signed in with Google');
    } catch (err) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code: unknown }).code)
          : '';
      if (
        code === 'auth/popup-blocked' ||
        code === 'auth/operation-not-supported-in-this-environment'
      ) {
        try {
          await signInWithRedirect(auth, googleAuthProvider);
          return;
        } catch (redirectErr) {
          setPendingAuthIntent(null);
          setErrorMsg(mapAuthError(redirectErr));
        }
      } else {
        setPendingAuthIntent(null);
        setErrorMsg(mapAuthError(err));
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setInfoMsg('');

    const cleanEmail = email.trim();
    if (!cleanEmail) {
      setErrorMsg('Please enter your email address.');
      return;
    }

    if (mode !== 'reset' && password.length < 6) {
      setErrorMsg('Password must be at least 6 characters.');
      return;
    }

    setSubmitting(true);
    try {
      await setPersistence(auth, browserLocalPersistence);

      if (mode === 'reset') {
        await sendPasswordResetEmail(auth, cleanEmail);
        setInfoMsg('Password reset link sent. Check your email inbox.');
        setMode('signin');
        return;
      }

      if (mode === 'signup') {
        const cleanName = name.trim() || cleanEmail.split('@')[0] || 'AU Creator';
        setPendingAuthIntent({
          method: 'signup',
          email: cleanEmail,
          displayName: cleanName,
        });
        const cred = await createUserWithEmailAndPassword(auth, cleanEmail, password);
        await updateProfile(cred.user, { displayName: cleanName });
        await recordSignIn(cred.user, 'signup', {
          source: 'auth_action',
          onWarning: (msg) => onWarningToast?.('Sign-in record warning', msg),
        });
        try {
          await sendEmailVerification(cred.user);
        } catch {
          // Verification email is best-effort
        }
        onSuccessToast(
          'Account created',
          'Check your email inbox to verify your address before entering the studio.'
        );
        return;
      }

      setPendingAuthIntent({ method: 'password', email: cleanEmail });
      const cred = await signInWithEmailAndPassword(auth, cleanEmail, password);
      await recordSignIn(cred.user, 'password', {
        source: 'auth_action',
        onWarning: (msg) => onWarningToast?.('Sign-in record warning', msg),
      });
      onSuccessToast('Welcome back', 'Signed in to AUVERSE Studio');
    } catch (err) {
      setPendingAuthIntent(null);
      setErrorMsg(mapAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-[#070B14] dark:text-slate-100 flex flex-col lg:flex-row">
      {/* Left Brand & Story Showcase */}
      <div className="lg:w-[52%] p-8 sm:p-12 lg:p-16 flex flex-col justify-between bg-white dark:bg-[#0A101F] border-b lg:border-b-0 lg:border-r border-slate-200 dark:border-white/10">
        <div className="flex items-center justify-between">
          <BrandLogo size={38} />
        </div>

        <div className="my-12 max-w-xl space-y-6">
          <h1
            className="text-3xl sm:text-5xl font-extrabold font-display tracking-tight leading-[1.08] text-slate-900 dark:text-white"
            style={{ textWrap: 'balance' }}
          >
            Your alternate universe, framed to feel real.
          </h1>
          <p className="text-base text-slate-600 dark:text-slate-300 leading-relaxed max-w-lg">
            Craft multi-platform chat threads, social posts, IG Instants, lockscreens, and custom
            Mini Canva graphics on an infinite canvas with synced cast profiles and instant export.
          </p>

          <div className="pt-4 grid grid-cols-1 sm:grid-cols-3 gap-6 border-t border-slate-200 dark:border-white/10 text-sm">
            <div>
              <div className="font-bold text-slate-900 dark:text-white">55+ Platform Skins</div>
              <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                iMessage, X, Instagram, TikTok, Discord & more
              </div>
            </div>
            <div>
              <div className="font-bold text-slate-900 dark:text-white">Shared Cast Roster</div>
              <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Custom PFPs and platform-specific usernames
              </div>
            </div>
            <div>
              <div className="font-bold text-slate-900 dark:text-white">Cloud Project Sync</div>
              <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Save episodes and cast across devices
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
          <span>AUVERSE Studio · Creator Workspace</span>
          <span className="font-semibold text-slate-700 dark:text-slate-200">Developer: arce</span>
        </div>
      </div>

      {/* Right Authentication Panel */}
      <div className="flex-1 p-6 sm:p-12 flex items-center justify-center">
        <div className="w-full max-w-md space-y-6">
          <div>
            <h2 className="text-2xl font-bold font-display text-slate-900 dark:text-white">
              {mode === 'signin'
                ? 'Sign in to your studio'
                : mode === 'signup'
                  ? 'Create your creator account'
                  : 'Reset your password'}
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              {mode === 'signin'
                ? 'Access your saved AU projects, cast profiles, and cloud workspace.'
                : mode === 'signup'
                  ? 'Register a creator account to build and sync AU stories.'
                  : 'Enter your account email and we will send a reset link.'}
            </p>
          </div>

          {/* Mode Tabs */}
          {mode !== 'reset' && (
            <div className="grid grid-cols-2 p-1 rounded-xl bg-slate-200/70 dark:bg-white/5">
              <button
                type="button"
                onClick={() => {
                  setMode('signin');
                  setErrorMsg('');
                  setInfoMsg('');
                }}
                className={`py-2 rounded-lg text-xs font-semibold transition-colors ${
                  mode === 'signin'
                    ? 'bg-white dark:bg-sky-500 text-slate-900 dark:text-slate-950 shadow-sm'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('signup');
                  setErrorMsg('');
                  setInfoMsg('');
                }}
                className={`py-2 rounded-lg text-xs font-semibold transition-colors ${
                  mode === 'signup'
                    ? 'bg-white dark:bg-sky-500 text-slate-900 dark:text-slate-950 shadow-sm'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Create Account
              </button>
            </div>
          )}

          {errorMsg && (
            <div
              role="alert"
              className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-600 dark:text-rose-300 leading-relaxed"
            >
              {errorMsg}
            </div>
          )}

          {infoMsg && (
            <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-600 dark:text-emerald-300 leading-relaxed">
              {infoMsg}
            </div>
          )}

          {/* Email / Password Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'signup' && (
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                  Creator Name
                </label>
                <div className="relative">
                  <UserIcon className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your display name"
                    autoComplete="name"
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-white dark:bg-[#0D1424] border border-slate-300 dark:border-white/15 text-sm outline-none focus:border-sky-500"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  autoComplete="email"
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-white dark:bg-[#0D1424] border border-slate-300 dark:border-white/15 text-sm outline-none focus:border-sky-500"
                />
              </div>
            </div>

            {mode !== 'reset' && (
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Password
                  </label>
                  {mode === 'signin' && (
                    <button
                      type="button"
                      onClick={() => {
                        setMode('reset');
                        setErrorMsg('');
                        setInfoMsg('');
                      }}
                      className="text-xs text-sky-500 hover:underline"
                    >
                      Forgot password?
                    </button>
                  )}
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="At least 6 characters"
                    autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                    className="w-full pl-10 pr-10 py-2.5 rounded-xl bg-white dark:bg-[#0D1424] border border-slate-300 dark:border-white/15 text-sm outline-none focus:border-sky-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200 p-1"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 px-4 rounded-xl bg-sky-500 hover:bg-sky-400 disabled:opacity-50 text-slate-950 font-semibold text-sm flex items-center justify-center gap-2 transition-colors"
            >
              <span>
                {submitting
                  ? 'Please wait...'
                  : mode === 'signin'
                    ? 'Sign In'
                    : mode === 'signup'
                      ? 'Create Account'
                      : 'Send Reset Email'}
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>

            {mode === 'reset' && (
              <button
                type="button"
                onClick={() => {
                  setMode('signin');
                  setErrorMsg('');
                }}
                className="w-full py-2 text-xs font-medium text-slate-500 hover:text-slate-900 dark:hover:text-white"
              >
                Back to Sign In
              </button>
            )}
          </form>

          {/* Divider */}
          <div className="relative flex items-center">
            <div className="flex-1 border-t border-slate-200 dark:border-white/10" />
            <span className="px-3 text-xs text-slate-400">or</span>
            <div className="flex-1 border-t border-slate-200 dark:border-white/10" />
          </div>

          {/* Google OAuth Button */}
          <div className="space-y-2">
            <button
              type="button"
              disabled={submitting}
              onClick={() => handleGoogleSignIn(false)}
              className="w-full py-2.5 px-4 rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-[#0D1424] hover:border-sky-400 text-sm font-semibold flex items-center justify-center gap-2.5 transition-colors disabled:opacity-50"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                />
              </svg>
              <span>Continue with Google</span>
            </button>

            <button
              type="button"
              disabled={submitting}
              onClick={() => handleGoogleSignIn(true)}
              className="w-full py-1.5 text-[11px] font-medium text-slate-500 dark:text-slate-400 hover:text-sky-500 transition-colors"
            >
              Popup not opening on mobile? Use Google Redirect Sign-In
            </button>
          </div>

          <p className="text-[11px] text-center text-slate-500 dark:text-slate-400 pt-1">
            Secured by Firebase Authentication · Developer: arce
          </p>
        </div>
      </div>
    </div>
  );
}
