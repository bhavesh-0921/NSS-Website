import Modal from './Modal';
import Button from './Button';

/**
 * Branded replacement for window.confirm on destructive/irreversible actions.
 */
export default function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  body,
  confirmLabel = 'Confirm',
  busy = false,
  danger = true,
}) {
  return (
    <Modal open={open} onClose={busy ? undefined : onClose} title={title}>
      <p className="text-sm leading-[1.8] text-mauve">{body}</p>
      <div className="mt-7 flex justify-end gap-3">
        <Button variant="ghost" onClick={onClose} disabled={busy}>
          Cancel
        </Button>
        <Button variant={danger ? 'danger' : 'primary'} onClick={onConfirm} disabled={busy}>
          {busy ? 'Working…' : confirmLabel}
        </Button>
      </div>
    </Modal>
  );
}
