'use client';

import { Suspense, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { AlertTriangle, CheckCircle2, Loader2, Mail } from 'lucide-react';

import { applyActionCode, auth } from '@/lib/firebase';
import { http } from '@/lib/api/http';

type State = 'working' | 'verified' | 'used' | 'failed' | 'unsupported';

/** Landing page for the link in the branded verification email: /auth/action?mode=verifyEmail&oobCode=…&email=… */
function ActionHandler() {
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

export default function AuthActionPage() {
  return (
    <Suspense fallback={<div className="grid min-h-[70dvh] place-items-center"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /></div>}>
      <ActionHandler />
    </Suspense>
  );
}
