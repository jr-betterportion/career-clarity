// One stroke icon set, drawn for this app on a 20px grid (currentColor; the stroke is 1.5px on screen at every size). Always beside a text label.
const PATHS = {
  explore: (
    <>
      <circle cx="10" cy="10" r="7.25" />
      <path d="M12.9 7.1 11.4 11.4 7.1 12.9 8.6 8.6Z" />
    </>
  ),
  clues: <path d="M8 5.5h8.5M8 10h8.5M8 14.5h8.5M3.75 5.5h.5M3.75 10h.5M3.75 14.5h.5" />,
  next: <path d="M5 17.25V3.5M5 4h9.5l-2 3.25 2 3.25H5" />,
  check: <path d="m4.5 10.5 3.5 3.5 7.5-8" />,
  info: (
    <>
      <circle cx="10" cy="10" r="7.25" />
      <path d="M10 9.25v4.25M10 6.5v.25" />
    </>
  ),
  alert: (
    <>
      <path d="M10 3.25 17.5 16.5h-15Z" />
      <path d="M10 8.5v3.5M10 14v.25" />
    </>
  ),
  ease: (
    <>
      <circle cx="10" cy="10" r="7.25" />
      <path d="M6.75 10h6.5" />
    </>
  ),
  chevron: <path d="M7.5 4.5 13 10l-5.5 5.5" />,
  close: <path d="m5 5 10 10M15 5 5 15" />,
  search: (
    <>
      <circle cx="9" cy="9" r="5.25" />
      <path d="m13 13 4 4" />
    </>
  ),
  download: <path d="M10 3.5v9M6.5 9.25 10 12.75l3.5-3.5M4 16.5h12" />,
  plus: <path d="M10 4.5v11M4.5 10h11" />,
} as const;

export type IconName = keyof typeof PATHS;

/** Decorative by design: every icon sits beside its text label, so it is hidden from assistive technology. */
export function Icon({ name, size = 20 }: { name: IconName; size?: number }) {
  return (
    <svg className="icon" width={size} height={size} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={30 / size} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      {PATHS[name]}
    </svg>
  );
}
