import { CheckCircle2, AlertTriangle, XCircle, X } from 'lucide-react';

export interface ToastMessage {
  id: number;
  type: 'success' | 'warning' | 'error';
  text: string;
}

interface ToastBannerProps {
  toast: ToastMessage | null;
  onDismiss: () => void;
}

export function ToastBanner({ toast, onDismiss }: ToastBannerProps) {
  if (!toast) return null;

  const styles = {
    success:
      'bg-[#091428] text-white border-[#C8A24A] dark:bg-[#0F1E3D] dark:text-white',
    warning:
      'bg-amber-50 text-amber-950 border-amber-400 dark:bg-amber-950/95 dark:text-amber-100 dark:border-amber-600',
    error:
      'bg-rose-50 text-rose-950 border-rose-400 dark:bg-rose-950/95 dark:text-rose-100 dark:border-rose-600',
  }[toast.type];

  const Icon = {
    success: CheckCircle2,
    warning: AlertTriangle,
    error: XCircle,
  }[toast.type];

  const iconColor = {
    success: 'text-[#D9B864]',
    warning: 'text-amber-600 dark:text-amber-400',
    error: 'text-rose-600 dark:text-rose-400',
  }[toast.type];

  const label = {
    success: 'Confirmation',
    warning: 'Action Needed',
    error: 'Delivery Issue',
  }[toast.type];

  return (
    <div
      role={toast.type === 'error' ? 'alert' : 'status'}
      aria-live="polite"
      className={`fixed top-5 right-4 left-4 sm:left-auto sm:max-w-md z-50 rounded-xl border shadow-xl px-4 py-3.5 animate-fade-slide-up ${styles}`}
    >
      <div className="flex items-start gap-3">
        <Icon className={`w-5 h-5 shrink-0 mt-0.5 ${iconColor}`} aria-hidden="true" />
        <div className="flex-1 min-w-0">
          <p className="text-xs font-semibold tracking-wide uppercase opacity-80">{label}</p>
          <p className="mt-0.5 text-sm leading-snug">{toast.text}</p>
        </div>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Close notification"
          className="p-1.5 rounded-lg opacity-75 hover:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C8A24A] transition-opacity"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
