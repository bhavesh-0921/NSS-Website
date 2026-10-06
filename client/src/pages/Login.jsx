import { useEffect, useRef, useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { KeyRound, Mail, ShieldCheck } from 'lucide-react';
import { createClient } from '@supabase/supabase-js';
import { authApi } from '../api/endpoints';
import { useAuth } from '../context/AuthContext';
import { Logo } from '../components/layout/Navbar';
import Button from '../components/ui/Button';
import { Field, Input } from '../components/ui/Form';
import { LoadingState } from '../components/ui/States';

/** Official Google Identity Services button (only when the server has a client id). */
function GoogleSignIn({ onSuccess }) {
  const [clientId, setClientId] = useState(null);
  const [error, setError] = useState(null);
  const divRef = useRef(null);

  useEffect(() => {
    authApi.config().then((c) => setClientId(c.googleClientId)).catch(() => {});
  }, []);

  useEffect(() => {
    if (!clientId) return undefined;
    const render = () => {
      try {
        window.google.accounts.id.initialize({
          client_id: clientId,
          callback: async (resp) => {
            try {
              setError(null);
              await onSuccess(resp.credential);
            } catch (e) {
              setError(e.message);
            }
          },
        });
        window.google.accounts.id.renderButton(divRef.current, {
          theme: 'outline',
          size: 'large',
          width: 340,
          text: 'continue_with',
          shape: 'pill',
        });
      } catch {
        setError('Google Sign-In failed to initialise');
      }
    };
    if (window.google?.accounts?.id) {
      render();
      return undefined;
    }
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.onload = render;
    script.onerror = () => setError('Could not load Google Sign-In (offline?)');
    document.head.appendChild(script);
    return () => script.remove();
  }, [clientId, onSuccess]);

  if (!clientId) return null;
  return (
    <div className="flex flex-col items-center gap-2">
      <div ref={divRef} />
      {error && <p className="text-xs font-semibold text-red-600">{error}</p>}
    </div>
  );
}

/**
 * Supabase email magic-link / OTP sign-in (free tier — no card, no Google app).
 * 1) User enters their email → Supabase emails a 6-digit code.
 * 2) User enters the code → we exchange it for a Supabase session and pass its
 *    access token to our server, which verifies it and issues our own cookie.
 */
function SupabaseSignIn({ onSuccess }) {
  const [cfg, setCfg] = useState({ url: null, anon: null });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const clientRef = useRef(null);
  const onSuccessRef = useRef(onSuccess);
  const consumedRef = useRef(false);

  useEffect(() => {
    Promise.resolve(authApi.config()).then((c) => setCfg({ url: c.supabaseUrl, anon: c.supabaseAnonKey })).catch(() => {});
  }, []);

  useEffect(() => {
    onSuccessRef.current = onSuccess;
  }, [onSuccess]);

  function client() {
    if (!clientRef.current && cfg.url && cfg.anon) {
      clientRef.current = createClient(cfg.url, cfg.anon);
    }
    return clientRef.current;
  }

  // Google (and any other OAuth) comes back to this page with tokens in the
  // URL hash. supabase-js consumes it into a session automatically — pick it
  // up, hand the access token to our server, then scrub the URL clean.
  useEffect(() => {
    const supa = client();
    if (!supa) return undefined;
    const url = window.location.href;
    if (!url.includes('access_token=') && !url.includes('error=')) return undefined;
    supa.auth.getSession().then(async ({ data }) => {
      const session = data?.session;
      if (session && !consumedRef.current) {
        consumedRef.current = true;
        window.history.replaceState({}, '', window.location.pathname + window.location.search);
        try {
          await onSuccessRef.current(session.access_token);
        } catch (e) {
          setError(e.message);
        }
      }
    }).catch(() => {});
    return undefined;
  }, [cfg.url, cfg.anon]);

  async function signInGoogle() {
    setError(null);
    setBusy(true);
    try {
      // Open sign-in: any Google account is accepted. The server decides the
      // role (ADMIN_EMAILS) — there is no domain allowlist.
      const { error: e } = await client().auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: window.location.origin + window.location.pathname,
          queryParams: { prompt: 'select_account' },
        },
      });
      if (e) throw new Error(e.message);
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  }

  if (!cfg.url || !cfg.anon) {
    return (
      <div className="flex items-start gap-3 rounded-2xl bg-ink-50 p-4 text-xs leading-relaxed text-mauve">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-ink" />
        <span>Sign-in is being configured. Please contact the NSS team if this persists.</span>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <Button type="button" variant="outline" className="w-full" size="lg" disabled={busy} onClick={signInGoogle}>
        <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
          <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.27-4.74 3.27-8.1Z" />
          <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.65l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23Z" />
          <path fill="#FBBC05" d="M5.84 14.11a6.6 6.6 0 0 1 0-4.22V7.05H2.18a11 11 0 0 0 0 9.9l3.66-2.84Z" />
          <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.05l3.66 2.84C6.71 7.31 9.14 5.38 12 5.38Z" />
        </svg>
        {busy ? 'Redirecting…' : 'Continue with Google'}
      </Button>
      {error && <p className="rounded-xl bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-600">{error}</p>}
      <p className="text-[11px] leading-relaxed text-mauve/70">
        Continue with the Google account you want on your service record — no
        password, no email codes.
      </p>
    </div>
  );
}

