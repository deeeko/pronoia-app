import { GoogleButton } from "./google-button";
import { PanelLink } from "./panel-link";
import { Wordmark } from "./wordmark";

export function SiteFooter() {
  return (
    <footer className="foot dark">
      <div className="wrap">
        <div className="fcta">
          <h2 className="h-title" data-reveal>
            Be ready before you need it.
          </h2>
          <div className="dock" data-reveal data-d="1">
            <GoogleButton />
            <span className="dnote">Accounts are for adults. Emergency help needs no account.</span>
          </div>
        </div>
      </div>
      <div className="fgiant">
        <Wordmark tone="light" overlap={0.11} label="Pronoia" animateOnView />
      </div>
      <div className="wrap">
        <div className="fcols">
          <div>
            <p className="fnote">Pronoia gives first-aid guidance and estimates, not a diagnosis.</p>
            <p>
              It does not replace emergency services. In an emergency, call your local number: the
              call-taker&apos;s instructions come first.
            </p>
          </div>
          <div>
            <h3 className="fh">Pronoia</h3>
            <a href="#services">How it works</a>
            <a href="#card">Emergency card</a>
            <a href="#team">Response team</a>
            <a href="#anywhere">Anywhere</a>
          </div>
          <div>
            <h3 className="fh">Help now</h3>
            <PanelLink panel="help">Emergency help, no account</PanelLink>
            <PanelLink panel="signin">Sign in</PanelLink>
          </div>
        </div>
        <div className="legal">
          <span>© 2026 Pronoia</span>
          <nav aria-label="Legal">
            <PanelLink panel="privacy">Privacy policy</PanelLink>
            <PanelLink panel="terms">Terms of use</PanelLink>
            <PanelLink panel="cookies">Cookies</PanelLink>
          </nav>
          <span>Only essential cookies. No ads, no tracking.</span>
        </div>
      </div>
    </footer>
  );
}
