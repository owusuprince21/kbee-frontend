'use client';

import { Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { createUserWithEmailAndPassword, signInWithEmailAndPassword, type User as FirebaseUser } from 'firebase/auth';
import { Check, Eye, EyeOff, Loader2, Lock, Mail, MailCheck, PackageCheck, ShieldCheck, User as UserIcon, Zap } from 'lucide-react';
import { toast } from 'sonner';

import {
  GOOGLE_SIGNIN_MODE,
  auth,
  configurePrivateAuthPersistence,
  getRedirectResultOnce,
  provider,
  isUnverifiedPasswordUser,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  updateProfile,
} from '@/lib/firebase';
import { clearGuestId, http } from '@/lib/api/http';
import { useAuthStore } from '@/store/authStore';
import { useHydrated } from '@/hooks/useHydrated';
import { GOOGLE_PENDING_KEY, syncCustomer } from '@/lib/customerSync';
import type { User } from '@/lib/types';

const NEXT_KEY = 'kbee-signin-next';

type Mode = 'signin' | 'signup' | 'reset';

function mapFirebaseError(code?: string) {
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-login-credentials':
      return 'Incorrect email or password.';
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Sign in instead, or continue with Google if you registered that way.';
    case 'auth/weak-password':
      return 'Choose a stronger password (at least 6 characters).';
    case 'auth/invalid-email':
      return 'Enter a valid email address.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a few minutes and try again.';
    case 'auth/user-disabled':
      return 'This account has been disabled. Please contact support.';
    case 'auth/network-request-failed':
      return 'Network error. Check your connection and try again.';
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return 'Sign-in was cancelled.';
    case 'auth/popup-blocked':
      return 'Your browser blocked the sign-in popup. Allow popups for this site and try again.';
    case 'auth/unauthorized-domain':
      return 'This website is not authorised for sign-in yet. Please contact support.';
    case 'auth/operation-not-allowed':
      return 'This sign-in method is not enabled. Please contact support.';
    case 'auth/account-exists-with-different-credential':
      return 'This email is already registered with a different sign-in method. Try Google or your password.';
    case 'auth/operation-not-supported-in-this-environment':
    case 'auth/cookie-not-found':
    case 'auth/web-storage-unsupported':
      return 'Your browser is blocking sign-in storage. Enable cookies for this site and try again.';
    default:
      return 'We could not sign you in. Please try again.';
  }
}

function userFromCustomer(customer: any): User {
  const firebaseUid = customer.firebase_uid || '';
  return {
    id: firebaseUid || `customer:${customer.id}`,
    uid: firebaseUid || undefined,
    firebase_uid: firebaseUid || undefined,
    email: customer.email || '',
    displayName: customer.full_name || '',
    photoURL: customer.photo_url || '',
  };
}

function passwordStrength(pw: string) {
  let score = 0;
  if (pw.length >= 8) score++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score++;
  if (/\d/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw) || pw.length >= 12) score++;
  const labels = ['Too short', 'Weak', 'Okay', 'Good', 'Strong'];
  const colors = ['bg-muted', 'bg-red-500', 'bg-amber-500', 'bg-lime-500', 'bg-green-500'];
  const level = pw ? Math.max(1, score) : 0;
  return { level, label: pw ? labels[level] : '', color: colors[level] };
}

const GoogleIcon = () => (
  <svg className="h-5 w-5" viewBox="0 0 24 24" aria-hidden="true">
    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
  </svg>
);

