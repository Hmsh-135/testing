import { VelocityRibbon } from '../../components/fx/VelocityRibbon';
import { TRACKS } from '../../config/tracks';

/** Two ribbons of the skills Hiriza assesses, drifting in opposite directions. */
export function SkillRibbon() {
  const skills = Array.from(new Set(TRACKS.flatMap((t) => t.skills)));
  const half = Math.ceil(skills.length / 2);
  return (
    <section className="ribbons" aria-label="Skills assessed across the five career tracks">
      <VelocityRibbon label="Skills, first half">
        {skills.slice(0, half).map((s, i) => (
          <span key={s} className={i % 2 ? 'ribbon-word ribbon-word-outline' : 'ribbon-word'}>{s}</span>
        ))}
      </VelocityRibbon>
      <VelocityRibbon label="Skills, second half" reverse speed={0.03}>
        {skills.slice(half).map((s, i) => (
          <span key={s} className={i % 2 ? 'ribbon-word' : 'ribbon-word ribbon-word-outline'}>{s}</span>
        ))}
      </VelocityRibbon>
    </section>
  );
}
