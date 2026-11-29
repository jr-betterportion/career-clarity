import { useEffect, useState, type ReactNode } from 'react';
import { useSearchParams } from 'react-router';
import { getAppStore } from '../state/useAppState';
import { ResearchConsent } from '../ui/screens/ResearchConsent';
import { ResearchResume } from '../ui/screens/ResearchResume';
import { ResearchRecorder } from './ResearchRecorder';
import { getSession, isStale, RESEARCH_KEY, touchSession, useResearch } from './session';

/** Erasing in one tab, or coming Back to a page kept in memory, must not leave an earlier person's answers to be written again. */
function useDropStaleCopies() {
  useEffect(() => {
    const erased = (event: StorageEvent) => {
      if (event.key === RESEARCH_KEY && event.newValue === null) window.location.replace('/');
    };
    const restored = (event: PageTransitionEvent) => {
      // In memory-only mode a reload would lose the answers, and nothing can have been erased from storage.
      if (event.persisted && getAppStore().getSnapshot().status.mode !== 'memory_only') window.location.reload();
    };
    window.addEventListener('storage', erased);
    window.addEventListener('pageshow', restored);
    return () => {
      window.removeEventListener('storage', erased);
      window.removeEventListener('pageshow', restored);
    };
  }, []);
}

/**
 * `?research=1` with no session shows the consent screen in place of the app; nothing is stored before a choice.
 * With a session already open (by that address, or after a long pause) it asks whose it is, and records nothing until told.
 */
export function ResearchGate({ children }: { children: ReactNode }) {
  const session = useResearch();
  const [params, setParams] = useSearchParams();
  const asked = params.get('research') === '1';
  const [asking, setAsking] = useState(() => {
    const open = getSession();
    return !!open && (asked || isStale(open));
  });
  useDropStaleCopies();

  useEffect(() => {
    if (asking) return;
    // Runs before the click or key reaches the app.
    const check = () => {
      const open = getSession();
      if (open && document.visibilityState === 'visible' && isStale(open)) setAsking(true);
    };
    const events = ['pointerdown', 'keydown', 'visibilitychange'];
    for (const name of events) window.addEventListener(name, check, true);
    return () => {
      for (const name of events) window.removeEventListener(name, check, true);
    };
  }, [asking]);

  const dismiss = () =>
    setParams(
      (current) => {
        current.delete('research');
        return current;
      },
      { replace: true },
    );
  if (asking && session) {
    return (
      <ResearchResume
        session={session}
        onContinue={() => {
          touchSession();
          setAsking(false);
          if (asked) dismiss();
        }}
      />
    );
  }
  if (asked && !session) return <ResearchConsent onDone={dismiss} />;
  return (
    <>
      <ResearchRecorder />
      {children}
    </>
  );
}
