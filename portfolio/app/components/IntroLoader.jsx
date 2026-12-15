// Loading screen markup. A server component on purpose: it is part of the
// initial HTML, so it shows from the very first paint, before any JavaScript
// has downloaded. TopLoader.jsx drives the counter and the exit.
// Styles: globals.css, "Loading screen".

const SEEN_KEY = 'intro-seen';

// Runs inline in <head> before first paint. Home page + first visit this
// session (or "?intro" in the URL) -> "active"; otherwise "skip".
export const INTRO_SCRIPT = `(function(){var d=document.documentElement,s='skip';try{var force=new URLSearchParams(location.search).has('intro');if(location.pathname==='/'&&(force||sessionStorage.getItem('${SEEN_KEY}')!=='1')){s='active';sessionStorage.setItem('${SEEN_KEY}','1');}}catch(e){}d.setAttribute('data-intro',s);})();`;

export default function IntroLoader() {
  return (
    <div className="intro-loader" role="status" aria-label="Loading">
      {/* Soft lights drifting behind the glass panel. */}
      <div className="intro-ambient" aria-hidden="true">
        <span className="intro-orb intro-orb-1" />
        <span className="intro-orb intro-orb-2" />
        <span className="intro-orb intro-orb-3" />
      </div>

      <div className="intro-glass">
      <div className="intro-top flex items-start justify-between gap-4" aria-hidden="true">
        <p className="intro-brand">
          oaziz<span>.cc</span>
        </p>
        <p className="intro-meta">
          Busan, KR<span className="intro-sep">/</span>Portfolio{' '}
          <span className="intro-year">{new Date().getFullYear()}</span>
        </p>
      </div>

      <div className="intro-bottom" aria-hidden="true">
        <div className="flex items-end justify-between gap-4">
          {/* Rolls Design -> Develop -> Deploy; the 4th word repeats the
              1st so the loop restarts without a jump. */}
          <div className="intro-words">
            <div className="intro-words-track">
              <span>Design</span>
              <span>Develop</span>
              <span>Deploy</span>
              <span>Design</span>
            </div>
          </div>
          <p className="flex items-start">
            <span className="intro-count">00</span>
            <span className="intro-percent">%</span>
          </p>
        </div>
        <div className="intro-track">
          <div className="intro-fill" />
        </div>
      </div>
      </div>
    </div>
  );
}