export default function Login() {
  const { loginGoogle, loginSupabase, loginDev, user, loading } = useAuth();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [devConfig, setDevConfig] = useState({ enabled: false, authMode: '', googleClientId: null });
  const [form, setForm] = useState({ email: '', name: '', branch: '', year: '', studentId: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    authApi.config().then((c) => setDevConfig({ enabled: Boolean(c.devLoginEnabled), authMode: c.authMode || '', googleClientId: c.googleClientId })).catch(() => {});
  }, []);

  const next = params.get('next') || '/student';

  // An already-signed-in person never sees the sign-in form: a bookmarked
  // /login, a back-button landing, or a return from OAuth all bounce straight
  // to their destination — honouring ?next= exactly like the handlers below.
  if (loading) return <LoadingState label="Checking your session…" />;
  if (user) return <Navigate to={next} replace />;

  async function handleGoogle(credential) {
    await loginGoogle(credential);
    navigate(next, { replace: true });
  }

  async function handleSupabase(accessToken) {
    const user = await loginSupabase(accessToken);
    // Staff land straight in the operations console; students go to their
    // service record where they can register for events and campaigns.
    const staffHome = user?.role === 'admin' ? '/admin' : '/student';
    navigate(params.get('next') || staffHome, { replace: true });
  }

  async function handleDev(e) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await loginDev({
        email: form.email,
        name: form.name || undefined,
        branch: form.branch || undefined,
        year: form.year || undefined,
        studentId: form.studentId || undefined,
      });
      navigate(next, { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="bg-paper">
      <div className="container-page flex min-h-[80vh] max-w-5xl items-center py-14">
        <div className="grid w-full gap-12 lg:grid-cols-2 lg:items-center">
          {/* left: sign-in */}
          <div className="mx-auto w-full max-w-md">
            <Logo />
            <h1 className="mt-6 font-display text-3xl font-bold text-ink">Sign in to NSS MMMUT</h1>
            <p className="mt-2 text-sm leading-relaxed text-mauve">
              Anyone with a Google account can sign in — your profile is created automatically on first login.
            </p>

            <div className="mt-7 rounded-3xl border border-lavender/50 bg-white p-7 shadow-card">
              {devConfig.authMode === 'google' && <GoogleSignIn onSuccess={handleGoogle} />}
              {devConfig.authMode === 'supabase' && <SupabaseSignIn onSuccess={handleSupabase} />}

              {!devConfig.authMode && (
                <div className="flex items-start gap-3 rounded-2xl bg-ink-50 p-4 text-xs leading-relaxed text-mauve">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-ink" />
                  <span>Sign-in is being configured. Please contact the NSS team.</span>
                </div>
              )}

              {devConfig.enabled && (
                <>
                  <div className="my-6 flex items-center gap-3 text-[11px] font-bold uppercase tracking-widest text-mauve/50">
                    <span className="h-px flex-1 bg-ink-50" /> development mode <span className="h-px flex-1 bg-ink-50" />
                  </div>
                  <form onSubmit={handleDev} className="space-y-4">
                    <Field label="Email" required>
                      <Input
                        type="email"
                        required
                        value={form.email}
                        onChange={(e) => setForm({ ...form, email: e.target.value })}
                        placeholder="you@example.com"
                        autoComplete="email"
                      />
                    </Field>
                    <div className="grid grid-cols-2 gap-3">
                      <Field label="Name">
                        <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Full name" />
                      </Field>
                      <Field label="Student ID">
                        <Input value={form.studentId} onChange={(e) => setForm({ ...form, studentId: e.target.value })} placeholder="e.g. 2301318" />
                      </Field>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <Field label="Branch">
                        <Input value={form.branch} onChange={(e) => setForm({ ...form, branch: e.target.value })} placeholder="e.g. CSE" />
                      </Field>
                      <Field label="Year">
                        <Input value={form.year} onChange={(e) => setForm({ ...form, year: e.target.value })} placeholder="e.g. 2nd Year" />
                      </Field>
                    </div>
                    {error && <p className="rounded-xl bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-600">{error}</p>}
                    <Button type="submit" disabled={busy} className="w-full" size="lg">
                      <KeyRound className="h-4 w-4" /> {busy ? 'Signing in…' : 'Continue (dev login)'}
                    </Button>
                    <p className="text-[11px] leading-relaxed text-mauve/70">
                      Dev login exists only while <code className="font-mono">ENABLE_DEV_LOGIN=true</code>. The production
                      server refuses to start with it enabled. Admin access: use an email listed in{' '}
                      <code className="font-mono">ADMIN_EMAILS</code>.
                    </p>
                  </form>
                </>
              )}
            </div>
          </div>

          {/* right: what happens next */}
          <div className="hidden lg:block">
            <div className="rounded-3xl bg-ink-900 p-9 text-white">
              <p className="font-mono text-[11px] font-bold uppercase tracking-[0.24em] text-accent-400">What happens next</p>
              <ol className="mt-6 space-y-6">
                {[
                  { icon: Mail, title: 'Authenticate', text: 'Verify with your Google account — no passwords on this platform.' },
                  { icon: ShieldCheck, title: 'Your service record is created', text: 'First login creates your profile. Add student ID, branch and year so organisers can verify you.' },
                  { icon: KeyRound, title: 'Participate & get recognised', text: 'Register for events, contribute to campaigns, and keep a verified record of every action.' },
                ].map((s, i) => (
                  <li key={s.title} className="flex gap-4">
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white/10 text-accent-400">
                      <s.icon className="h-4 w-4" />
                    </span>
                    <div>
                      <p className="font-display font-bold">
                        <span className="mr-2 font-mono text-xs text-accent-400">0{i + 1}</span>
                        {s.title}
                      </p>
                      <p className="mt-1 text-sm leading-relaxed text-white/65">{s.text}</p>
                    </div>
                  </li>
                ))}
              </ol>
              <p className="mt-8 border-t border-white/10 pt-5 text-sm text-white/50">
                Just exploring? <Link to="/events" className="font-semibold text-accent-400 hover:underline">Browse events</Link> without signing in.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
