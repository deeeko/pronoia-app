import { Dock } from "@/components/ui/dock";
import { GoogleButton } from "./google-button";
import { Wordmark } from "./wordmark";

export function SiteFooter() {
  return (
    <footer className="foot dark">
      <div className="wrap">
        <div className="fcta">
          <h2 className="h-title" data-reveal>
            Be ready before you need it.
          </h2>
          <Dock data-reveal data-d="1">
            <GoogleButton />
            <span className="dnote">Accounts are for adults. Emergency help needs no account.</span>
          </Dock>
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
            <a href="/help">Emergency help, no account</a>
            <a href="/signin">Sign in</a>
          </div>
        </div>
        <div className="legal">
          <span>© 2026 Pronoia</span>
          <nav aria-label="Legal">
            <a href="/privacy">Privacy policy</a>
            <a href="/terms">Terms of use</a>
            <a href="/cookies">Cookies</a>
          </nav>
          <span>Only essential cookies. No ads, no tracking.</span>
        </div>
      </div>
    </footer>
  );
}
