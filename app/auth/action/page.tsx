'use client';

import { Suspense, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { AlertTriangle, CheckCircle2, Eye, EyeOff, KeyRound, Loader2, Lock, Mail } from 'lucide-react';

import { applyActionCode, auth, confirmPasswordReset, verifyPasswordResetCode } from '@/lib/firebase';
import { http } from '@/lib/api/http';

type State = 'working' | 'verified' | 'used' | 'failed' | 'unsupported';

/** Link in the branded verification email: /auth/action?mode=verifyEmail&oobCode=…&email=… */
function VerifyEmailHandler() {
  const params = useSearchParams();
  const mode = params.get('mode');
  const code = params.get('oobCode') || '';
  const email = params.get('email') || '';
  const [state, setState] = useState<State>(mode === 'verifyEmail' && code ? 'working' : 'unsupported');
  const [resendEmail, setResendEmail] = useState(email);
  const [resend, setResend] = useState<{ state: 'idle' | 'sending' | 'sent' | 'error'; message?: string }>({ state: 'idle' });
  const ran = useRef(false);

  useEffect(() => {
    if (mode !== 'verifyEmail' || !code || ran.current) return;
    ran.current = true; // codes are single-use: never apply twice (React strict mode runs effects twice in dev)
    applyActionCode(auth, code)
      .then(() => setState('verified'))
      .catch((err) => setState(err?.code === 'auth/invalid-action-code' || err?.code === 'auth/expired-action-code' ? 'used' : 'failed'));
  }, [mode, code]);

  const signInHref = `/signin?verified=1${email ? `&email=${encodeURIComponent(email)}` : ''}`;

  const sendAgain = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(resendEmail.trim())) {
      setResend({ state: 'error', message: 'Enter a valid email address.' });
      return;
    }
    setResend({ state: 'sending' });
    try {
      await http('/api/auth/send-verification/', { method: 'POST', body: { email: resendEmail.trim() }, allowGuest: false });
      setResend({ state: 'sent' });
    } catch (err: any) {
      setResend({ state: 'error', message: err?.data?.detail || 'We could not send the email right now. Please try again.' });
    }
  };

  return (
    <div className="grid min-h-[70dvh] place-items-center bg-section-alt px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-border bg-card p-7 text-center shadow-sm sm:p-9">
        {state === 'working' ? (
          <>
            <Loader2 className="mx-auto h-10 w-10 animate-spin text-brand-ink" />
            <h1 className="mt-4 text-xl font-bold">Verifying your email…</h1>
            <p className="mt-1 text-sm text-muted-foreground">This only takes a moment.</p>
          </>
        ) : state === 'verified' ? (
          <>
            <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-success/15">
              <CheckCircle2 className="h-9 w-9 text-success" />
            </span>
            <h1 className="mt-4 text-2xl font-bold">Email verified</h1>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">
              {email ? <><span className="font-semibold text-foreground">{email}</span> is confirmed. </> : 'Your email is confirmed. '}
              Your account is active: sign in with your email and password.
            </p>
            <Link href={signInHref} className="mt-6 inline-flex h-12 w-full items-center justify-center rounded-full bg-brand text-base font-bold text-brand-foreground transition hover:brightness-95">
              Sign in
            </Link>
          </>
        ) : (
          <>
            <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-brand/20">
              <AlertTriangle className="h-8 w-8 text-brand-ink" />
            </span>
            <h1 className="mt-4 text-2xl font-bold">
              {state === 'used' ? 'This link has expired' : state === 'unsupported' ? 'This link is not valid' : 'We could not verify your email'}
            </h1>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">
              {state === 'used'
                ? 'Verification links work once and expire after a few days. If you already verified, just sign in. Otherwise send yourself a new link.'
                : state === 'unsupported'
                  ? 'The link may be incomplete. Copy the whole link from the email, or send yourself a new one.'
                  : 'Something went wrong on our side. Please try the link again, or send yourself a new one.'}
            </p>

            <form onSubmit={sendAgain} noValidate className="mt-6 space-y-3 text-left">
              <label htmlFor="resend-email" className="text-sm font-medium">Email</label>
              <input
                id="resend-email"
                type="email"
                value={resendEmail}
                onChange={(e) => setResendEmail(e.target.value)}
                autoComplete="email"
                className="h-11 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-brand/30"
                placeholder="you@example.com"
              />
              {resend.state === 'sent' ? (
                <p role="status" className="rounded-lg bg-success/10 px-3 py-2 text-sm text-success">If an unverified account uses this email, a new link is on its way.</p>
              ) : resend.state === 'error' ? (
                <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">{resend.message}</p>
              ) : null}
              <button
                type="submit"
                disabled={resend.state === 'sending' || resend.state === 'sent'}
                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-brand text-sm font-bold text-brand-foreground transition hover:brightness-95 disabled:opacity-60"
              >
                {resend.state === 'sending' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Mail className="h-4 w-4" />}
                Send a new verification link
              </button>
            </form>
            <Link href={signInHref} className="mt-3 inline-flex h-11 w-full items-center justify-center rounded-full border border-border text-sm font-semibold transition hover:border-foreground">
              Go to sign in
            </Link>
          </>
        )}
      </div>
    </div>
  );
}

