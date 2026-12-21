import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { Field, Notice } from '../../components/ui';
import { supabase } from '../../lib/supabase';
import { invalidateCareerTracks } from '../../lib/referenceData';
import { TRACK_LIMITS, parseSkills, slugify, trackErrorMessage, validateTrackDraft, type TrackDraft, type TrackDraftErrors } from '../../lib/careerTracks';

interface TrackRow {
  id: string;
  slug: string;
  name: string;
  description: string;
  example_skills: string[];
  is_active: boolean;
  is_admin_configured: boolean;
  sort_order: number;
  updated_at: string;
}

const EMPTY: TrackDraft = { name: '', slug: '', description: '', skillsText: '', isActive: true, isPublished: true };
type Editing = { mode: 'new' } | { mode: 'edit'; row: TrackRow } | null;

/**
 * Admin > Career tracks: the only place tracks and their skills are created or changed.
 * The landing page and track pickers show exactly what is active here. Every write is
 * validated and audited by the database (migration 0037).
 */
export default function AdminCareerTracks() {
  const [rows, setRows] = useState<TrackRow[] | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [editing, setEditing] = useState<Editing>(null);
  const [draft, setDraft] = useState<TrackDraft>(EMPTY);
  const [slugTouched, setSlugTouched] = useState(false);
  const [errors, setErrors] = useState<TrackDraftErrors>({});
  const [message, setMessage] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const loadSeq = useRef(0);

  const load = useCallback(async () => {
    if (!supabase) return;
    const seq = ++loadSeq.current;
    const { data, error } = await supabase
      .from('career_tracks')
      .select('id, slug, name, description, example_skills, is_active, is_admin_configured, sort_order, updated_at')
      .order('sort_order')
      .order('name');
    if (seq !== loadSeq.current) return; // a newer load has started; ignore this result
    if (error) { setLoadError(true); return; }
    setLoadError(false);
    setRows((data ?? []) as TrackRow[]);
  }, []);
  useEffect(() => { void load(); }, [load]);

  function startNew() {
    setEditing({ mode: 'new' });
    setDraft(EMPTY);
    setSlugTouched(false);
    setErrors({});
    setMessage(null);
    requestAnimationFrame(() => formRef.current?.querySelector<HTMLInputElement>('#track-name')?.focus());
  }

  function startEdit(row: TrackRow) {
    setEditing({ mode: 'edit', row });
    setDraft({ name: row.name, slug: row.slug, description: row.description, skillsText: (row.example_skills ?? []).join('\n'), isActive: row.is_active, isPublished: row.is_admin_configured });
    setSlugTouched(true);
    setErrors({});
    setMessage(null);
    requestAnimationFrame(() => formRef.current?.querySelector<HTMLInputElement>('#track-name')?.focus());
  }

  function done(text: string) {
    invalidateCareerTracks();
    setMessage({ tone: 'success', text });
    void load();
  }

  async function save(e: FormEvent) {
    e.preventDefault();
    if (!supabase || !editing || busy) return;
    const isNew = editing.mode === 'new';
    const found = validateTrackDraft(draft, { isNew });
    setErrors(found);
    if (Object.keys(found).length) return;
    const payload = {
      name: draft.name.trim(),
      description: draft.description.trim(),
      example_skills: parseSkills(draft.skillsText),
      is_active: draft.isActive,
      is_admin_configured: draft.isPublished,
    };
    setBusy('save');
    setMessage(null);
    if (isNew) {
      const nextOrder = (rows ?? []).reduce((m, r) => Math.max(m, r.sort_order), 0) + 1;
      const { error } = await supabase.from('career_tracks').insert({ ...payload, slug: draft.slug, sort_order: Math.min(nextOrder, 10000) });
      setBusy(null);
      if (error) { setMessage({ tone: 'error', text: trackErrorMessage(error) }); return; }
      setEditing(null);
      done(`“${payload.name}” was added${payload.is_active && payload.is_admin_configured ? ' and is now on the website' : ', not shown on the website yet'}.`);
    } else {
      // Optimistic lock: only save if nobody changed the track since it was opened.
      const { data, error } = await supabase
        .from('career_tracks')
        .update(payload)
        .eq('id', editing.row.id)
        .eq('updated_at', editing.row.updated_at)
        .select('id');
      setBusy(null);
      if (error) { setMessage({ tone: 'error', text: trackErrorMessage(error) }); return; }
      if (!data || data.length === 0) {
        setMessage({ tone: 'error', text: 'Someone else changed this track while you were editing. The list was reloaded; open it again to edit the latest version.' });
        setEditing(null);
        void load();
        return;
      }
      setEditing(null);
      done(`“${payload.name}” was saved.`);
    }
  }

  async function setActive(row: TrackRow, active: boolean) {
    if (!supabase || busy) return;
    setBusy(row.id);
    setMessage(null);
    const { error } = await supabase.from('career_tracks').update({ is_active: active }).eq('id', row.id);
    setBusy(null);
    if (error) { setMessage({ tone: 'error', text: trackErrorMessage(error) }); return; }
    done(active ? `“${row.name}” is live again.` : `“${row.name}” is hidden from the site and from new choices.`);
  }

  async function setPublished(row: TrackRow, published: boolean) {
    if (!supabase || busy) return;
    setBusy(row.id);
    setMessage(null);
    // Publishing a track also makes it active; removing it from the website leaves it selectable in the app.
    const patch = published ? { is_admin_configured: true, is_active: true } : { is_admin_configured: false };
    const { error } = await supabase.from('career_tracks').update(patch).eq('id', row.id);
    setBusy(null);
    if (error) { setMessage({ tone: 'error', text: trackErrorMessage(error) }); return; }
    done(published ? `“${row.name}” is now shown on the website.` : `“${row.name}” was removed from the website.`);
  }

  async function move(index: number, dir: -1 | 1) {
    if (!supabase || !rows || busy) return;
    const a = rows[index];
    const b = rows[index + dir];
    if (!a || !b) return;
    // Swap positions; if both share a value, step past the neighbour instead.
    const aOrder = a.sort_order === b.sort_order ? Math.max(0, b.sort_order + dir) : b.sort_order;
    const bOrder = a.sort_order === b.sort_order ? b.sort_order : a.sort_order;
    setBusy(a.id);
    setMessage(null);
    const first = await supabase.from('career_tracks').update({ sort_order: aOrder }).eq('id', a.id);
    const second = first.error ? first : await supabase.from('career_tracks').update({ sort_order: bOrder }).eq('id', b.id);
    setBusy(null);
    if (first.error || second.error) {
      setMessage({ tone: 'error', text: `${trackErrorMessage(first.error ?? second.error)} The list was reloaded to show the saved order.` });
      void load();
      return;
    }
    done('Order updated.');
  }

  async function remove(row: TrackRow) {
    if (!supabase || busy) return;
    if (!window.confirm(`Delete “${row.name}” permanently? Tracks that are in use can’t be deleted; deactivate them instead.`)) return;
    setBusy(row.id);
    setMessage(null);
    const { error } = await supabase.from('career_tracks').delete().eq('id', row.id);
    setBusy(null);
    if (error) { setMessage({ tone: 'error', text: trackErrorMessage(error) }); return; }
    if (editing?.mode === 'edit' && editing.row.id === row.id) setEditing(null);
    done(`“${row.name}” was deleted.`);
  }

  const skillsPreview = parseSkills(draft.skillsText);
  const isNew = editing?.mode === 'new';

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold">Career tracks</h1>
          <p className="mt-2 max-w-2xl text-sm text-muted">
            Tracks and their skills offered to candidates and employers. A track appears on the public website only when it is
            active and published. Every change is checked and recorded in the audit log.
          </p>
        </div>
        <button type="button" className="btn-primary" onClick={startNew} disabled={!rows || Boolean(busy)}>Add a track</button>
      </div>

      {loadError && <div className="mt-6 max-w-2xl"><Notice tone="error">Couldn’t load the career tracks. <button type="button" className="ulink" onClick={() => void load()}>Try again</button></Notice></div>}
      {message && <div className="mt-6 max-w-2xl"><Notice tone={message.tone}>{message.text}</Notice></div>}

      {editing && (
        <section aria-labelledby="track-form-title" className="mt-6 max-w-2xl rounded-2xl border border-line bg-white p-6">
          <h2 id="track-form-title" className="text-xl font-bold">{isNew ? 'New career track' : `Edit “${editing.mode === 'edit' ? editing.row.name : ''}”`}</h2>
          <form ref={formRef} onSubmit={save} className="mt-5 space-y-4" noValidate>
            <Field label="Track name" htmlFor="track-name" error={errors.name} hint={`${TRACK_LIMITS.nameMin} to ${TRACK_LIMITS.nameMax} characters, shown as the card title.`}>
              <input
                id="track-name"
                className="input"
                maxLength={TRACK_LIMITS.nameMax}
                value={draft.name}
                onChange={(e) => {
                  const name = e.target.value;
                  setDraft((d) => ({ ...d, name, slug: isNew && !slugTouched ? slugify(name) : d.slug }));
                }}
              />
            </Field>
            <Field
              label="Slug"
              htmlFor="track-slug"
              error={errors.slug}
              hint={isNew ? 'Permanent identifier: lowercase letters, digits and hyphens. It can’t change after the track is created.' : 'The slug is permanent.'}
            >
              <input
                id="track-slug"
                className="input font-mono"
                maxLength={TRACK_LIMITS.slugMax}
                value={draft.slug}
                readOnly={!isNew}
                aria-readonly={!isNew}
                onChange={(e) => { setSlugTouched(true); setDraft((d) => ({ ...d, slug: e.target.value.toLowerCase() })); }}
              />
            </Field>
            <Field label="Description" htmlFor="track-description" error={errors.description} hint={`${TRACK_LIMITS.descriptionMin} to ${TRACK_LIMITS.descriptionMax} characters. One sentence about the work.`}>
              <textarea
                id="track-description"
                className="input min-h-[5.5rem]"
                maxLength={TRACK_LIMITS.descriptionMax}
                value={draft.description}
                onChange={(e) => setDraft((d) => ({ ...d, description: e.target.value }))}
              />
            </Field>
            <Field label="Skills" htmlFor="track-skills" error={errors.skills} hint={`One per line or separated by commas. Up to ${TRACK_LIMITS.skillsMax}; the first four appear on the website card.`}>
              <textarea
                id="track-skills"
                className="input min-h-[7rem]"
                value={draft.skillsText}
                onChange={(e) => setDraft((d) => ({ ...d, skillsText: e.target.value }))}
              />
            </Field>
            {skillsPreview.length > 0 && (
              <ul className="flex flex-wrap gap-1.5" aria-label="Skills preview">
                {skillsPreview.map((s) => <li key={s} className="skill-chip">{s}</li>)}
              </ul>
            )}
            <label className="row cursor-pointer items-center gap-2 text-sm">
              <input type="checkbox" checked={draft.isActive} onChange={(e) => setDraft((d) => ({ ...d, isActive: e.target.checked }))} />
              <span className="min-w-0 flex-1">Active: offer it to candidates and employers when they choose a track</span>
            </label>
            <label className="row cursor-pointer items-center gap-2 text-sm">
              <input type="checkbox" checked={draft.isPublished} onChange={(e) => setDraft((d) => ({ ...d, isPublished: e.target.checked }))} />
              <span className="min-w-0 flex-1">Published: I have reviewed this track; show it on the public website while it is active</span>
            </label>
            <div className="flex flex-wrap gap-3 pt-1">
              <button className="btn-primary" disabled={busy === 'save'}>{busy === 'save' ? 'Saving…' : isNew ? 'Add track' : 'Save changes'}</button>
              <button type="button" className="btn-secondary" onClick={() => { setEditing(null); setErrors({}); }}>Cancel</button>
            </div>
          </form>
        </section>
      )}

      <section aria-label="Career tracks" className="mt-6">
        {!rows && !loadError && <p className="text-sm text-muted" role="status">Loading career tracks…</p>}
        {rows && rows.length === 0 && (
          <div className="max-w-2xl rounded-2xl border border-dashed border-line bg-white p-6 text-sm text-muted">
            No career tracks yet. Add one to show it on the website.
          </div>
        )}
        {rows && rows.length > 0 && (
          <ol className="grid gap-3">
            {rows.map((row, i) => (
              <li key={row.id} className="rounded-2xl border border-line bg-white p-4 sm:p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-lg font-bold text-ink">{row.name}</h2>
                      <span className={row.is_active ? 'chip chip-pass' : 'chip chip-neutral'}>{row.is_active ? 'Active' : 'Inactive'}</span>
                      {row.is_active && row.is_admin_configured && <span className="chip chip-violet">On the website</span>}
                      {!row.is_admin_configured && <span className="chip chip-neutral">Not published</span>}
                    </div>
                    <p className="mt-0.5 font-mono text-xs text-muted">{row.slug}</p>
                    <p className="mt-2 text-sm text-body">{row.description}</p>
                    {row.example_skills?.length > 0 ? (
                      <ul className="mt-3 flex flex-wrap gap-1.5" aria-label={`Skills for ${row.name}`}>
                        {row.example_skills.map((s) => <li key={s} className="skill-chip">{s}</li>)}
                      </ul>
                    ) : (
                      <p className="mt-3 text-xs text-muted">No skills listed.</p>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button type="button" className="btn-secondary btn-sm" aria-label={`Move ${row.name} up`} onClick={() => void move(i, -1)} disabled={i === 0 || Boolean(busy)}>↑</button>
                    <button type="button" className="btn-secondary btn-sm" aria-label={`Move ${row.name} down`} onClick={() => void move(i, 1)} disabled={i === rows.length - 1 || Boolean(busy)}>↓</button>
                    <button type="button" className="btn-secondary btn-sm" onClick={() => startEdit(row)} disabled={Boolean(busy)}>Edit</button>
                    <button type="button" className="btn-secondary btn-sm" onClick={() => void setActive(row, !row.is_active)} disabled={Boolean(busy)}>
                      {busy === row.id ? 'Saving…' : row.is_active ? 'Deactivate' : 'Activate'}
                    </button>
                    <button type="button" className="btn-secondary btn-sm" onClick={() => void setPublished(row, !row.is_admin_configured)} disabled={Boolean(busy)}>
                      {row.is_admin_configured ? 'Remove from website' : 'Publish'}
                    </button>
                    <button type="button" className="btn-danger btn-sm" onClick={() => void remove(row)} disabled={Boolean(busy)}>Delete</button>
                  </div>
                </div>
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  );
}
