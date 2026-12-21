import { getCachedValue, invalidateCachedValue } from './cache';
import { supabase } from './supabase';

export interface CareerTrackOption {
  id: string;
  name: string;
}

/** Career tracks are admin-maintained reference data; cache for five minutes. */
export function getActiveCareerTracks(): Promise<CareerTrackOption[]> {
  return getCachedValue('reference:career-tracks:active', 5 * 60_000, async () => {
    if (!supabase) throw new Error('The backend is not connected.');
    const { data, error } = await supabase
      .from('career_tracks')
      .select('id, name')
      .eq('is_active', true)
      .order('sort_order');
    if (error) throw error;
    return (data ?? []) as CareerTrackOption[];
  });
}

/** Call after an administrator changes the career-track catalogue (pickers and the public website). */
export function invalidateCareerTracks(): void {
  invalidateCachedValue('reference:career-tracks:active');
  invalidateCareerTrackCatalog();
}


export interface CareerTrackCatalogItem extends CareerTrackOption {
  slug: string;
  description: string;
  example_skills: string[];
}

/** Public catalogue maintained by administrators. No frontend fallback catalogue is used. */
export function getActiveCareerTrackCatalog(): Promise<CareerTrackCatalogItem[]> {
  return getCachedValue('reference:career-track-catalog:active', 5 * 60_000, async () => {
    if (!supabase) throw new Error('The backend is not connected.');
    const { data, error } = await supabase
      .from('career_tracks')
      .select('id, slug, name, description, example_skills')
      .eq('is_active', true)
      .eq('is_admin_configured', true)
      .order('sort_order')
      .order('name');
    if (error) throw error;
    return (data ?? []).map((row) => ({
      ...row,
      example_skills: Array.isArray(row.example_skills) ? row.example_skills.filter((skill): skill is string => typeof skill === 'string' && skill.trim().length > 0) : [],
    })) as CareerTrackCatalogItem[];
  });
}

export function invalidateCareerTrackCatalog(): void {
  invalidateCachedValue('reference:career-track-catalog:active');
}