function Field({
  id,
  label,
  icon: Icon,
  error,
  trailing,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement> & { id: string; label: string; icon: any; error?: string; trailing?: React.ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium">
        {label}
      </label>
      <div className="relative">
        <Icon className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-muted-foreground" />
        <input
          id={id}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
          className={`h-12 w-full rounded-lg border bg-background pl-11 ${trailing ? 'pr-12' : 'pr-4'} text-base outline-none transition placeholder:text-muted-foreground focus:border-foreground/50 focus:ring-2 focus:ring-brand/30 sm:text-sm ${
            error ? 'border-destructive' : 'border-input'
          }`}
          {...props}
        />
        {trailing ? <div className="absolute right-2 top-1/2 -translate-y-1/2">{trailing}</div> : null}
      </div>
      {error ? (
        <p id={`${id}-error`} className="mt-1.5 text-sm text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  );
}

function SignInInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextUrl = useMemo(() => {
    const raw = searchParams.get('next') || '';
    // only allow same-site paths
    return raw.startsWith('/') && !raw.startsWith('//') ? raw : '/';
  }, [searchParams]);

  const { user, setUser, setToken } = useAuthStore();
  const [mode, setMode] = useState<Mode>('signin');
  const [busy, setBusy] = useState<null | 'email' | 'google' | 'reset' | 'finishing'>(null);
  const [initializing, setInitializing] = useState(true);
  const [showPw, setShowPw] = useState(false);
  const [form, setForm] = useState(() => ({ name: '', email: searchParams.get('email') || '', password: '' }));
  const [errors, setErrors] = useState<{ name?: string; email?: string; password?: string; form?: string }>({});
  const [resetSent, setResetSent] = useState(false);
  // "check your inbox" screen after sign-up, or when an unverified account tries to sign in
  const [verifyFor, setVerifyFor] = useState<null | { email: string; reason: 'signup' | 'signin' }>(null);
  const [resend, setResend] = useState<{ state: 'idle' | 'sending' | 'sent' | 'error'; message?: string; until?: number }>({ state: 'idle' });
  const [now, setNow] = useState(() => Date.now());
  const verifiedNotice = searchParams.get('verified') === '1';
  const resetNotice = searchParams.get('reset') === '1';
  const hydrated = useHydrated();

  const set = (k: 'name' | 'email' | 'password') => (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm((f) => ({ ...f, [k]: e.target.value }));
    setErrors((er) => ({ ...er, [k]: undefined, form: undefined }));
  };

  /** Shared by every sign-in method: tell the store who the customer is, then go where they were headed. */
  const finishSignIn = useCallback(
    async (firebaseUser: FirebaseUser) => {
      setBusy('finishing');
      const customer = await syncCustomer(firebaseUser);
      setUser(userFromCustomer(customer));
      setToken(null);
      clearGuestId();
      let target = nextUrl;
      try {
        const saved = sessionStorage.getItem(NEXT_KEY);
        if (saved && nextUrl === '/') target = saved;
        sessionStorage.removeItem(NEXT_KEY);
      } catch {}
      toast.success('Welcome! You are signed in.');
      router.replace(target);
    },
    [nextUrl, router, setToken, setUser]
  );

  const fail = useCallback(async (err: any) => {
    if (auth.currentUser) {
      await signOut(auth).catch(() => {});
      useAuthStore.getState().setUser(null);
    }
    setBusy(null);
    setErrors((e) => ({ ...e, form: mapFirebaseError(err?.code) }));
  }, []);

  // Returning from Google (redirect flow): complete the sign-in.
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        await configurePrivateAuthPersistence().catch(() => {});
        const result = await getRedirectResultOnce();
        if (!active) return;
        if (result?.user) {
          await finishSignIn(result.user);
        } else if (auth.currentUser && !useAuthStore.getState().user && !isUnverifiedPasswordUser(auth.currentUser)) {
          // Firebase restored the session but the store doesn't know yet (e.g. result already consumed)
          await finishSignIn(auth.currentUser);
        }
      } catch (err) {
        if (active) await fail(err);
      } finally {
        try {
          sessionStorage.removeItem(GOOGLE_PENDING_KEY);
        } catch {}
        if (active) setInitializing(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [finishSignIn, fail]);

  // Already signed in: nothing to do here.
  useEffect(() => {
    if (!initializing && busy === null && user) router.replace(nextUrl);
  }, [initializing, busy, user, nextUrl, router]);

  const validate = () => {
    const er: typeof errors = {};
    if (mode === 'signup' && form.name.trim().length < 2) er.name = 'Enter your full name.';
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) er.email = 'Enter a valid email address.';
    if (mode !== 'reset') {
      if (!form.password) er.password = 'Enter your password.';
      else if (mode === 'signup' && form.password.length < 8) er.password = 'Use at least 8 characters.';
    }
    setErrors(er);
    return Object.keys(er).length === 0;
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy || !validate()) return;
    const email = form.email.trim();

    if (mode === 'reset') {
      setBusy('reset');
      try {
        // Branded email from our backend. It never reveals whether an account exists.
        await http('/api/auth/send-password-reset/', { method: 'POST', body: { email }, allowGuest: false });
      } catch (err: any) {
        setBusy(null);
        setErrors({ form: err?.data?.detail || 'We could not send the email right now. Please try again in a moment.' });
        return;
      }
      setBusy(null);
      setResetSent(true);
      return;
    }

    setBusy('email');
    try {
      await configurePrivateAuthPersistence().catch(() => {});
      if (mode === 'signup') {
        const cred = await createUserWithEmailAndPassword(auth, email, form.password);
        await updateProfile(cred.user, { displayName: form.name.trim() }).catch(() => {});
        // The account stays signed out until the email is confirmed.
        await signOut(auth).catch(() => {});
        await sendVerification(email);
        setBusy(null);
        setForm((f) => ({ ...f, password: '' }));
        setVerifyFor({ email, reason: 'signup' });
      } else {
        const cred = await signInWithEmailAndPassword(auth, email, form.password);
        if (isUnverifiedPasswordUser(cred.user)) {
          await signOut(auth).catch(() => {});
          setBusy(null);
          setResend({ state: 'idle' });
          setVerifyFor({ email, reason: 'signin' });
          return;
        }
        await finishSignIn(cred.user);
      }
    } catch (err) {
      await fail(err);
    }
  };

  const signInWithGoogle = async () => {
    if (busy) return;
    setErrors({});
    setBusy('google');
    try {
      await configurePrivateAuthPersistence().catch(() => {});
      try {
        provider.setCustomParameters({ prompt: 'select_account' });
      } catch {}
      if (GOOGLE_SIGNIN_MODE === 'popup') {
        const cred = await signInWithPopup(auth, provider);
        await finishSignIn(cred.user);
      } else {
        try {
          sessionStorage.setItem(NEXT_KEY, nextUrl);
          sessionStorage.setItem(GOOGLE_PENDING_KEY, '1');
        } catch {}
        await signInWithRedirect(auth, provider); // navigates away; the result is handled on return
      }
    } catch (err) {
      await fail(err);
    }
  };

  /** Ask the backend to email a branded verification link. */
  const sendVerification = useCallback(async (email: string) => {
    setResend({ state: 'sending' });
    try {
      await http('/api/auth/send-verification/', { method: 'POST', body: { email }, allowGuest: false });
      setResend({ state: 'sent', until: Date.now() + 60_000 });
    } catch (err: any) {
      const message = err?.data?.detail || 'We could not send the email right now. Please try again in a moment.';
      setResend({ state: 'error', message, until: err?.status === 429 ? Date.now() + 60_000 : undefined });
    }
  }, []);

  // resend cooldown countdown
  useEffect(() => {
    if (!resend.until) return;
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [resend.until]);
  const cooldown = resend.until ? Math.max(0, Math.ceil((resend.until - now) / 1000)) : 0;

  const switchMode = (m: Mode) => {
    setVerifyFor(null);
    setResend({ state: 'idle' });
    setMode(m);
    setErrors({});
    setResetSent(false);
    setShowPw(false);
  };

  const strength = passwordStrength(form.password);
  const loading = busy !== null || initializing;

  let returningFromGoogle = false;
  if (hydrated && initializing) {
    try {
      returningFromGoogle = sessionStorage.getItem(GOOGLE_PENDING_KEY) === '1';
    } catch {}
  }

  if (busy === 'finishing' || returningFromGoogle) {
    return (
      <div className="grid min-h-[70dvh] place-items-center px-4">
        <div className="text-center">
          <Loader2 className="mx-auto h-10 w-10 animate-spin text-brand-ink" />
          <p className="mt-4 font-semibold">Signing you in…</p>
          <p className="mt-1 text-sm text-muted-foreground">Just a moment while we set up your account.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="grid min-h-[calc(100dvh-5rem)] lg:grid-cols-2">
      <link rel="preconnect" href="https://identitytoolkit.googleapis.com" />
      <link rel="preconnect" href="https://securetoken.googleapis.com" />
      <link rel="preconnect" href="https://apis.google.com" />
      {/* Brand panel */}
      <aside className="relative hidden overflow-hidden bg-slate-900 text-white lg:block">
        <div aria-hidden className="absolute -right-24 -top-24 h-96 w-96 rounded-full bg-brand/25 blur-3xl" />
        <div aria-hidden className="absolute -bottom-32 -left-16 h-96 w-96 rounded-full bg-blue-500/20 blur-3xl" />
        <div className="relative flex h-full flex-col justify-between p-12 xl:p-16">
          <Link href="/" className="inline-flex items-center gap-3">
            <span className="relative h-11 w-11 overflow-hidden rounded-full bg-black ring-1 ring-white/10">
              <Image src="/logo.jpeg" alt="" fill sizes="44px" className="object-cover" />
            </span>
            <span className="text-xl font-bold">Kbee Computers</span>
          </Link>
          <div>
            <h2 className="text-balance text-4xl font-extrabold leading-tight xl:text-5xl">
              Your next laptop,
              <br />
              <span className="text-brand-ink">one sign-in away.</span>
            </h2>
            <ul className="mt-8 space-y-4 text-slate-200">
              {[
                { Icon: PackageCheck, text: 'Track every order from payment to delivery' },
                { Icon: Zap, text: 'Faster checkout with saved delivery details' },
                { Icon: ShieldCheck, text: 'Save your wishlist and review what you buy' },
              ].map(({ Icon, text }) => (
                <li key={text} className="flex items-center gap-3">
                  <span className="grid h-9 w-9 place-items-center rounded-full bg-white/10">
                    <Icon className="h-[18px] w-[18px] text-brand-ink" />
                  </span>
                  {text}
                </li>
              ))}
            </ul>
          </div>
          <p className="text-sm text-slate-400">Secure sign-in powered by Google Firebase.</p>
        </div>
      </aside>

      {/* Form */}
      <main className="grid place-items-center px-4 py-10 sm:px-8">
        <div className="w-full max-w-md animate-fade-up">
          <div className="mb-6 text-center lg:text-left">
            <h1 className="text-3xl font-bold tracking-tight">
              {mode === 'signin' ? 'Welcome back' : mode === 'signup' ? 'Create your account' : 'Reset your password'}
            </h1>
            <p className="mt-2 text-muted-foreground">
              {mode === 'signin' ? 'Sign in to continue to Kbee Computers.' : mode === 'signup' ? 'Join Kbee Computers in under a minute.' : "Enter your email and we'll send you a reset link."}
            </p>
          </div>

          {mode !== 'reset' ? (
            <>
              <button
                type="button"
                onClick={signInWithGoogle}
                disabled={loading}
                aria-busy={busy === 'google'}
                className="flex h-12 w-full items-center justify-center gap-3 rounded-lg border border-border bg-card font-semibold shadow-sm transition hover:bg-muted active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {busy === 'google' ? <Loader2 className="h-5 w-5 animate-spin" /> : <GoogleIcon />}
                {busy === 'google' ? 'Redirecting to Google…' : 'Continue with Google'}
              </button>

              <div className="my-6 flex items-center gap-3 text-xs uppercase tracking-wider text-muted-foreground">
                <span className="h-px flex-1 bg-border" />
                or use your email
                <span className="h-px flex-1 bg-border" />
              </div>

              <div role="tablist" className="mb-5 grid grid-cols-2 rounded-lg bg-muted p-1">
                {([
                  ['signin', 'Sign in'],
                  ['signup', 'Create account'],
                ] as const).map(([m, label]) => (
                  <button key={m} role="tab" type="button" aria-selected={mode === m} onClick={() => switchMode(m)} className={`rounded-md py-2 text-sm font-semibold transition ${mode === m ? 'bg-background shadow' : 'text-muted-foreground hover:text-foreground'}`}>
                    {label}
                  </button>
                ))}
              </div>
            </>
          ) : null}

          {(verifiedNotice || resetNotice) && !verifyFor && mode === 'signin' ? (
            <div role="status" className="mb-4 flex items-start gap-3 rounded-xl border border-success/40 bg-success/10 p-4 text-sm">
              <Check className="mt-0.5 h-5 w-5 shrink-0 text-success" />
              <p>
                <span className="font-semibold">{resetNotice ? 'Password updated.' : 'Email verified.'}</span>{' '}
                Sign in with your email and {resetNotice ? 'new password' : 'password'} to continue.
              </p>
            </div>
          ) : null}

          {verifyFor ? (
            <div className="rounded-2xl border border-border bg-card p-6 text-center">
              <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-brand/20">
                <MailCheck className="h-7 w-7 text-brand-ink" />
              </span>
              <h2 className="mt-4 text-xl font-bold">{verifyFor.reason === 'signup' ? 'Check your inbox' : 'Verify your email first'}</h2>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">
                {verifyFor.reason === 'signup' ? 'We sent a verification link to ' : 'Your account is almost ready. Open the verification link we sent to '}
                <span className="font-semibold text-foreground">{verifyFor.email}</span>
                {verifyFor.reason === 'signup' ? '. Click it to activate your account, then sign in with your email and password.' : ', then sign in again.'}
              </p>

              {resend.state === 'sent' ? (
                <p role="status" className="mt-4 rounded-lg bg-success/10 px-3 py-2 text-sm text-success">Verification email sent. It can take a minute to arrive.</p>
              ) : resend.state === 'error' ? (
                <p role="alert" className="mt-4 rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">{resend.message}</p>
              ) : null}

              <div className="mt-5 grid gap-2">
                <button
                  type="button"
                  onClick={() => sendVerification(verifyFor.email)}
                  disabled={resend.state === 'sending' || cooldown > 0}
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-brand px-5 text-sm font-bold text-brand-foreground transition hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {resend.state === 'sending' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Mail className="h-4 w-4" />}
                  {cooldown > 0 ? `Resend in ${cooldown}s` : verifyFor.reason === 'signup' && resend.state !== 'error' ? 'Resend verification email' : 'Send verification email'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const email = verifyFor.email;
                    switchMode('signin');
                    setForm((f) => ({ ...f, email, password: '' }));
                  }}
                  className="inline-flex h-11 items-center justify-center rounded-full border border-border px-5 text-sm font-semibold transition hover:border-foreground"
                >
                  I&apos;ve verified. Sign in
                </button>
              </div>
              <p className="mt-4 text-xs text-muted-foreground">Can&apos;t find it? Check your spam or promotions folder.</p>
            </div>
          ) : resetSent ? (
            <div className="rounded-xl border border-success/40 bg-success/10 p-5 text-center">
              <Check className="mx-auto h-8 w-8 text-success" />
              <p className="mt-3 font-semibold">Check your inbox</p>
              <p className="mt-1 text-sm text-muted-foreground">If an account exists for {form.email.trim()}, a password reset link is on its way. It may take a minute and can land in spam.</p>
              <button type="button" onClick={() => switchMode('signin')} className="mt-4 text-sm font-semibold text-brand-ink hover:underline">
                Back to sign in
              </button>
            </div>
          ) : (
            <form onSubmit={submit} noValidate className="space-y-4">
              {errors.form ? (
                <div role="alert" className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive">
                  {errors.form}
                </div>
              ) : null}

              {mode === 'signup' ? <Field id="name" label="Full name" icon={UserIcon} autoComplete="name" placeholder="Ama Mensah" value={form.name} onChange={set('name')} error={errors.name} /> : null}

              <Field id="email" label="Email" icon={Mail} type="email" inputMode="email" autoComplete="email" autoCapitalize="none" spellCheck={false} placeholder="you@example.com" value={form.email} onChange={set('email')} error={errors.email} />

              {mode !== 'reset' ? (
                <div>
                  <Field
                    id="password"
                    label="Password"
                    icon={Lock}
                    type={showPw ? 'text' : 'password'}
                    autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                    placeholder={mode === 'signup' ? 'At least 8 characters' : 'Your password'}
                    value={form.password}
                    onChange={set('password')}
                    error={errors.password}
                    trailing={
                      <button type="button" onClick={() => setShowPw((v) => !v)} aria-label={showPw ? 'Hide password' : 'Show password'} className="grid h-9 w-9 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground">
                        {showPw ? <EyeOff className="h-[18px] w-[18px]" /> : <Eye className="h-[18px] w-[18px]" />}
                      </button>
                    }
                  />
                  {mode === 'signup' && form.password ? (
                    <div className="mt-2" aria-live="polite">
                      <div className="flex gap-1.5">
                        {[1, 2, 3, 4].map((i) => (
                          <span key={i} className={`h-1.5 flex-1 rounded-full transition-colors ${i <= strength.level ? strength.color : 'bg-muted'}`} />
                        ))}
                      </div>
                      <p className="mt-1 text-xs text-muted-foreground">Password strength: {strength.label}</p>
                    </div>
                  ) : null}
                  {mode === 'signin' ? (
                    <div className="mt-2 text-right">
                      <button type="button" onClick={() => switchMode('reset')} className="text-sm font-medium text-brand-ink hover:underline">
                        Forgot password?
                      </button>
                    </div>
                  ) : null}
                </div>
              ) : null}

              <button
                type="submit"
                disabled={loading}
                className="flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-foreground font-semibold text-background transition hover:opacity-90 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {busy === 'email' || busy === 'reset' ? <Loader2 className="h-5 w-5 animate-spin" /> : null}
                {mode === 'signin' ? 'Sign in' : mode === 'signup' ? 'Create account' : 'Send reset link'}
              </button>

              {mode === 'reset' ? (
                <button type="button" onClick={() => switchMode('signin')} className="block w-full text-center text-sm font-medium text-muted-foreground hover:text-foreground">
                  ← Back to sign in
                </button>
              ) : null}
            </form>
          )}

          <p className="mt-6 text-center text-xs leading-5 text-muted-foreground">
            By continuing you agree to our{' '}
            <Link href="/policies/privacy" className="underline underline-offset-2 hover:text-foreground">
              Privacy Policy
            </Link>{' '}
            and{' '}
            <Link href="/policies/cookies" className="underline underline-offset-2 hover:text-foreground">
              Cookie Policy
            </Link>
            .
          </p>
          <p className="mt-3 text-center text-sm">
            <Link href="/" className="font-medium text-muted-foreground hover:text-foreground">
              Continue as guest →
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}

export default function SignInPage() {
  return (
    <Suspense fallback={<div className="grid min-h-[60dvh] place-items-center"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /></div>}>
      <SignInInner />
    </Suspense>
  );
}
