import React from 'react';
import { X } from 'lucide-react';

export default function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  destructive = false,
  loading = false,
  onConfirm,
  onCancel,
}) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/50 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
    >
      <div className="bg-white border border-line shadow-xl w-full max-w-md p-6">
        <div className="flex items-start justify-between gap-4 mb-3">
          <h3 id="confirm-dialog-title" className="font-serif text-xl font-medium">
            {title}
          </h3>
          <button
            type="button"
            aria-label="Close dialog"
            onClick={onCancel}
            className="text-muted hover:text-ink"
          >
            <X size={18} />
          </button>
        </div>
        <p className="text-sm text-muted leading-relaxed mb-6">{message}</p>
        <div className="flex items-center justify-end gap-3">
          <button type="button" onClick={onCancel} className="btn-outline py-2 px-4">
            {cancelLabel}
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={onConfirm}
            className={`px-4 py-2 text-sm font-semibold transition-colors disabled:opacity-50 ${
              destructive
                ? 'bg-rose-700 text-white hover:bg-rose-800'
                : 'bg-ink text-white hover:bg-ink-soft'
            }`}
          >
            {loading ? 'Please wait...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
