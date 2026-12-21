import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { TiltCard } from '../../components/fx/TiltCard';
import { useScrollProgress } from '../../lib/motion';
import { getActiveCareerTrackCatalog, type CareerTrackCatalogItem } from '../../lib/referenceData';
import { isBackendConfigured } from '../../lib/supabase';

const ICON = { width: 30, height: 30, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, 'aria-hidden': true as const };

/** One line drawing per track, so each card says what the track is at a glance. */
const TRACK_ICONS: Record<string, ReactNode> = {
  'ai-ml-engineer': <svg {...ICON}><circle cx="6" cy="6" r="2" /><circle cx="18" cy="6" r="2" /><circle cx="12" cy="18" r="2" /><circle cx="12" cy="10" r="2" /><path d="M7.6 7.2 10.4 9M16.4 7.2 13.6 9M12 12v4" /></svg>,
  'software-development-engineer': <svg {...ICON}><path d="m8 8-4 4 4 4M16 8l4 4-4 4M14 5l-4 14" /></svg>,
  'data-science': <svg {...ICON}><path d="M4 20V10M10 20V4M16 20v-7M22 20H2" /></svg>,
  'vlsi-engineer': <svg {...ICON}><rect x="7" y="7" width="10" height="10" rx="1.5" /><path d="M10 3v4M14 3v4M10 17v4M14 17v4M3 10h4M3 14h4M17 10h4M17 14h4" /></svg>,
  'cybersecurity-engineer': <svg {...ICON}><path d="M12 3 5 6v5c0 4.5 3 8.3 7 10 4-1.7 7-5.5 7-10V6z" /><path d="m9 12 2 2 4-4" /></svg>,
};


const GENERIC_ICON = <svg {...ICON}><path d="m12 3 9 5-9 5-9-5z" /><path d="m3 13 9 5 9-5" /></svg>;

type LoadState =
  | { kind: 'loading' }
  | { kind: 'ready'; tracks: CareerTrackCatalogItem[] }
  | { kind: 'empty' }
  | { kind: 'error' }
  | { kind: 'offline' };

/** Reads the public catalogue: tracks an administrator reviewed and published. No frontend fallback list exists. */
function useCatalogue(): LoadState {
  const [state, setState] = useState<LoadState>(() => (isBackendConfigured ? { kind: 'loading' } : { kind: 'offline' }));
  useEffect(() => {
    if (!isBackendConfigured) return;
    let alive = true;
    getActiveCareerTrackCatalog()
      .then((items) => { if (alive) setState(items.length ? { kind: 'ready', tracks: items } : { kind: 'empty' }); })
      .catch(() => { if (alive) setState({ kind: 'error' }); });
    return () => { alive = false; };
  }, []);
  return state;
}

const HEAD = (
  <div className="gallery-head">
    <h2 className="section-title mt-0">Explore the work you want to do.</h2>
    <p className="section-lede">Career tracks and skills currently offered by Hiriza.</p>
  </div>
);

/**
 * Career tracks as a horizontal gallery of 3D cards, built only from the admin-managed
 * catalogue. While loading, when nothing is published, or when the backend is unreachable,
 * the section is a short, un-pinned notice rather than an empty pinned gallery.
 */
export function CareerTracks() {
  const state = useCatalogue();
  if (state.kind !== 'ready') {
    const note =
      state.kind === 'loading' ? 'Loading career tracks…'
      : state.kind === 'empty' ? 'No career tracks are currently available.'
      : state.kind === 'error' ? 'Career tracks are temporarily unavailable. Please try again later.'
      : 'Career tracks appear here once the platform is connected.';
    return (
      <section id="career-tracks" className="gallery-static" aria-busy={state.kind === 'loading'}>
        {HEAD}
        <p className="catalogue-message" role={state.kind === 'error' ? 'alert' : 'status'}>{note}</p>
      </section>
    );
  }
  return <TrackGallery tracks={state.tracks} />;
}

function TrackGallery({ tracks }: { tracks: CareerTrackCatalogItem[] }) {
  const section = useRef<HTMLElement>(null);
  const row = useRef<HTMLUListElement>(null);
  // The variable drives only the card row, so only the row restyles while scrolling.
  useScrollProgress(section, { mode: 'pin', target: row });
  return (
    <section id="career-tracks" ref={section} className="gallery" style={{ '--cards': tracks.length } as CSSProperties}>
      <div className="gallery-pin">
        {HEAD}
        <div className="gallery-viewport">
          <ul ref={row} className="gallery-row">
            {tracks.map((track, i) => (
              <li key={track.id} className="gallery-item" style={{ '--i': i } as CSSProperties}>
                <TiltCard className="track3d">
                  <span className="track3d-plate" data-depth aria-hidden="true">{TRACK_ICONS[track.slug] ?? GENERIC_ICON}</span>
                  <h3 className="track3d-name">{track.name}</h3>
                  {track.description && <p className="track3d-desc">{track.description}</p>}
                  {track.example_skills.length > 0 && (
                    <p className="track3d-skills"><span className="sr-only">Skills: </span>{track.example_skills.slice(0, 4).join(', ')}</p>
                  )}
                </TiltCard>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
