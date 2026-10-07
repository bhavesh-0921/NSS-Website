import { UserRoundPlus } from 'lucide-react';
import { Field, Input } from '../ui/Form';

/**
 * The optional "who inspired you" block on the contribution form.
 *
 * The server treats this as all-or-nothing: if a volunteer is named, all four
 * fields (name, branch, roll number, mobile) must be present, because a partial
 * volunteer entry cannot be contacted or credited. Hiding the four fields behind
 * one toggle is what makes that rule obvious instead of surprising.
 */
export default function VolunteerBlock({ prompt, enabled, onToggle, value, onChange, errors = {} }) {
  const set = (key, v) => onChange({ ...value, [key]: v });

  return (
    <div className="mt-8 border-t border-lavender/50 pt-6">
      <label className="flex cursor-pointer items-start gap-3">
        <input
          type="checkbox"
          checked={enabled}
          onChange={(e) => onToggle(e.target.checked)}
          className="mt-0.5 h-4 w-4 shrink-0 accent-accent-600"
        />
        <span className="text-sm font-semibold text-ink">
          {prompt || 'A student volunteer who encouraged you? (optional)'}
          <span className="mt-1 block text-xs font-normal leading-relaxed text-mauve">
            We credit volunteers on the campaign wall of thanks. Leave this unticked if nobody asked you to contribute.
          </span>
        </span>
      </label>

      {enabled && (
        <div className="mt-5 border border-ink/10 bg-ink-50/70 p-5">
          <p className="flex items-center gap-2 font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-mauve">
            <UserRoundPlus className="h-3.5 w-3.5" /> Volunteer details
          </p>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <Field label="Volunteer name" required error={errors.volunteerName}>
              <Input
                value={value.name}
                onChange={(e) => set('name', e.target.value)}
                placeholder="Full name"
                className={errors.volunteerName ? 'border-red-400' : ''}
              />
            </Field>
            <Field label="Volunteer branch" required error={errors.volunteerBranch}>
              <Input
                value={value.branch}
                onChange={(e) => set('branch', e.target.value)}
                placeholder="e.g. Electronics & Communication"
                className={errors.volunteerBranch ? 'border-red-400' : ''}
              />
            </Field>
            <Field label="Volunteer roll number" required error={errors.volunteerRollNo}>
              <Input
                value={value.rollNo}
                onChange={(e) => set('rollNo', e.target.value)}
                placeholder="Enter their roll number"
                className={errors.volunteerRollNo ? 'border-red-400' : ''}
              />
            </Field>
            <Field label="Volunteer mobile" required error={errors.volunteerMobile}>
              <Input
                value={value.mobile}
                onChange={(e) => set('mobile', e.target.value)}
                placeholder="10-digit mobile number"
                inputMode="tel"
                className={errors.volunteerMobile ? 'border-red-400' : ''}
              />
            </Field>
          </div>
        </div>
      )}
    </div>
  );
}