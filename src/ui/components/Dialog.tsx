import { useEffect, useId, useRef, type ReactNode } from 'react';
import { downloadsNote, endSession, useResearch } from '../../research/session';
import { Button } from './Button';
import { useToast } from './Toast';

interface DialogProps {
  open: boolean;
  /** Called for Esc, Cancel and after a confirmed action. */
  onClose: () => void;
  /** Says the action. Rendered as the dialog's `h2`. */
  title: string;
  children: ReactNode;
  /** Buttons. Put `data-autofocus` on the one to focus on open (Cancel). */
  actions: ReactNode;
}

/** Native modal `<dialog>`: Esc closes it, the page behind is inert, focus returns to the opener. */
export function Dialog({ open, onClose, title, children, actions }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog || !open) return;
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    dialog.showModal();
    // Focusing Cancel must not scroll a long body down to the buttons: the title and the warning are read first.
    dialog.querySelector<HTMLElement>('[data-autofocus]')?.focus({ preventScroll: true });
    dialog.querySelector('.dialog__body')?.scrollTo(0, 0);
    return () => {
      dialog.close();
      opener?.focus();
    };
  }, [open]);

  return (
    <dialog ref={ref} className="dialog" aria-labelledby={titleId} onClose={onClose}>
      {open && (
        <>
          <h2 id={titleId}>{title}</h2>
          <div className="dialog__body">{children}</div>
          <div className="actions">{actions}</div>
        </>
      )}
    </dialog>
  );
}

interface DeleteProps {
  open: boolean;
  onClose: () => void;
  /** Runs the deletion (`store.deleteEverything()`); the dialog closes itself afterwards. */
  onDelete: () => void;
  /** The quiet "download first" button: its label and what it does. */
  backupLabel: string;
  onBackup: () => void;
}

/** The delete-everything confirm, shared by Settings and the recovery screen. Cancel is focused on open. */
export function DeleteEverythingDialog({ open, onClose, onDelete, backupLabel, onBackup }: DeleteProps) {
  const toast = useToast();
  const research = useResearch();
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Delete everything?"
      actions={
        <>
          <Button data-autofocus onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant="danger"
            onClick={() => {
              onDelete();
              if (research) endSession(); // "everything" includes what research mode recorded; after the answers, so other tabs reload empty
              toast.clear(); // an Undo left on screen must not bring anything back
              onClose();
            }}
          >
            Delete everything
          </Button>
        </>
      }
    >
      <p>This removes your reactions, notes, results and plans from this browser. It cannot be undone.</p>
      {research && <p>It also ends the research session and erases what it recorded. {downloadsNote(research.files)}</p>}
      <Button variant="quiet" icon="download" onClick={onBackup}>
        {backupLabel}
      </Button>
    </Dialog>
  );
}
