import { useEffect, type ReactNode } from 'react';

interface PageProps {
  /** The browser tab title, without the app name. Also the `h1` unless `heading` is given. */
  title: string;
  heading?: ReactNode;
  /** `read` 38rem (story, questions, scenarios, reflection, taster, next, settings, about), `wide` 44rem (Explore, My clues, Compare), `library` 72rem. */
  width?: 'read' | 'wide' | 'library';
  /** Sits above the `h1` (batch progress, step line). */
  above?: ReactNode;
  /** Sits under the `h1` inside the page head (setting, label, one-line purpose). Its paragraphs are set at the guide's 18px lead size here, so no screen sets its own; a `meta` line stays 14px. */
  lead?: ReactNode;
  children?: ReactNode;
}

/** Every screen's outer wrapper: container width, the one `h1` (focused by the shell after navigation) and the tab title. */
export function Page({ title, heading, width = 'read', above, lead, children }: PageProps) {
  useEffect(() => {
    document.title = `${title} - Career Clarity`;
  }, [title]);
  return (
    <div className={`page${width === 'read' ? '' : ` page--${width}`}`}>
      <div className="page__head">
        {above}
        <h1 tabIndex={-1}>{heading ?? title}</h1>
        {lead && <div className="page__lead">{lead}</div>}
      </div>
      {children}
    </div>
  );
}
