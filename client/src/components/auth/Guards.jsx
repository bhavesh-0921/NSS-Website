import { Link, Navigate, useLocation } from 'react-router-dom';
import { ShieldX } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { LoadingState } from '../ui/States';
import Button from '../ui/Button';

export function RequireAuth({ children }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <LoadingState label="Checking your session…" />;
  if (!user) {
    const next = encodeURIComponent(location.pathname + location.search);
    return <Navigate to={`/login?next=${next}`} replace />;
  }
  return children;
}

export function RequireRole({ children }) {
  const { user, loading, isStaff } = useAuth();
  const location = useLocation();
  if (loading) return <LoadingState label="Checking your session…" />;
  if (!user) {
    const next = encodeURIComponent(location.pathname + location.search);
    return <Navigate to={`/login?next=${next}`} replace />;
  }
  if (!isStaff) {
    return (
      <div className="container-page flex flex-col items-center gap-4 py-28 text-center">
        <div className="grid h-14 w-14 place-items-center rounded-full bg-red-50 text-red-500">
          <ShieldX className="h-7 w-7" />
        </div>
        <h1 className="font-display text-2xl font-bold text-ink">Staff access only</h1>
        <p className="max-w-md text-sm text-mauve">
          Your account ({user.email}) does not have coordinator or admin rights. If you are on the NSS core team, ask an
          existing admin to add your email to <code className="rounded bg-ink-50 px-1.5 py-0.5 font-mono text-xs">ADMIN_EMAILS</code>.
        </p>
        <Button to="/">Back to home</Button>
      </div>
    );
  }
  return children;
}
