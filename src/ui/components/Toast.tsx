import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Icon } from './Icon';

interface ToastSpec {
  message: string;
  /** Adds an Undo button; the toast then stays 8 seconds instead of 5. */
  undo?: () => void;
}

const ToastContext = createContext<{ show: (toast: ToastSpec) => void }>({ show: () => {} });

/** `const toast = useToast(); toast.show({ message: 'Removed.', undo })`. For discrete events only; routine saving is silent. */
export const useToast = () => useContext(ToastContext);

/** One toast at a time in one polite live region. It never takes focus and pauses while hovered or focused. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<(ToastSpec & { key: number }) | null>(null);
  const [held, setHeld] = useState(false);
  const count = useRef(0);

  const show = useCallback((spec: ToastSpec) => {
    setHeld(false);
    setToast({ ...spec, key: ++count.current });
  }, []);

  useEffect(() => {
    if (!toast || held) return;
    const timer = window.setTimeout(() => setToast(null), toast.undo ? 8000 : 5000);
    return () => window.clearTimeout(timer);
  }, [toast, held]);

  const api = useMemo(() => ({ show }), [show]);
  return (
    <ToastContext.Provider value={api}>
      {children}
      <div className="toast-region" aria-live="polite">
        {toast && (
          <div key={toast.key} className="toast" onMouseEnter={() => setHeld(true)} onMouseLeave={() => setHeld(false)} onFocus={() => setHeld(true)} onBlur={() => setHeld(false)}>
            <p className="toast__message">{toast.message}</p>
            {toast.undo && (
              <button
                type="button"
                onClick={() => {
                  toast.undo?.();
                  setToast(null);
                }}
              >
                Undo
              </button>
            )}
            <button type="button" onClick={() => setToast(null)} aria-label="Close this message">
              <Icon name="close" />
            </button>
          </div>
        )}
      </div>
    </ToastContext.Provider>
  );
}
