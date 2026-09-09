import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { KeyRound, Mail, ShieldCheck } from 'lucide-react';
import { authApi } from '../api/endpoints';
import { useAuth } from '../context/AuthContext';
import { Logo } from '../components/layout/Navbar';
import Button from '../components/ui/Button';
import { Field, Input } from '../components/ui/Form';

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

export default function Login() {
  const { loginGoogle, loginDev } = useAuth();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [devConfig, setDevConfig] = useState({ enabled: false, googleClientId: null });
  const [form, setForm] = useState({ email: '', name: '', branch: '', year: '', studentId: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    authApi.config().then((c) => setDevConfig({ enabled: Boolean(c.devLoginEnabled), googleClientId: c.googleClientId })).catch(() => {});
  }, []);

  const next = params.get('next') || '/student';

  async function handleGoogle(credential) {
    await loginGoogle(credential);
    navigate(next, { replace: true });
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
              Use your official MMMUT Google account. Only <span className="font-semibold text-ink">@mmmut.ac.in</span>{' '}
              addresses can sign in — this keeps every record on the platform tied to a real student.
            </p>

            <div className="mt-7 rounded-3xl border border-lavender/50 bg-white p-7 shadow-card">
              <GoogleSignIn onSuccess={handleGoogle} />

              {!devConfig.googleClientId && (
                <div className="flex items-start gap-3 rounded-2xl bg-ink-50 p-4 text-xs leading-relaxed text-mauve">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-ink" />
                  <span>
                    Google Sign-In appears once the team sets <code className="font-mono">GOOGLE_CLIENT_ID</code> on the
                    server (see README → Google OAuth setup).
                  </span>
                </div>
              )}

              {devConfig.enabled && (
                <>
                  <div className="my-6 flex items-center gap-3 text-[11px] font-bold uppercase tracking-widest text-mauve/50">
                    <span className="h-px flex-1 bg-ink-50" /> development mode <span className="h-px flex-1 bg-ink-50" />
                  </div>
                  <form onSubmit={handleDev} className="space-y-4">
                    <Field label="MMMUT email" required>
                      <Input
                        type="email"
                        required
                        value={form.email}
                        onChange={(e) => setForm({ ...form, email: e.target.value })}
                        placeholder="you@mmmut.ac.in"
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
                  { icon: Mail, title: 'Authenticate', text: 'Verify with your @mmmut.ac.in Google account — no passwords on this platform.' },
                  { icon: ShieldCheck, title: 'Your service record is created', text: 'First login creates your profile. Add student ID, branch and year so organisers can verify you.' },
                  { icon: KeyRound, title: 'Participate & get recognised', text: 'Register for events, contribute to campaigns, and earn impact points for every verified action.' },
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
