import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useLocation } from 'react-router';
import { Icon } from './Icon';

interface ToastSpec {
  message: string;
  /** Adds an Undo button; the toast then stays 8 seconds instead of 5. */
  undo?: () => void;
  /** The path this message belongs to, when it is shown just before navigating there. Defaults to the current page. */
  at?: string;
}

const ToastContext = createContext<{ show: (toast: ToastSpec) => void; clear: () => void }>({ show: () => {}, clear: () => {} });

/** `const toast = useToast(); toast.show({ message: 'Removed.', undo })`. For discrete events only; routine saving is silent. */
export const useToast = () => useContext(ToastContext);

/**
 * One toast at a time in one polite live region. It never takes focus and pauses while hovered or focused.
 * A toast belongs to one page: it goes when the person moves to another, so an Undo never covers the next screen's actions.
 */
export function ToastProvider({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  const [toast, setToast] = useState<(ToastSpec & { key: number; at: string }) | null>(null);
  const [held, setHeld] = useState(false);
  const count = useRef(0);
  // Undo and Close remove the button that was pressed: focus goes back to where it was before the toast, or to the page.
  const before = useRef<HTMLElement | null>(null);
  const dismiss = (byKeyboard: boolean) => {
    setToast(null);
    if (byKeyboard) (before.current?.isConnected ? before.current : document.querySelector<HTMLElement>('main'))?.focus({ preventScroll: true });
  };

  const show = useCallback((spec: ToastSpec) => {
    setHeld(false);
    before.current = null;
    setToast({ ...spec, at: spec.at ?? window.location.pathname, key: ++count.current });
  }, []);
  const clear = useCallback(() => setToast(null), []);
  // Cleared when the page changes, unless it was shown for the page being opened (`at`).
  const [seenPath, setSeenPath] = useState(pathname);
  if (pathname !== seenPath) {
    setSeenPath(pathname);
    if (toast && toast.at !== pathname) setToast(null);
  }
  const shown = toast;

  useEffect(() => {
    if (!toast || held) return;
    const timer = window.setTimeout(() => setToast(null), toast.undo ? 8000 : 5000);
    return () => window.clearTimeout(timer);
  }, [toast, held]);

  const api = useMemo(() => ({ show, clear }), [show, clear]);
  return (
    <ToastContext.Provider value={api}>
      {children}
      <div className="toast-region" aria-live="polite">
        {shown && (
          <div key={shown.key} className="toast" onMouseEnter={() => setHeld(true)} onMouseLeave={() => setHeld(false)} onFocus={(event) => {
              setHeld(true);
              if (event.relatedTarget instanceof HTMLElement && !event.currentTarget.contains(event.relatedTarget)) before.current = event.relatedTarget;
            }} onBlur={() => setHeld(false)}>
            <p className="toast__message">{shown.message}</p>
            {shown.undo && (
              <button
                type="button"
                onClick={(event) => {
                  shown.undo?.();
                  dismiss(event.detail === 0);
                }}
              >
                Undo
              </button>
            )}
            <button type="button" onClick={(event) => dismiss(event.detail === 0)} aria-label="Close this message">
              <Icon name="close" />
            </button>
          </div>
        )}
      </div>
    </ToastContext.Provider>
  );
}
