/**
 * The homepage "Impact, in numbers" band.
 *
 * ONE list, imported by the homepage and by Admin → Site Content, so the
 * numbers a visitor sees and the numbers an admin edits can never drift apart.
 *
 * - `key`   matches the API: GET /api/stats and PATCH /api/admin/stats.
 * - `label` is what the homepage prints under the numeral.
 * - `hint`  is admin-only guidance about what the live count actually counts.
 */
export const HOMEPAGE_STATS = [
  {
    key: 'studentsEngaged',
    label: 'Student volunteers',
    hint: 'Accounts registered on this platform.',
  },
  {
    key: 'eventsConducted',
    label: 'Events conducted',
    hint: 'Events that have finished, cancellations excluded.',
  },
  {
    key: 'peopleReached',
    label: 'People reached',
    hint: 'Summed from the impact figures organisers file per event.',
  },
  {
    key: 'contributionsVerified',
    label: 'Verified contributions',
    hint: 'Contributions an organiser has verified.',
  },
];

export const HOMEPAGE_STAT_KEYS = HOMEPAGE_STATS.map((s) => s.key);
