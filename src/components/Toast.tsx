'use client';

import { useEffect } from 'react';
import { Undo2, X } from 'lucide-react';

export interface ToastItem {
  id: string;
  message: string;
  tone?: 'info' | 'success' | 'error';
  onUndo?: () => void;
  undoLabel?: string;
}

export function ToastBanner({
  toast,
  onDismiss,
}: {
  toast: ToastItem | null;
  onDismiss: () => void;
}) {
  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(onDismiss, 6000);
    return () => window.clearTimeout(t);
  }, [toast, onDismiss]);

  if (!toast) return null;

  const toneClass =
    toast.tone === 'error'
      ? 'bg-rose-950 text-rose-50 border-rose-800'
      : toast.tone === 'success'
        ? 'bg-slate-900 text-white border-brand'
        : 'bg-slate-900 text-white border-slate-700';

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-20 xl:bottom-4 left-1/2 -translate-x-1/2 z-50 px-4 w-full max-w-md pointer-events-none"
    >
      <div
        className={`pointer-events-auto flex items-center justify-between gap-3 px-4 py-3 rounded-lg border shadow-lg text-sm ${toneClass}`}
      >
        <span className="font-medium leading-snug">{toast.message}</span>
        <div className="flex items-center gap-2 shrink-0">
          {toast.onUndo && (
            <button
              type="button"
              onClick={() => {
                toast.onUndo?.();
                onDismiss();
              }}
              className="inline-flex items-center gap-1.5 rounded-md bg-brand hover:bg-brand-hover px-2.5 py-1 text-xs font-semibold text-white transition-colors"
            >
              <Undo2 className="w-3.5 h-3.5" aria-hidden="true" />
              {toast.undoLabel ?? 'Undo'}
            </button>
          )}
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Dismiss notification"
            className="p-1 rounded hover:bg-white/10 text-slate-300 hover:text-white transition-colors"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
