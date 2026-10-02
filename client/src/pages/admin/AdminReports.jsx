import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Download, FileSpreadsheet, Plus } from 'lucide-react';
import useApi from '../../hooks/useApi';
import { adminApi } from '../../api/endpoints';
import Button from '../../components/ui/Button';
import ImageUploadField from '../../components/ui/ImageUploadField';
import { Field, Input, Select, Textarea } from '../../components/ui/Form';
import { ErrorState, LoadingState } from '../../components/ui/States';
import { fmtDateTime } from '../../lib/format';

const EXPORTS = [
  { what: 'students', label: 'Students', desc: 'All accounts with verified points and activities.' },
  { what: 'registrations', label: 'Registrations', desc: 'Every event registration with attendance and verification state.' },
  { what: 'contributions', label: 'Contributions', desc: 'Campaign contributions with payment, collection and verification state.' },
  { what: 'impact-records', label: 'Impact records', desc: 'Every point awarded, with its source and verifier.' },
];

export default function AdminReports() {
  const { data: audit, loading: auditLoading } = useApi(() => adminApi.auditLogs(40), []);
  const { data: reports, error: reportsError, refetch: refetchReports } = useApi(() => adminApi.reports(), []);
  const [reportForm, setReportForm] = useState(null);
  const [reportSave, setReportSave] = useState({ busy: false, error: null });

  async function handleSaveReport(e) {
    e.preventDefault();
    setReportSave({ busy: true, error: null });
    try {
      if (reportForm._id) await adminApi.updateReport(reportForm._id, reportForm);
      else await adminApi.createReport(reportForm);
      setReportForm(null);
      refetchReports();
    } catch (err) {
      setReportSave({ busy: false, error: err.message });
      return;
    }
    setReportSave({ busy: false, error: null });
  }

  async function handleDeleteReport(r) {
    if (!window.confirm(`Delete "${r.title} (${r.year})"?`)) return;
    await adminApi.deleteReport(r._id);
    refetchReports();
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-2xl font-bold text-ink sm:text-3xl">Reports & Exports</h1>
        <p className="mt-1 text-sm text-mauve">
          The database is the source of truth — exports generate directly from it, never from copied spreadsheets.
        </p>
      </div>

      {/* exports */}
      <section>
        <h2 className="font-display text-lg font-bold text-ink">CSV exports</h2>
        <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {EXPORTS.map((x) => (
            <a
              key={x.what}
              href={`/api/admin/export/${x.what}`}
              className="card group flex flex-col p-5 transition hover:-translate-y-0.5 hover:border-accent-200 hover:shadow-pop"
            >
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-accent-50 text-accent-600 transition group-hover:bg-accent-600 group-hover:text-white">
                <FileSpreadsheet className="h-5 w-5" />
              </span>
              <p className="mt-3 font-display text-base font-bold text-ink">{x.label}</p>
              <p className="mt-1 flex-1 text-xs leading-relaxed text-mauve">{x.desc}</p>
              <span className="mt-3 inline-flex items-center gap-1.5 text-xs font-bold text-accent-700">
                <Download className="h-3.5 w-3.5" /> Download .csv
              </span>
            </a>
          ))}
        </div>
        <p className="mt-2 text-xs text-mauve/70">
          Campaign-filtered contribution export is available on each campaign's management page.
        </p>
      </section>

      {/* homepage numbers now live with the rest of the homepage content */}
      <section className="card max-w-2xl p-6 sm:p-7">
        <h2 className="font-display text-lg font-bold text-ink">Homepage numbers</h2>
        <p className="mt-1 text-sm leading-relaxed text-mauve">
          The figures in the homepage <span className="font-semibold text-ink">“Impact, in numbers”</span> band are edited
          alongside the rest of the homepage, in{' '}
          <Link
            to="/admin/site"
            className="font-semibold text-accent-700 underline decoration-accent-600/30 underline-offset-4 hover:decoration-accent-600"
          >
            Site Content
          </Link>
          . Leave a field empty there to let it follow the live database count.
        </p>
      </section>

      {/* report archive */}
      <section>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-bold text-ink">Report archive</h2>
            <p className="mt-1 text-sm text-mauve">Annual / event / campaign reports on the public Reports page. Upload a cover photo and paste the PDF link.</p>
          </div>
          <Button size="sm" variant="outline" onClick={() => setReportForm({ title: '', year: '', type: 'annual', summary: '', coverImage: '', pdfUrl: '' })}>
            <Plus className="h-4 w-4" /> New report
          </Button>
        </div>
        {reportsError && <ErrorState error={reportsError} onRetry={refetchReports} className="mt-4" />}
        {reports?.items?.length > 0 && (
          <div className="card mt-3 overflow-x-auto">
            <table className="w-full min-w-[720px] text-sm">
              <thead>
                <tr className="border-b border-lavender/50 text-left text-[11px] font-bold uppercase tracking-wider text-mauve/70">
                  <th className="px-4 py-3">Report</th>
                  <th className="px-4 py-3">Year</th>
                  <th className="px-4 py-3">PDF</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-lavender/50">
                {reports.items.map((r) => (
                  <tr key={r._id}>
                    <td className="px-4 py-2.5">
                      <p className="font-semibold text-ink">{r.title}</p>
                      <p className="text-xs text-mauve/70">{r.type}</p>
                    </td>
                    <td className="px-4 py-2.5 text-xs text-mauve">{r.year}</td>
                    <td className="px-4 py-2.5 text-xs">{r.pdfUrl ? <span className="font-semibold text-emerald-600">linked</span> : <span className="text-mauve/60">pending</span>}</td>
                    <td className="px-4 py-2.5 text-right">
                      <div className="inline-flex gap-1.5">
                        <button onClick={() => setReportForm({ ...r })} className="rounded-full bg-ink-50 px-3 py-1.5 text-xs font-bold text-ink hover:bg-lavender/40">Edit</button>
                        <button onClick={() => handleDeleteReport(r)} className="rounded-full bg-ink-50 px-3 py-1.5 text-xs font-bold text-red-600 hover:bg-red-50">Delete</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {reportForm && (
          <form onSubmit={handleSaveReport} className="card mt-4 space-y-4 p-6">
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Title" required><Input required value={reportForm.title} onChange={(e) => setReportForm({ ...reportForm, title: e.target.value })} /></Field>
              <Field label="Year (e.g. 2025-26)" required><Input required value={reportForm.year} onChange={(e) => setReportForm({ ...reportForm, year: e.target.value })} /></Field>
              <Field label="Type">
                <Select value={reportForm.type} onChange={(e) => setReportForm({ ...reportForm, type: e.target.value })}>
                  <option value="annual">annual</option>
                  <option value="event">event</option>
                  <option value="campaign">campaign</option>
                </Select>
              </Field>
            </div>
            <ImageUploadField label="Cover photo" value={reportForm.coverImage} onChange={(url) => setReportForm({ ...reportForm, coverImage: url })} hint="Shown on the Reports page card." />
            <Field label="PDF URL" hint="Upload the PDF to Drive / hosting and paste the public link here.">
              <Input value={reportForm.pdfUrl} onChange={(e) => setReportForm({ ...reportForm, pdfUrl: e.target.value })} placeholder="https://…" />
            </Field>
            <Field label="Summary"><Textarea rows={2} value={reportForm.summary} onChange={(e) => setReportForm({ ...reportForm, summary: e.target.value })} /></Field>
            {reportSave.error && <p className="text-xs font-semibold text-red-600">{reportSave.error}</p>}
            <div className="flex gap-3">
              <Button type="submit" disabled={reportSave.busy}>{reportSave.busy ? 'Saving…' : reportForm._id ? 'Save changes' : 'Publish report'}</Button>
              <Button type="button" variant="outline" onClick={() => setReportForm(null)}>Cancel</Button>
            </div>
          </form>
        )}
      </section>

      {/* audit log */}
      <section>
        <h2 className="font-display text-lg font-bold text-ink">Audit trail</h2>
        <p className="mt-1 text-sm text-mauve">Every important state change is recorded — who did what, and when.</p>
        {auditLoading ? (
          <LoadingState className="py-8" label="Loading audit trail…" />
        ) : (
          <div className="card mt-3 overflow-x-auto">
            <table className="w-full min-w-[720px] text-sm">
              <thead>
                <tr className="border-b border-lavender/50 text-left text-[11px] font-bold uppercase tracking-wider text-mauve/70">
                  <th className="px-4 py-3">When</th>
                  <th className="px-4 py-3">Actor</th>
                  <th className="px-4 py-3">Action</th>
                  <th className="px-4 py-3">Entity</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-lavender/50">
                {(audit?.items || []).map((a) => (
                  <tr key={a._id}>
                    <td className="whitespace-nowrap px-4 py-2.5 text-xs text-mauve">{fmtDateTime(a.createdAt)}</td>
                    <td className="px-4 py-2.5 text-xs font-semibold text-ink/70">{a.actor?.name || 'system'}</td>
                    <td className="px-4 py-2.5"><span className="font-mono text-xs font-bold text-ink">{a.action}</span></td>
                    <td className="px-4 py-2.5 text-xs text-mauve/70">{a.entityType}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
