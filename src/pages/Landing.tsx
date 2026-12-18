import { Link } from 'react-router-dom';
import { SiteHeader } from '../components/SiteHeader';
import { SiteFooter } from '../components/SiteFooter';
import { Hero } from './landing/Hero';
import { LatestJobs } from './landing/LatestJobs';
import { HowItWorks } from './landing/HowItWorks';
import { CareerTracks } from './landing/CareerTracks';
import { Audiences } from './landing/Audiences';
import { Faq } from './landing/Faq';
import { BackToTop } from '../company/components/kit';
import { SkillRibbon } from './landing/SkillRibbon';
import { Coin } from '../components/fx/Coin';

/**
 * Public landing page: 3D hero, skills ribbon, latest openings, pinned journey,
 * track gallery, audiences, questions and the closing call to action.
 */
export default function Landing() {
  return (
    <>
      <SiteHeader />
      <main id="main" tabIndex={-1} className="landing">
        <Hero />
        <SkillRibbon />
        <LatestJobs />
        <HowItWorks />
        <CareerTracks />
        <Audiences />
        <Faq />
        <section className="cta3d-wrap" aria-labelledby="cta-title">
          <div className="cta3d">
            <div className="cta3d-copy">
              <h2 id="cta-title" className="cta3d-title">Make your preparation count for something.</h2>
              <p className="cta3d-lede">Create a profile, choose a track, and start building a clearer picture of what you can do.</p>
              <div className="cta3d-actions">
                <Link to="/get-started" className="btn-primary btn-lg">Get started</Link>
                <Link to="/login" className="cta3d-link">I already have an account</Link>
              </div>
            </div>
            <div className="cta3d-object" aria-hidden="true">
              <Coin size={150} className="cta3d-coin" />
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
      <BackToTop />
    </>
  );
}