function strength(pw: string) {
  let score = 0;
  if (pw.length >= 8) score++;
  if (pw.length >= 12) score++;
  if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) score++;
  if (/\d/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw)) score++;
  const level = Math.min(4, score);
  return { level, label: ['Too weak', 'Weak', 'Fair', 'Good', 'Strong'][level] };
}

/** Link in the branded password reset email: /auth/action?mode=resetPassword&oobCode=…&email=… */
function ResetPasswordHandler() {
  const params = useSearchParams();
  const code = params.get('oobCode') || '';
  const [state, setState] = useState<'checking' | 'form' | 'saving' | 'done' | 'expired' | 'failed'>(code ? 'checking' : 'expired');
  const [email, setEmail] = useState(params.get('email') || '');
  const [pw, setPw] = useState('');
  const [pw2, setPw2] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const [resend, setResend] = useState<{ state: 'idle' | 'sending' | 'sent' | 'error'; message?: string }>({ state: 'idle' });

  useEffect(() => {
    if (!code) return;
    verifyPasswordResetCode(auth, code)
      .then((accountEmail) => {
        if (accountEmail) setEmail(accountEmail);
        setState('form');
      })
      .catch((err) => setState(err?.code === 'auth/invalid-action-code' || err?.code === 'auth/expired-action-code' ? 'expired' : 'failed'));
  }, [code]);

  const s = strength(pw);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (pw.length < 8) return setError('Use at least 8 characters.');
    if (pw !== pw2) return setError("The two passwords don't match.");
    setState('saving');
    try {
      await confirmPasswordReset(auth, code, pw);
      setState('done');
    } catch (err: any) {
      if (err?.code === 'auth/weak-password') {
        setError('Choose a stronger password.');
        setState('form');
      } else if (err?.code === 'auth/invalid-action-code' || err?.code === 'auth/expired-action-code') {
        setState('expired');
      } else {
        setError('Something went wrong. Please try again.');
        setState('form');
      }
    }
  };

  const sendAgain = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      setResend({ state: 'error', message: 'Enter a valid email address.' });
      return;
    }
    setResend({ state: 'sending' });
    try {
      await http('/api/auth/send-password-reset/', { method: 'POST', body: { email: email.trim() }, allowGuest: false });
      setResend({ state: 'sent' });
    } catch (err: any) {
      setResend({ state: 'error', message: err?.data?.detail || 'We could not send the email right now. Please try again.' });
    }
  };

  const signInHref = `/signin?reset=1${email ? `&email=${encodeURIComponent(email)}` : ''}`;
  const input = 'h-11 w-full rounded-lg border border-input bg-background pl-10 pr-10 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-brand/30';

  if (state === 'checking') {
    return (
      <>
        <Loader2 className="mx-auto h-10 w-10 animate-spin text-brand-ink" />
        <h1 className="mt-4 text-xl font-bold">Checking your link…</h1>
      </>
    );
  }

  if (state === 'done') {
    return (
      <>
        <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-success/15">
          <CheckCircle2 className="h-9 w-9 text-success" />
        </span>
        <h1 className="mt-4 text-2xl font-bold">Password updated</h1>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">You can now sign in{email ? <> as <span className="font-semibold text-foreground">{email}</span></> : null} with your new password.</p>
        <Link href={signInHref} className="mt-6 inline-flex h-12 w-full items-center justify-center rounded-full bg-brand text-base font-bold text-brand-foreground transition hover:brightness-95">
          Sign in
        </Link>
      </>
    );
  }

  if (state === 'expired' || state === 'failed') {
    return (
      <>
        <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-brand/20">
          <AlertTriangle className="h-8 w-8 text-brand-ink" />
        </span>
        <h1 className="mt-4 text-2xl font-bold">{state === 'expired' ? 'This reset link has expired' : 'We could not open this link'}</h1>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">
          {state === 'expired' ? 'Reset links work once and expire after about an hour. Send yourself a new one below.' : 'Please try the link again, or send yourself a new one.'}
        </p>
        <form onSubmit={sendAgain} noValidate className="mt-6 space-y-3 text-left">
          <label htmlFor="reset-email" className="text-sm font-medium">Email</label>
          <input id="reset-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" placeholder="you@example.com" className="h-11 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-brand/30" />
          {resend.state === 'sent' ? (
            <p role="status" className="rounded-lg bg-success/10 px-3 py-2 text-sm text-success">If an account uses this email, a new reset link is on its way.</p>
          ) : resend.state === 'error' ? (
            <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">{resend.message}</p>
          ) : null}
          <button type="submit" disabled={resend.state === 'sending' || resend.state === 'sent'} className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-brand text-sm font-bold text-brand-foreground transition hover:brightness-95 disabled:opacity-60">
            {resend.state === 'sending' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Mail className="h-4 w-4" />}
            Send a new reset link
          </button>
        </form>
        <Link href="/signin" className="mt-3 inline-flex h-11 w-full items-center justify-center rounded-full border border-border text-sm font-semibold transition hover:border-foreground">
          Back to sign in
        </Link>
      </>
    );
  }

  return (
    <>
      <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-brand/20">
        <KeyRound className="h-8 w-8 text-brand-ink" />
      </span>
      <h1 className="mt-4 text-2xl font-bold">Choose a new password</h1>
      {email ? <p className="mt-2 text-sm text-muted-foreground">For <span className="font-semibold text-foreground">{email}</span></p> : null}
      <form onSubmit={save} noValidate className="mt-6 space-y-4 text-left">
        <div>
          <label htmlFor="new-password" className="text-sm font-medium">New password</label>
          <div className="relative mt-1.5">
            <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input id="new-password" type={show ? 'text' : 'password'} value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="new-password" autoFocus placeholder="At least 8 characters" className={input} />
            <button type="button" onClick={() => setShow((v) => !v)} aria-label={show ? 'Hide password' : 'Show password'} className="absolute right-2 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-md text-muted-foreground hover:text-foreground">
              {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          {pw ? (
            <div className="mt-2 flex items-center gap-2" aria-live="polite">
              <div className="flex flex-1 gap-1">
                {[0, 1, 2, 3].map((i) => (
                  <span key={i} className={`h-1.5 flex-1 rounded-full ${i < s.level ? (s.level <= 1 ? 'bg-destructive' : s.level === 2 ? 'bg-amber-500' : 'bg-success') : 'bg-muted'}`} />
                ))}
              </div>
              <span className="text-xs text-muted-foreground">{s.label}</span>
            </div>
          ) : null}
        </div>
        <div>
          <label htmlFor="confirm-password" className="text-sm font-medium">Confirm new password</label>
          <div className="relative mt-1.5">
            <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input id="confirm-password" type={show ? 'text' : 'password'} value={pw2} onChange={(e) => setPw2(e.target.value)} autoComplete="new-password" className={input} />
          </div>
        </div>
        {error ? <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</p> : null}
        <button type="submit" disabled={state === 'saving'} className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-brand text-base font-bold text-brand-foreground transition hover:brightness-95 disabled:opacity-60">
          {state === 'saving' ? <Loader2 className="h-5 w-5 animate-spin" /> : null}
          Save new password
        </button>
      </form>
    </>
  );
}

function ActionHandler() {
  const mode = useSearchParams().get('mode');
  if (mode === 'resetPassword') {
    return (
      <div className="grid min-h-[70dvh] place-items-center bg-section-alt px-4 py-12">
        <div className="w-full max-w-md rounded-2xl border border-border bg-card p-7 text-center shadow-sm sm:p-9">
          <ResetPasswordHandler />
        </div>
      </div>
    );
  }
  return <VerifyEmailHandler />;
}

export default function AuthActionPage() {
  return (
    <Suspense fallback={<div className="grid min-h-[70dvh] place-items-center"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /></div>}>
      <ActionHandler />
    </Suspense>
  );
}
