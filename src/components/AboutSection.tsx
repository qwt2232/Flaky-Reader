import { ArrowRight, BookOpen } from 'lucide-react';
import { SITE_CONFIG } from '../config/site';
import { trackButtonClick } from '../lib/analytics';
import { Reveal } from './Reveal';

interface AboutSectionProps {
  asPage?: boolean;
  onExploreServices: () => void;
  onContactMe: () => void;
}

export function AboutSection({
  asPage = false,
  onExploreServices,
  onContactMe,
}: AboutSectionProps) {
  const HeadingTag = asPage ? 'h1' : 'h2';

  return (
    <section
      id={asPage ? undefined : 'home-about'}
      className={`py-14 sm:py-20 bg-white dark:bg-[#060e1d] ${asPage ? '' : 'cv-auto'}`.trim()}
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
          <Reveal className="lg:col-span-5">
            <div className="media-3d relative h-full min-h-[280px] rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-[#0F1E3D]">
              <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center text-white/80">
                <BookOpen className="w-8 h-8 text-[#D9B864] mb-2" aria-hidden="true" />
                <span className="font-display text-base">Manuscript Margin Review</span>
              </div>
              <img
                src={SITE_CONFIG.images.manuscriptReview}
                alt="Open printed manuscript with champagne gold reading glasses and handwritten margin notes"
                width={1200}
                height={800}
                referrerPolicy="no-referrer"
                loading="lazy"
                decoding="async"
                className="relative z-10 w-full h-full object-cover"
              />
            </div>
          </Reveal>

          <Reveal delayMs={100} className="lg:col-span-7 flex flex-col justify-center space-y-5">
            <p className="text-xs font-semibold tracking-widest uppercase text-[#1D4ED8] dark:text-[#D9B864]">
              About Us · Flaky Reads
            </p>
            <HeadingTag className="text-2xl sm:text-4xl font-semibold tracking-tight text-[#091428] dark:text-white [text-wrap:balance]">
              Honest reader insight without losing your authorial voice.
            </HeadingTag>
            <p className="text-base leading-relaxed text-slate-600 dark:text-slate-300">
              Revising a book in isolation makes it hard to tell where tension dips, where a
              character motivation feels rushed, or which passages already sing. Flaky Reads exists
              to give independent and aspiring authors clear, constructive, and encouraging feedback
              grounded in how real readers experience your pages.
            </p>
            <p className="text-base leading-relaxed text-slate-600 dark:text-slate-300">
              Whether you are polishing your first chapter draft, seeking a deep structural read
              before querying agents, or collaborating on a ghostwritten manuscript, every project
              is treated with care, clear communication, and strict confidentiality.
            </p>

            <div className="pt-2 grid grid-cols-1 sm:grid-cols-3 gap-4 border-t border-slate-200 dark:border-slate-800">
              <div className="pt-3">
                <p className="text-sm font-semibold text-[#091428] dark:text-white">
                  Voice-Preserving
                </p>
                <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                  Suggestions strengthen your style instead of overwriting it.
                </p>
              </div>
              <div className="pt-3">
                <p className="text-sm font-semibold text-[#091428] dark:text-white">
                  Actionable Notes
                </p>
                <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                  Specific margin commentary paired with clear next-step guidance.
                </p>
              </div>
              <div className="pt-3">
                <p className="text-sm font-semibold text-[#091428] dark:text-white">
                  Private &amp; Secure
                </p>
                <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                  Your manuscript and story ideas remain 100% yours.
                </p>
              </div>
            </div>

            <div className="pt-3 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => {
                  trackButtonClick('Explore Our Services', asPage ? 'about_page' : 'home_about');
                  onExploreServices();
                }}
                className="btn-3d group inline-flex items-center gap-2 px-5 py-3 rounded-lg text-sm font-semibold bg-[#1D4ED8] text-white hover:bg-[#1e40af] dark:bg-[#C8A24A] dark:text-[#091428] dark:hover:bg-[#d9b864] transition-colors"
              >
                Explore Our Services
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => {
                  trackButtonClick('Contact Me', asPage ? 'about_page' : 'home_about');
                  onContactMe();
                }}
                className="btn-3d inline-flex items-center gap-2 px-5 py-3 rounded-lg text-sm font-semibold border border-slate-300 dark:border-slate-700 hover:border-[#C8A24A] transition-colors"
              >
                Contact Me
              </button>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
