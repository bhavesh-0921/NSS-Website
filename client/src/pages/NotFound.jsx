import { Compass } from 'lucide-react';
import Button from '../components/ui/Button';

export default function NotFound() {
  return (
    <div className="container-page flex flex-col items-center gap-5 py-32 text-center">
      <div className="grid h-14 w-14 place-items-center rounded-full bg-accent-50 text-accent-500">
        <Compass className="h-7 w-7" />
      </div>
      <p className="font-mono text-xs font-bold uppercase tracking-[0.3em] text-mauve/70">404 — Page not found</p>
      <h1 className="font-display text-3xl font-bold text-ink sm:text-4xl">This road doesn't lead anywhere yet.</h1>
      <p className="max-w-md text-sm text-mauve">
        The page you're looking for may have moved, or it never existed. Head back and explore events instead.
      </p>
      <div className="flex gap-3">
        <Button to="/">Back home</Button>
        <Button to="/events" variant="outline">Browse events</Button>
      </div>
    </div>
  );
}
