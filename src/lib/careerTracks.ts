/**
 * Career-track catalogue helpers for the admin console. The rules mirror the database
 * trigger in migration 0037 so admins see problems before saving; the database
 * remains the authority and re-checks every write.
 */

export const TRACK_LIMITS = {
  nameMin: 2,
  nameMax: 80,
  descriptionMin: 10,
  descriptionMax: 400,
  slugMin: 2,
  slugMax: 60,
  skillMax: 60,
  skillsMax: 24,
} as const;

export interface TrackDraft {
  name: string;
  slug: string;
  description: string;
  skillsText: string;
  isActive: boolean;
  /** Reviewed by an administrator and shown on the public website (with isActive). */
  isPublished: boolean;
}

/** URL-safe identifier from a track name: lowercase letters, digits and single hyphens. */
export function slugify(name: string): string {
  return name
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, TRACK_LIMITS.slugMax)
    .replace(/-+$/g, '');
}

/** Skills typed one per line or separated by commas: trimmed, empties dropped, duplicates (any case) removed, order kept. */
export function parseSkills(text: string): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  for (const raw of text.split(/[\n,]/)) {
    const skill = raw.trim().replace(/\s+/g, ' ');
    if (!skill) continue;
    const key = skill.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(skill);
  }
  return out;
}

export type TrackDraftErrors = Partial<Record<'name' | 'slug' | 'description' | 'skills', string>>;

export function validateTrackDraft(d: TrackDraft, { isNew }: { isNew: boolean }): TrackDraftErrors {
  const e: TrackDraftErrors = {};
  const name = d.name.trim();
  const description = d.description.trim();
  if (name.length < TRACK_LIMITS.nameMin || name.length > TRACK_LIMITS.nameMax) {
    e.name = `Enter a name of ${TRACK_LIMITS.nameMin} to ${TRACK_LIMITS.nameMax} characters.`;
  }
  if (isNew) {
    if (d.slug.length < TRACK_LIMITS.slugMin || d.slug.length > TRACK_LIMITS.slugMax || !/^[a-z0-9-]+$/.test(d.slug)) {
      e.slug = `Use ${TRACK_LIMITS.slugMin} to ${TRACK_LIMITS.slugMax} lowercase letters, digits or hyphens.`;
    }
  }
  if (description.length < TRACK_LIMITS.descriptionMin || description.length > TRACK_LIMITS.descriptionMax) {
    e.description = `Enter a description of ${TRACK_LIMITS.descriptionMin} to ${TRACK_LIMITS.descriptionMax} characters.`;
  }
  const skills = parseSkills(d.skillsText);
  const long = skills.find((s) => s.length > TRACK_LIMITS.skillMax);
  if (long) e.skills = `“${long.slice(0, 24)}…” is longer than ${TRACK_LIMITS.skillMax} characters.`;
  else if (skills.length > TRACK_LIMITS.skillsMax) e.skills = `List at most ${TRACK_LIMITS.skillsMax} skills (you have ${skills.length}).`;
  return e;
}

/** Turns a database error from a catalogue write into a sentence an admin can act on. */
export function trackErrorMessage(error: { code?: string; message?: string } | null | undefined): string {
  switch (error?.code) {
    case '23505':
      return 'A track with this slug already exists. Choose a different slug.';
    case '23503':
      return 'This track is in use by profiles, assessments or jobs, so it can’t be deleted. Deactivate it instead.';
    case '23514':
      return 'The slug may contain only lowercase letters, digits and hyphens.';
    case '42501':
      return 'Only administrators can change career tracks.';
    case '22023':
      return error.message || 'One of the values isn’t allowed.';
    default:
      return 'The change wasn’t saved. Check your connection and try again.';
  }
}
