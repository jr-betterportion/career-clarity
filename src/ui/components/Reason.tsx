import type { ReactNode } from 'react';
import { Icon } from './Icon';

type Kind = 'heads_up' | 'eases';
const ICON = { heads_up: 'alert', eases: 'ease' } as const;

/** The small, non-interactive form for cards and "Worth a look": pass `match.chip` as children. */
export function ReasonChip({ kind, children }: { kind: Kind; children: ReactNode }) {
  return (
    <span className={`chip chip--${kind}`}>
      <Icon name={ICON[kind]} size={16} />
      {children}
    </span>
  );
}

/** The full note for story and role pages. What the person said and the job figure stay separate sentences. */
export function ReasonNote({ kind, said, fact }: { kind: Kind; said: string; fact: string }) {
  return (
    <Note tone={kind === 'heads_up' ? 'caution' : 'info'} icon={ICON[kind]} lead={kind === 'heads_up' ? 'Heads-up.' : 'Eases this.'}>
      <p>{said}</p>
      <p>{fact}</p>
    </Note>
  );
}

/** A tinted block with a left edge, an icon and a bold lead. Also used for storage and cross-tab notices. */
export function Note({ tone = 'info', icon = 'info', lead, children, role }: { tone?: 'info' | 'caution' | 'danger'; icon?: 'info' | 'alert' | 'ease' | 'check'; lead?: string; children: ReactNode; role?: 'status' | 'alert' }) {
  return (
    <div className={`note${tone === 'info' ? '' : ` note--${tone}`}`} role={role}>
      <Icon name={icon} />
      <div className="note__body">
        {lead && <p className="note__lead">{lead}</p>}
        {children}
      </div>
    </div>
  );
}
