import type { ReactNode } from 'react';

/** Says what is true, why, and offers one action. Left aligned. `art` is an optional decorative band above the heading. */
export function EmptyState({ title, children, action, art }: { title: string; children?: ReactNode; action?: ReactNode; art?: ReactNode }) {
  return (
    <section className="stack-sm">
      {art}
      <h2>{title}</h2>
      {children}
      {action && <div className="actions">{action}</div>}
    </section>
  );
}
