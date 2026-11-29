import { useEffect, useRef, type ReactNode } from 'react';
import { Link, useLocation, useNavigationType } from 'react-router';
import { useResearch } from '../../research/session';
import { useAppState } from '../../state/useAppState';
import { Icon, type IconName } from '../components/Icon';
import { useMedia, WIDE } from '../useMedia';
import { RecoveryScreen } from './RecoveryScreen';
import { StatusNotes } from './StatusNotes';

/** The three primary destinations and the routes that belong to each, so the current one stays marked on inner pages. */
const NAV: { to: string; label: string; icon: IconName; owns: RegExp }[] = [
  { to: '/', label: 'Explore', icon: 'explore', owns: /^\/($|story\/|library|questions|scenarios)/ },
  { to: '/clues', label: 'My clues', icon: 'clues', owns: /^\/(clues|compare|reflection)/ },
  { to: '/next', label: 'Next step', icon: 'next', owns: /^\/(next|taster\/)/ },
];

const SAVE_LINE = {
  persistent: 'Saved on this browser',
  memory_only: 'Not being saved',
  paused: 'Saving is paused',
  recovery: 'Saved data could not be read',
} as const;

/** Header, primary nav (tab bar on phones), global status, main and footer. The recovery screen replaces the route. */
export function Shell({ children }: { children: ReactNode }) {
  const { status } = useAppState();
  const location = useLocation();
  const navigationType = useNavigationType();
  const firstRender = useRef(true);
  const wide = useMedia(WIDE);
  const research = useResearch();

  // After a navigation: new pages start at the top (Back and Forward keep the browser's restored position),
  // and focus moves to the page's h1 so keyboard and screen-reader users land on the new content.
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    if (navigationType !== 'POP') window.scrollTo(0, 0);
    document.querySelector<HTMLElement>('main h1')?.focus({ preventScroll: true });
  }, [location.pathname, location.search, navigationType]);

  // One nav, placed where it is seen: in the header from 768px, and after everything else on a phone, where it is
  // the bar fixed to the bottom of the screen. Focus order then follows the screen at both sizes.
  const nav = (
    <nav className="primary-nav" aria-label="Primary">
      <ul>
        {NAV.map((item) => (
          <li key={item.to}>
            <Link to={item.to} aria-current={item.owns.test(location.pathname) ? 'page' : undefined}>
              <Icon name={item.icon} />
              <span>{item.label}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );

  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <header className="site-header">
        <div className="site-header__inner">
          <div className="brand">
            <Link to="/" className="wordmark">
              Career Clarity
            </Link>
            <p className="save-line" role="status">
              {SAVE_LINE[status.mode]}
            </p>
          </div>
          {wide && nav}
          <Link to="/settings" className="header-link">
            Settings
          </Link>
        </div>
      </header>
      {research && (
        <div className="research-bar no-print">
          <p>Research session on. What you do here is recorded on this computer.</p>
          {location.pathname !== '/feedback' && <Link to="/feedback">Give feedback and finish</Link>}
        </div>
      )}
      <main id="main" tabIndex={-1}>
        {status.mode === 'recovery' ? (
          <RecoveryScreen />
        ) : (
          <>
            <StatusNotes />
            {children}
          </>
        )}
      </main>
      <footer className="site-footer">
        <div className="site-footer__inner">
          <p>Career Clarity by Better Portion</p>
          <ul>
            {research && (
              <li className="no-print">
                <Link to="/feedback">Give feedback and finish</Link>
              </li>
            )}
            <li>
              <Link to="/about">About and sources</Link>
            </li>
            <li>
              <Link to="/settings">Settings and your data</Link>
            </li>
          </ul>
        </div>
      </footer>
      {!wide && nav}
    </>
  );
}
