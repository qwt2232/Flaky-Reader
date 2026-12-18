import { ShieldCheck } from 'lucide-react';
import { ConsentStatus } from '../lib/analytics';

interface CookieConsentBannerProps {
  consent: ConsentStatus;
  onAccept: () => void;
  onDecline: () => void;
  onOpenPrivacy: () => void;
}

export function CookieConsentBanner({
  consent,
  onAccept,
  onDecline,
  onOpenPrivacy,
}: CookieConsentBannerProps) {
  if (consent !== null) return null;

  return (
    <aside
      aria-label="Privacy and analytics preferences"
      className="fixed bottom-3 left-3 right-3 sm:right-auto sm:max-w-md z-40 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/95 dark:bg-[#091428]/95 backdrop-blur-md shadow-lg px-4 py-3 text-slate-800 dark:text-slate-100"
    >
      <div className="flex items-start gap-2.5">
        <ShieldCheck
          className="w-4 h-4 text-[#1D4ED8] dark:text-[#D9B864] shrink-0 mt-0.5"
          aria-hidden="true"
        />
        <div className="flex-1 min-w-0">
          <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            Flaky Reads uses privacy-friendly visitor analytics (no tracking cookies) to understand
            page visits and referral sources.{' '}
            <button
              type="button"
              onClick={onOpenPrivacy}
              className="underline font-medium text-[#1D4ED8] dark:text-[#D9B864] hover:opacity-80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C8A24A]"
            >
              Privacy &amp; analytics
            </button>
          </p>
          <div className="mt-2.5 flex items-center gap-2">
            <button
              type="button"
              onClick={onAccept}
              className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-[#091428] text-white hover:bg-[#162b56] dark:bg-[#C8A24A] dark:text-[#091428] dark:hover:bg-[#d9b864] transition-colors whitespace-nowrap shrink-0"
            >
              Accept Analytics
            </button>
            <button
              type="button"
              onClick={onDecline}
              className="px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
            >
              Decline
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
}
