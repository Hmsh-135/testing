import { useRef, type CSSProperties, type ReactNode } from 'react';
import { TRACKS } from '../../config/tracks';
import { TiltCard } from '../../components/fx/TiltCard';
import { useScrollProgress } from '../../lib/motion';

const ICON = { width: 30, height: 30, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, 'aria-hidden': true as const };

/** One line drawing per track, so each card says what the track is at a glance. */
const TRACK_ICONS: Record<string, ReactNode> = {
  'ai-ml-engineer': <svg {...ICON}><circle cx="6" cy="6" r="2" /><circle cx="18" cy="6" r="2" /><circle cx="12" cy="18" r="2" /><circle cx="12" cy="10" r="2" /><path d="M7.6 7.2 10.4 9M16.4 7.2 13.6 9M12 12v4" /></svg>,
  'software-development-engineer': <svg {...ICON}><path d="m8 8-4 4 4 4M16 8l4 4-4 4M14 5l-4 14" /></svg>,
  'data-science': <svg {...ICON}><path d="M4 20V10M10 20V4M16 20v-7M22 20H2" /></svg>,
  'vlsi-engineer': <svg {...ICON}><rect x="7" y="7" width="10" height="10" rx="1.5" /><path d="M10 3v4M14 3v4M10 17v4M14 17v4M3 10h4M3 14h4M17 10h4M17 14h4" /></svg>,
  'cybersecurity-engineer': <svg {...ICON}><path d="M12 3 5 6v5c0 4.5 3 8.3 7 10 4-1.7 7-5.5 7-10V6z" /><path d="m9 12 2 2 4-4" /></svg>,
};

/**
 * Career tracks as a horizontal gallery of 3D cards. On wide screens the section pins
 * and vertical scrolling slides the row sideways; on phones it is a swipeable row.
 */
export function CareerTracks() {
  const section = useRef<HTMLElement>(null);
  useScrollProgress(section, { mode: 'pin' });
  return (
    <section id="career-tracks" ref={section} className="gallery" style={{ '--cards': TRACKS.length } as CSSProperties}>
      <div className="gallery-pin">
        <div className="gallery-head">
          <h2 className="section-title mt-0">Pick the track that matches the work you want to do.</h2>
          <p className="section-lede">Each track has its own interview questions and evaluation rubric. The skills listed are examples, not entry requirements.</p>
        </div>
        <div className="gallery-viewport">
          <ul className="gallery-row">
            {TRACKS.map((track, i) => (
              <li key={track.slug} className="gallery-item" style={{ '--i': i } as CSSProperties}>
                <TiltCard className="track3d">
                  <span className="track3d-plate" data-depth aria-hidden="true">{TRACK_ICONS[track.slug] ?? TRACK_ICONS['software-development-engineer']}</span>
                  <h3 className="track3d-name">{track.name}</h3>
                  <p className="track3d-desc">{track.description}</p>
                  <p className="track3d-skills"><span className="sr-only">Skills: </span>{track.skills.slice(0, 4).join(', ')}</p>
                </TiltCard>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
