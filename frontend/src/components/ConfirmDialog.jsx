import { Button } from "flowbite-react";

const ConfirmDialog = ({ open, title, message, confirmLabel = 'Confirm', danger = false, busy = false, onConfirm, onCancel }) => {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
    >
      <div className="bg-surface text-foreground rounded-lg border border-border shadow-lg max-w-sm w-full p-6">
        <h2 id="confirm-dialog-title" className="text-lg font-bold mb-2">{title}</h2>
        <p className="text-muted mb-6">{message}</p>
        <div className="flex justify-end gap-2">
          <Button 
            type="button"
            onClick={onCancel}
            disabled={busy}
            outline
          >
            Cancel
          </Button>
          <Button
            type="button"
            onClick={onConfirm}
            disabled={busy}
            color={danger ? 'red': 'default'}
          >
            {busy ? 'Working...' : confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  );
};

export default ConfirmDialog;
