import { useEffect } from 'react';
import { useLocation } from 'react-router';
import { getAppStore } from '../state/useAppState';
import { activeSeconds, addSeconds, record, screenEvent, stateEvents, useResearch } from './session';

const TICK_MS = 5000;
const INPUTS = ['pointerdown', 'pointermove', 'keydown', 'scroll', 'wheel', 'touchstart'] as const;

/** Renders nothing, and without a research session attaches nothing. */
export function ResearchRecorder() {
  const code = useResearch()?.code;
  const { pathname, search } = useLocation();

  // Answers, downloads and printing.
  useEffect(() => {
    if (!code) return;
    const store = getAppStore();
    let { state: before, status } = store.getSnapshot();
    const unsubscribe = store.subscribe(() => {
      const snapshot = store.getSnapshot();
      const after = snapshot.state;
      // Taking what another open tab saved: that tab already recorded those changes, so recording them here doubles them.
      const fromOtherTab = status.external !== null && snapshot.status.external === null;
      status = snapshot.status;
      if (after === before) return;
      const events = fromOtherTab ? [] : stateEvents(before, after);
      before = after;
      record(...events);
    });
    const printed = () => void record({ type: 'export', item: 'print' });
    const downloaded = (event: Event) => {
      const name = (event.target as Element).closest?.('a[download]')?.getAttribute('download');
      if (name && !name.startsWith('career-clarity-research-')) record({ type: 'export', item: name });
    };
    window.addEventListener('beforeprint', printed);
    document.addEventListener('click', downloaded, true);
    return () => {
      unsubscribe();
      window.removeEventListener('beforeprint', printed);
      document.removeEventListener('click', downloaded, true);
    };
  }, [code]);

  // Which screen is open, and for how long the person was there and doing something.
  // Keyed on the screen's name, so dropping `?research=1` after agreeing does not count as a second visit.
  const screen = JSON.stringify(screenEvent(pathname, search));
  useEffect(() => {
    if (!code) return;
    const index = record(JSON.parse(screen) as ReturnType<typeof screenEvent>);
    let from = Date.now();
    let lastInput = from;
    let visible = document.visibilityState === 'visible';
    const flush = () => {
      const now = Date.now();
      if (visible) addSeconds(index, activeSeconds(from, now, lastInput));
      from = now;
      visible = document.visibilityState === 'visible';
    };
    const input = () => {
      // Coming back after a long pause: the pause itself is not counted.
      if (Date.now() - lastInput > TICK_MS) flush();
      lastInput = Date.now();
    };
    const timer = window.setInterval(flush, TICK_MS);
    for (const name of INPUTS) window.addEventListener(name, input, { passive: true, capture: true });
    document.addEventListener('visibilitychange', flush);
    window.addEventListener('pagehide', flush);
    return () => {
      flush();
      window.clearInterval(timer);
      for (const name of INPUTS) window.removeEventListener(name, input, { capture: true });
      document.removeEventListener('visibilitychange', flush);
      window.removeEventListener('pagehide', flush);
    };
  }, [code, screen]);

  return null;
}
