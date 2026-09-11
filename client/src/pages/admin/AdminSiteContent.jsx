import { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, Loader2, Plus, Trash2 } from 'lucide-react';
import { adminApi } from '../../api/endpoints';
import { useSite } from '../../context/SiteContext';
import Button from '../../components/ui/Button';
import ImageUploadField from '../../components/ui/ImageUploadField';
import { Field, Input, Textarea } from '../../components/ui/Form';
import { ErrorState } from '../../components/ui/States';
/**
 * Admin → Site Content. Edits everything on the public site that used to
 * live in code: the hero slides (photo + copy + buttons), the About section
 * photo, the YouTube video block, contact/socials and the Get Involved rows.
 * Saves go live immediately for every visitor — no redeploy.
 */
export default function AdminSiteContent() {
  const fallback = useSite();
  const [form, setForm] = useState(null);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const [loadError, setLoadError] = useState(null);

  useEffect(() => {
    let alive = true;
    adminApi
      .site()
      .then((res) => {
        if (!alive) return;
        setForm(res.site || {
          heroSlides: fallback.heroSlides.map((s) => ({
            image: s.image, kicker: s.kicker, title: s.title, description: s.description,
            primary: s.primary, secondary: s.secondary || null,
          })),
          about: {
            image: fallback.about.image, imageCaption: fallback.about.imageCaption,
            eyebrow: fallback.about.eyebrow, statement: fallback.about.statement,
            paragraphs: fallback.about.paragraphs, mottoText: fallback.about.mottoText,
            mottoLabel: fallback.about.mottoLabel,
          },
          video: fallback.video,
          contact: fallback.contact,
          socials: fallback.socials,
          footer: { blurb: fallback.footer.blurb },
          getInvolved: fallback.getInvolved,
        });
      })
      .catch((e) => alive && setLoadError(e));
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (loadError) return <ErrorState error={loadError} />;
  if (!form) return <p className="font-mono text-xs uppercase tracking-widest text-mauve">Loading site content…</p>;

  const set = (patch) => {
    setForm((f) => ({ ...f, ...patch }));
    setSaved(false);
  };
  const setSlide = (i, patch) =>
    set({ heroSlides: form.heroSlides.map((s, j) => (j === i ? { ...s, ...patch } : s)) });

  const moveSlide = (i, dir) => {
    const next = [...form.heroSlides];
    const j = i + dir;
    if (j < 0 || j >= next.length) return;
    [next[i], next[j]] = [next[j], next[i]];
    set({ heroSlides: next });
  };

  async function handleSave(e) {
    e.preventDefault();
    setBusy(true);
    try {
      await adminApi.updateSite(form);
      setSaved(true);
    } catch (err) {
      alert(err.message || 'Could not save');
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={handleSave} className="mx-auto max-w-4xl">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-ink">Site Content</h1>
          <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-mauve">
            The homepage hero, About photo, video, contact links and Get Involved rows — edited here, live for every visitor.
          </p>
        </div>
        <Button type="submit" disabled={busy} size="lg">
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : saved ? 'Saved ✓' : 'Save & publish'}
        </Button>
      </div>

      <h2 className="mt-10 font-display text-lg font-bold text-ink">Hero slides ({form.heroSlides.length})</h2>
      {form.heroSlides.map((s, i) => (
        <div key={i} className="mt-4 rounded-3xl border border-lavender/60 bg-white p-6 shadow-card">
          <div className="flex items-center justify-between">
            <p className="font-mono text-[11px] uppercase tracking-widest text-mauve">Slide {i + 1}</p>
            <div className="flex gap-1.5">
              <button type="button" onClick={() => moveSlide(i, -1)} aria-label="Move up" className="grid h-8 w-8 place-items-center rounded-full bg-ink-50 text-mauve hover:bg-lavender/40"><ArrowUp className="h-4 w-4" /></button>
              <button type="button" onClick={() => moveSlide(i, 1)} aria-label="Move down" className="grid h-8 w-8 place-items-center rounded-full bg-ink-50 text-mauve hover:bg-lavender/40"><ArrowDown className="h-4 w-4" /></button>
              <button
                type="button"
                onClick={() => set({ heroSlides: form.heroSlides.filter((_, j) => j !== i) })}
                aria-label="Remove slide"
                className="grid h-8 w-8 place-items-center rounded-full bg-ink-50 text-red-600 hover:bg-red-50"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>
          <div className="mt-4 grid gap-5">
            <ImageUploadField label="Photo" value={s.image} onChange={(url) => setSlide(i, { image: url })} hint="Wide photos look best (16:9 or wider)." />
            <Field label="Kicker (small line above the title)">
              <Input value={s.kicker} onChange={(e) => setSlide(i, { kicker: e.target.value })} />
            </Field>
            <Field label="Headline">
              <Input value={s.title} onChange={(e) => setSlide(i, { title: e.target.value })} />
            </Field>
            <Field label="Description">
              <Textarea rows={2} value={s.description} onChange={(e) => setSlide(i, { description: e.target.value })} />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Primary button label">
                <Input value={s.primary?.label || ''} onChange={(e) => setSlide(i, { primary: { ...(s.primary || { to: '/' }), label: e.target.value } })} />
              </Field>
              <Field label="Primary button link">
                <Input value={s.primary?.to || ''} onChange={(e) => setSlide(i, { primary: { ...(s.primary || { label: 'Open' }), to: e.target.value } })} placeholder="/campaigns/aayansh" />
              </Field>
            </div>
          </div>
        </div>
      ))}
      <Button
        type="button"
        variant="outline"
        className="mt-4"
        onClick={() =>
          set({
            heroSlides: [
              ...form.heroSlides,
              { image: '/images/hero-welcome.jpg', kicker: 'New slide', title: '', description: '', primary: { label: 'Open', to: '/' }, secondary: null },
            ],
          })
        }
      >
        <Plus className="mr-2 inline h-4 w-4" /> Add slide
      </Button>


      <h2 className="mt-12 font-display text-lg font-bold text-ink">About section</h2>
      <div className="mt-4 rounded-3xl border border-lavender/60 bg-white p-6 shadow-card">
        <div className="grid gap-5">
          <ImageUploadField
            label="About photo"
            value={form.about?.image}
            onChange={(url) => set({ about: { ...form.about, image: url } })}
            hint="The wide photograph under the About text."
          />
          <Field label="Photo caption">
            <Input value={form.about?.imageCaption} onChange={(e) => set({ about: { ...form.about, imageCaption: e.target.value } })} />
          </Field>
          <Field label="Statement (the large serif line)">
            <Input value={form.about?.statement} onChange={(e) => set({ about: { ...form.about, statement: e.target.value } })} />
          </Field>
        </div>
      </div>

      <h2 className="mt-12 font-display text-lg font-bold text-ink">Video section</h2>
      <div className="mt-4 rounded-3xl border border-lavender/60 bg-white p-6 shadow-card">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Title">
            <Input value={form.video?.title} onChange={(e) => set({ video: { ...form.video, title: e.target.value } })} />
          </Field>
          <Field label="YouTube video ID" hint="The part after watch?v= in the URL">
            <Input value={form.video?.youtubeId} onChange={(e) => set({ video: { ...form.video, youtubeId: e.target.value } })} />
          </Field>
          <Field label="Description">
            <Textarea rows={2} value={form.video?.description} onChange={(e) => set({ video: { ...form.video, description: e.target.value } })} />
          </Field>
          <Field label="Channel URL">
            <Input value={form.video?.channelUrl} onChange={(e) => set({ video: { ...form.video, channelUrl: e.target.value } })} />
          </Field>
        </div>
      </div>

      <h2 className="mt-12 font-display text-lg font-bold text-ink">Contact & socials (footer)</h2>
      <div className="mt-4 rounded-3xl border border-lavender/60 bg-white p-6 shadow-card">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Contact email">
            <Input value={form.contact?.email || ''} onChange={(e) => set({ contact: { ...(form.contact || {}), email: e.target.value } })} placeholder="nss@mmmut.ac.in" />
          </Field>
          <Field label="Address">
            <Input value={form.contact?.address || ''} onChange={(e) => set({ contact: { ...(form.contact || {}), address: e.target.value } })} />
          </Field>
          <Field label="Instagram URL">
            <Input value={form.socials?.instagram || ''} onChange={(e) => set({ socials: { ...(form.socials || {}), instagram: e.target.value } })} />
          </Field>
          <Field label="YouTube URL">
            <Input value={form.socials?.youtube || ''} onChange={(e) => set({ socials: { ...(form.socials || {}), youtube: e.target.value } })} />
          </Field>
          <Field label="LinkedIn URL">
            <Input value={form.socials?.linkedin || ''} onChange={(e) => set({ socials: { ...(form.socials || {}), linkedin: e.target.value } })} />
          </Field>
          <Field label="Footer blurb">
            <Textarea rows={2} value={form.footer?.blurb || ''} onChange={(e) => set({ footer: { ...(form.footer || {}), blurb: e.target.value } })} />
          </Field>
        </div>
      </div>

      <h2 className="mt-12 font-display text-lg font-bold text-ink">Get involved rows</h2>
      <div className="mt-4 space-y-4">
        {(form.getInvolved || []).map((row, i) => (
          <div key={row.title + i} className="rounded-3xl border border-lavender/60 bg-white p-6 shadow-card">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label={`Row ${i + 1} — title`}>
                <Input value={row.title} onChange={(e) => set({ getInvolved: form.getInvolved.map((r, j) => (j === i ? { ...r, title: e.target.value } : r)) })} />
              </Field>
              <Field label="Link">
                <Input value={row.to} onChange={(e) => set({ getInvolved: form.getInvolved.map((r, j) => (j === i ? { ...r, to: e.target.value } : r)) })} />
              </Field>
            </div>
            <Field label="Text">
              <Textarea rows={2} value={row.text} onChange={(e) => set({ getInvolved: form.getInvolved.map((r, j) => (j === i ? { ...r, text: e.target.value } : r)) })} />
            </Field>
          </div>
        ))}
      </div>

      <div className="mt-10 flex items-center gap-4">
        <Button type="submit" disabled={busy} size="lg">
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : saved ? 'Saved ✓' : 'Save & publish'}
        </Button>
        <p className="text-sm text-mauve">Changes are live immediately — refresh the homepage to see them.</p>
      </div>
    </form>
  );
}
