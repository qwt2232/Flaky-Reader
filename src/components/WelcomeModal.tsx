import { useEffect, useRef } from 'react';
import { BookOpen, X } from 'lucide-react';
import { trackButtonClick } from '../lib/analytics';

interface WelcomeModalProps {
  isOpen: boolean;
  onClose: () => void;
  onExploreServices: () => void;
  onContactMe: () => void;
}

export function WelcomeModal({
  isOpen,
  onClose,
  onExploreServices,
  onContactMe,
}: WelcomeModalProps) {
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!isOpen) return;

    const timer = window.setTimeout(() => {
      closeButtonRef.current?.focus();
    }, 50);

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        onClose();
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#060e1d]/70 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="welcome-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-lg rounded-2xl border border-[#C8A24A]/50 bg-white dark:bg-[#091428] text-slate-900 dark:text-white shadow-2xl overflow-hidden animate-modal-3d">
        <div className="h-1.5 w-full bg-gradient-to-r from-[#091428] via-[#1D4ED8] to-[#C8A24A]" />

        <button
          ref={closeButtonRef}
          type="button"
          onClick={onClose}
          aria-label="Close welcome message"
          className="absolute top-4 right-4 p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-300 dark:hover:text-white dark:hover:bg-slate-800 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C8A24A]"
        >
          <X className="w-5 h-5" aria-hidden="true" />
        </button>

        <div className="p-6 sm:p-8">
          <div className="inline-flex items-center justify-center w-11 h-11 rounded-xl bg-[#091428] text-[#D9B864] dark:bg-[#0F1E3D] mb-4 border border-[#C8A24A]/30">
            <BookOpen className="w-5 h-5" aria-hidden="true" />
          </div>

          <h2
            id="welcome-modal-title"
            className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#091428] dark:text-white"
          >
            Welcome to Flaky Reads!
          </h2>

          <p className="mt-3 text-base leading-relaxed text-slate-600 dark:text-slate-300">
            “Every story deserves a chance to shine. Need honest feedback, stronger storytelling,
            or help polishing your manuscript? You&apos;re in the right place.”
          </p>

          <div className="mt-6 flex flex-col sm:flex-row gap-3">
            <button
              type="button"
              onClick={() => {
                trackButtonClick('Explore Our Services', 'welcome_popup');
                onExploreServices();
              }}
              className="btn-3d flex-1 px-5 py-3 rounded-lg text-sm font-semibold bg-[#1D4ED8] hover:bg-[#1e40af] text-white dark:bg-[#C8A24A] dark:text-[#091428] dark:hover:bg-[#d9b864] transition-colors whitespace-nowrap"
            >
              Explore Our Services
            </button>
            <button
              type="button"
              onClick={() => {
                trackButtonClick('Contact Me', 'welcome_popup');
                onContactMe();
              }}
              className="btn-3d flex-1 px-5 py-3 rounded-lg text-sm font-semibold border border-[#091428]/20 dark:border-[#C8A24A]/40 text-[#091428] dark:text-white hover:bg-slate-50 dark:hover:bg-[#0F1E3D] transition-colors whitespace-nowrap"
            >
              Contact Me
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
