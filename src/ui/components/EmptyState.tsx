import type { ReactNode } from 'react';

/** Says what is true, why, and offers one action. Left aligned, no illustration. */
export function EmptyState({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <section className="stack-sm">
      <h2>{title}</h2>
      {children}
      {action && <div className="actions">{action}</div>}
    </section>
  );
}
