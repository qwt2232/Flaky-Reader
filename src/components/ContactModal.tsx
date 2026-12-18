import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import { ContactForm } from './ContactForm';

interface ContactModalProps {
  isOpen: boolean;
  initialService?: string;
  initialWordCount?: string;
  pageLoadedAt: number;
  onClose: () => void;
  onNotify: (type: 'success' | 'warning' | 'error', text: string) => void;
}

export function ContactModal({
  isOpen,
  initialService,
  initialWordCount,
  pageLoadedAt,
  onClose,
  onNotify,
}: ContactModalProps) {
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        onClose();
      }
    }

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-[#060e1d]/80"
      role="dialog"
      aria-modal="true"
      aria-labelledby="contact-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        className="relative w-full sm:max-w-xl max-h-[92dvh] overflow-y-auto rounded-t-2xl sm:rounded-2xl border border-[#C8A24A]/40 bg-white dark:bg-[#0F1E3D] text-slate-900 dark:text-slate-100 shadow-2xl animate-modal-3d"
      >
        <div className="sticky top-0 z-10 flex items-center justify-between gap-4 px-5 py-4 sm:px-7 border-b border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#0F1E3D]">
          <div>
            <p className="text-xs font-semibold tracking-wider uppercase text-[#1D4ED8] dark:text-[#D9B864]">
              Flaky Reads
            </p>
            <h2
              id="contact-modal-title"
              className="text-xl sm:text-2xl font-semibold text-[#091428] dark:text-white"
            >
              Let&apos;s Talk About Your Book
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close contact form"
            className="p-2.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-300 dark:hover:text-white dark:hover:bg-slate-800 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C8A24A]"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <div className="p-5 sm:p-7">
          <p className="text-sm text-slate-600 dark:text-slate-300 mb-5 leading-relaxed">
            Share a few details about your manuscript and the kind of editorial support you need.
            Every inquiry goes straight to Flaky Reads.
          </p>

          <ContactForm
            initialService={initialService}
            initialWordCount={initialWordCount}
            pageLoadedAt={pageLoadedAt}
            onNotify={onNotify}
            autoFocusFirst
          />
        </div>
      </div>
    </div>
  );
}
