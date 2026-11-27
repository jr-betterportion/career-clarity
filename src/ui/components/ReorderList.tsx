import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Button } from './Button';

export interface ReorderItem {
  id: string;
  /** Plain name used in button names and announcements ("Investigating problems"). */
  name: string;
  /** A second line under the name. */
  detail?: ReactNode;
}

interface Props {
  /** Accessible name of the list ("Your priorities"). */
  label: string;
  /** Used in the announcement: "Investigating problems is now priority 1 of 3." */
  noun: string;
  items: readonly ReorderItem[];
  /** Only called for a possible move. Omit (or pass `ordered={false}`) for a list with no order. */
  onMove?: (id: string, direction: 'up' | 'down') => void;
  onRemove?: (id: string) => void;
  /** False shows the rows without numbers or move buttons. */
  ordered?: boolean;
  /** Ends the Remove button's name: "Remove X from your priorities". */
  from?: string;
  /** Shown instead of the list when there are no items. */
  empty?: ReactNode;
}

/**
 * Rows that are reordered with buttons, never by dragging. Focus stays on the pressed button as its row moves,
 * an impossible move stays focusable and says why, and each result is announced in a polite live region.
 */
export function ReorderList({ label, noun, items, onMove, onRemove, ordered = true, from, empty }: Props) {
  const wrap = useRef<HTMLDivElement>(null);
  const [said, setSaid] = useState('');
  const [focus, setFocus] = useState<{ key: string | null; n: number }>({ key: null, n: 0 });
  useEffect(() => {
    if (!focus.n) return;
    (focus.key ? wrap.current?.querySelector<HTMLElement>(`[data-key="${CSS.escape(focus.key)}"]`) : wrap.current)?.focus();
  }, [focus]);

  const move = (index: number, direction: 'up' | 'down') => {
    const item = items[index]!;
    const to = index + (direction === 'up' ? -1 : 1);
    if (to < 0 || to >= items.length) return setSaid(`${item.name} is already ${direction === 'up' ? 'first' : 'last'}.`);
    onMove?.(item.id, direction);
    setSaid(`${item.name} is now ${noun} ${to + 1} of ${items.length}.`);
    setFocus((previous) => ({ key: `${direction}:${item.id}`, n: previous.n + 1 }));
  };
  const canMove = ordered && !!onMove;
  const List = canMove ? 'ol' : 'ul';

  return (
    <div ref={wrap} tabIndex={-1} className="reorder">
      {items.length === 0 ? (
        empty
      ) : (
        <List className="row-list" aria-label={label}>
          {items.map((item, index) => (
            <li key={item.id}>
              <span className="row-list__text reorder__text">
                {canMove && (
                  <span className="reorder__n" aria-hidden="true">
                    {index + 1}
                  </span>
                )}
                <span>
                  {item.name}
                  {item.detail && <span className="meta reorder__detail">{item.detail}</span>}
                </span>
              </span>
              <span className="cluster cluster--loose">
                {canMove && (
                  <>
                    <Button variant="quiet" className="btn--touch" data-key={`up:${item.id}`} aria-label={`Move ${item.name} up`} aria-disabled={index === 0 ? true : undefined} onClick={() => move(index, 'up')}>
                      Up
                    </Button>
                    <Button variant="quiet" className="btn--touch" data-key={`down:${item.id}`} aria-label={`Move ${item.name} down`} aria-disabled={index === items.length - 1 ? true : undefined} onClick={() => move(index, 'down')}>
                      Down
                    </Button>
                  </>
                )}
                {onRemove && (
                  <Button
                    variant="quiet"
                    aria-label={`Remove ${item.name}${from ? ` from ${from}` : ''}`}
                    onClick={() => {
                      onRemove(item.id);
                      setSaid(`${item.name} removed.`);
                      setFocus((previous) => ({ key: null, n: previous.n + 1 }));
                    }}
                  >
                    Remove
                  </Button>
                )}
              </span>
            </li>
          ))}
        </List>
      )}
      <p className="visually-hidden" aria-live="polite">
        {said}
      </p>
    </div>
  );
}
