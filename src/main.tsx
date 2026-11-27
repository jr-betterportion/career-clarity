import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './ui/styles/index.css';

const root = createRoot(document.getElementById('root')!);

/** Shown when the content files fail validation (the app module throws while loading) or the app cannot start. */
function LoadError() {
  return (
    <main id="main">
      <div className="page stack">
        <h1>The examples could not be loaded.</h1>
        <p className="lead">Nothing you have saved on this browser has been changed. Reloading usually fixes this.</p>
        <button type="button" className="btn btn--primary btn--main" onClick={() => window.location.reload()}>
          Reload the page
        </button>
      </div>
    </main>
  );
}

// The app is imported dynamically so a content validation error becomes a readable page instead of a blank one.
// Only if that import is slow (over 300ms) is plain text shown meanwhile. Nothing animated.
const slow = window.setTimeout(() => root.render(<p className="page">Loading...</p>), 300);
import('./App')
  .then(
    ({ default: App }) => (
      <StrictMode>
        <App />
      </StrictMode>
    ),
    () => <LoadError />,
  )
  .then((view) => {
    window.clearTimeout(slow);
    root.render(view);
  });
