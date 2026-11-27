import type { ReactNode } from 'react';
import { Icon } from './Icon';

/** Native `<details>`: closed until asked for. Nothing required goes inside one. */
export function Disclosure({ summary, children, defaultOpen, flush }: { summary: ReactNode; children: ReactNode; defaultOpen?: boolean; /** No left indent for the body. */ flush?: boolean }) {
  return (
    <details className={`disclosure${flush ? ' disclosure--flush' : ''}`} open={defaultOpen}>
      <summary>
        <Icon name="chevron" />
        <span>{summary}</span>
      </summary>
      <div className="disclosure__body">{children}</div>
    </details>
  );
}

interface FoldProps {
  /** The section's heading, shown in the summary. `id` goes on the heading so a `section` can be labelled by it. */
  title: ReactNode;
  id?: string;
  level?: 'h2' | 'h3';
  /** How many things are inside, so a closed section still says something. */
  count?: number;
  /** Sections fold away on a phone and stand open from 768px: pass `useMedia(WIDE)`. */
  defaultOpen?: boolean;
  children: ReactNode;
}

/** A whole page section that folds: a real heading in the summary, a count beside it, a hairline above. */
export function Fold({ title, id, level: Heading = 'h3', count, defaultOpen, children }: FoldProps) {
  return (
    <details className="fold" open={defaultOpen}>
      <summary>
        <Icon name="chevron" />
        <Heading id={id} className="h3">
          {title}
        </Heading>
        {count !== undefined && (
          <span className="meta fold__count">
            <span className="visually-hidden">, </span>
            {count}
            <span className="visually-hidden"> {count === 1 ? 'item' : 'items'}</span>
          </span>
        )}
      </summary>
      <div className="fold__body">{children}</div>
    </details>
  );
}
