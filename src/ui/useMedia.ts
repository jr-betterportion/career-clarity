import { useSyncExternalStore } from 'react';

/** True while the media query matches. Used where the DOM itself must differ by width (focus order, open-by-default). */
export function useMedia(query: string): boolean {
  return useSyncExternalStore(
    (notify) => {
      const media = window.matchMedia(query);
      media.addEventListener('change', notify);
      return () => media.removeEventListener('change', notify);
    },
    () => window.matchMedia(query).matches,
  );
}

/** The nav is in the header and there is no tab bar (docs/DESIGN_GUIDE.md section 3, `md`). */
export const WIDE = '(min-width: 768px)';
