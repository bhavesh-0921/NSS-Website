export function fmtDate(d, opts = {}) {
  if (!d) return '—';
  return new Date(d).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    ...opts,
  });
}

export function fmtDateTime(d) {
  if (!d) return '—';
  return new Date(d).toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function fmtDay(d) {
  if (!d) return { day: '—', month: '' };
  const dt = new Date(d);
  return {
    day: dt.getDate(),
    month: dt.toLocaleDateString('en-IN', { month: 'short' }),
    year: dt.getFullYear(),
  };
}

export function dateRange(start, end) {
  if (!start) return '';
  const s = new Date(start);
  const e = end ? new Date(end) : null;
  const sameDay = e && s.toDateString() === e.toDateString();
  if (!e || sameDay) return fmtDate(s);
  const sameMonth = s.getMonth() === e.getMonth() && s.getFullYear() === e.getFullYear();
  if (sameMonth) return `${s.getDate()}–${e.getDate()} ${fmtDate(s, { day: undefined })}`.replace('  ', ' ');
  return `${fmtDate(s)} → ${fmtDate(e)}`;
}

export function timeRange(start, end) {
  if (!start) return '';
  const opts = { hour: 'numeric', minute: '2-digit' };
  const s = new Date(start).toLocaleTimeString('en-IN', opts);
  const e = end ? new Date(end).toLocaleTimeString('en-IN', opts) : '';
  return e ? `${s} – ${e}` : s;
}

export function inr(n) {
  if (n === null || n === undefined) return '₹0';
  return `₹${Number(n).toLocaleString('en-IN')}`;
}
