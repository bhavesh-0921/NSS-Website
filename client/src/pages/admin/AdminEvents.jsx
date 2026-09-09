import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Settings2, Users, XCircle } from 'lucide-react';
import useApi from '../../hooks/useApi';
import { adminApi } from '../../api/endpoints';
import Button from '../../components/ui/Button';
import StatusPill from '../../components/ui/StatusPill';
import { EmptyState, ErrorState, LoadingState } from '../../components/ui/States';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import { dateRange } from '../../lib/format';

export default function AdminEvents() {
  const { data, loading, error, refetch } = useApi(() => adminApi.events(), []);
  const [mutate, setMutate] = useState({ busy: false, error: null });
  const [confirmDelete, setConfirmDelete] = useState(null);

  async function toggleRegistration(e) {
    setMutate({ busy: true, error: null });
    try {
      await adminApi.updateEvent(e._id, { registrationOpen: !e.registrationOpen });
      refetch();
    } catch (err) {
      setMutate({ busy: false, error: err.message });
    } finally {
      setMutate((m) => ({ ...m, busy: false }));
    }
  }

  async function remove() {
    const e = confirmDelete;
    if (!e) return;
    setMutate({ busy: true, error: null });
    try {
      await adminApi.deleteEvent(e._id);
      setConfirmDelete(null);
      refetch();
    } catch (err) {
      setMutate({ busy: false, error: err.message });
    } finally {
      setMutate((m) => ({ ...m, busy: false }));
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-ink sm:text-3xl">Events</h1>
          <p className="mt-1 text-sm text-mauve">Create events, open and close registration, and verify attendance.</p>
        </div>
        <Button to="/admin/events/create">
          <Plus className="h-4 w-4" /> Create event
        </Button>
      </div>

      {mutate.error && <p className="rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-600">{mutate.error}</p>}
      {loading && <LoadingState label="Loading events…" />}
      {error && <ErrorState error={error} onRetry={refetch} />}

      {!loading && !error && data.items.length === 0 && (
        <EmptyState title="No events yet" text="Create the first event to get the directory going." action={<Button to="/admin/events/create" size="sm">Create event</Button>} />
      )}

      {!loading && !error && data.items.length > 0 && (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[760px] text-sm">
            <thead>
              <tr className="border-b border-lavender/50 text-left text-[11px] font-bold uppercase tracking-wider text-mauve/70">
                <th className="px-5 py-3.5">Event</th>
                <th className="px-4 py-3.5">Dates</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-4 py-3.5">Registered</th>
                <th className="px-4 py-3.5">Registration</th>
                <th className="px-4 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-lavender/50">
              {data.items.map((e) => (
                <tr key={e._id} className={`align-middle ${e.isCancelled ? 'opacity-50' : ''}`}>
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-3">
                      <img src={e.image || '/images/hero-welcome.jpg'} alt="" className="h-10 w-14 shrink-0 rounded-lg object-cover" />
                      <div className="min-w-0">
                        <Link to={`/admin/events/${e._id}/participants`} className="block max-w-[260px] truncate font-semibold text-ink hover:text-accent-700">
                          {e.title}
                        </Link>
                        <p className="text-xs text-mauve/70">{e.category}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3.5 text-xs text-mauve">{dateRange(e.startDate, e.endDate)}</td>
                  <td className="px-4 py-3.5">
                    <span className="rounded-full bg-ink-50 px-2.5 py-1 text-[11px] font-bold capitalize text-ink/70">{e.computedStatus}</span>
                  </td>
                  <td className="px-4 py-3.5 font-mono text-xs text-ink/70">
                    {e.registeredCount}{e.capacity ? `/${e.capacity}` : ''}
                  </td>
                  <td className="px-4 py-3.5">
                    <button
                      onClick={() => toggleRegistration(e)}
                      disabled={mutate.busy || e.computedStatus === 'completed'}
                      className={`relative h-6 w-11 rounded-full transition disabled:opacity-40 ${e.registrationOpen ? 'bg-emerald-500' : 'bg-lavender'}`}
                      aria-label={e.registrationOpen ? 'Close registration' : 'Open registration'}
                    >
                      <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${e.registrationOpen ? 'left-[22px]' : 'left-0.5'}`} />
                    </button>
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="flex justify-end gap-1.5">
                      <Link
                        to={`/admin/events/${e._id}/participants`}
                        className="inline-flex items-center gap-1.5 rounded-full bg-accent-50 px-3 py-1.5 text-xs font-bold text-accent-700 hover:bg-accent-100"
                      >
                        <Users className="h-3.5 w-3.5" /> Attendance
                      </Link>
                      <Link
                        to={`/admin/events/${e._id}/edit`}
                        className="grid h-7 w-7 place-items-center rounded-full text-mauve/70 transition hover:bg-ink-50 hover:text-ink"
                        aria-label={`Edit ${e.title}`}
                      >
                        <Settings2 className="h-4 w-4" />
                      </Link>
                      {!e.isCancelled && (
                        <button
                          onClick={() => setConfirmDelete(e)}
                          className="grid h-7 w-7 place-items-center rounded-full text-mauve/70 transition hover:bg-red-50 hover:text-red-600"
                          aria-label={`Cancel or delete ${e.title}`}
                        >
                          <XCircle className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(confirmDelete)}
        onClose={() => setConfirmDelete(null)}
        onConfirm={remove}
        busy={mutate.busy}
        title={confirmDelete?.registeredCount > 0 ? 'Cancel event' : 'Delete event'}
        body={
          confirmDelete?.registeredCount > 0
            ? `"${confirmDelete.title}" has ${confirmDelete.registeredCount} registrations — it will be CANCELLED (not deleted) so records stay intact.`
            : `Delete "${confirmDelete?.title}"? This cannot be undone.`
        }
        confirmLabel={confirmDelete?.registeredCount > 0 ? 'Cancel event' : 'Delete'}
      />
    </div>
  );
}
