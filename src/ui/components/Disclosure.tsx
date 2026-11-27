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
