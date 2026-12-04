import React from 'react';
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { useStudioStore } from '../store/useStudioStore';

export function ToastStack() {
  const toasts = useStudioStore((s) => s.toasts);
  const dismissToast = useStudioStore((s) => s.dismissToast);
  const viewMode = useStudioStore((s) => s.viewMode);

  if (toasts.length === 0) return null;

  return (
    <div
      className={`fixed left-3 right-3 sm:left-auto sm:right-5 sm:max-w-sm sm:w-full z-[60] flex flex-col gap-2.5 pointer-events-none lg:bottom-5 ${
        viewMode === 'editor'
          ? 'bottom-[calc(9.25rem+env(safe-area-inset-bottom))]'
          : 'bottom-[calc(4.5rem+env(safe-area-inset-bottom))]'
      }`}
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className="au-toast-in pointer-events-auto rounded-2xl bg-slate-900/82 dark:bg-[#0D1424]/82 backdrop-blur-2xl border border-white/18 shadow-[0_18px_40px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.16)] px-4 py-3 text-white flex items-start gap-3 transition-transform duration-150"
        >
          {toast.type === 'success' && (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
          )}
          {toast.type === 'warning' && (
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
          )}
          {toast.type === 'error' && (
            <XCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
          )}
          {toast.type === 'info' && (
            <Info className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
          )}
          <div className="min-w-0 flex-1">
            <div className="text-sm font-semibold leading-tight">{toast.title}</div>
            {toast.message && (
              <div className="text-xs text-slate-300 mt-0.5 leading-snug">{toast.message}</div>
            )}
          </div>
          <button
            onClick={() => dismissToast(toast.id)}
            className="text-slate-400 hover:text-white transition-colors"
            aria-label="Dismiss notification"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      ))}
    </div>
  );
}
