import { ArrowRight } from 'lucide-react';
import { SITE_CONFIG } from '../config/site';
import { Reveal } from './Reveal';

interface ServicesSectionProps {
  asPage?: boolean;
  onRequestQuote: (serviceTitle: string, sourceLabel: string) => void;
}

export function ServicesSection({ asPage = false, onRequestQuote }: ServicesSectionProps) {
  const HeadingTag = asPage ? 'h1' : 'h2';
  const CardHeadingTag = asPage ? 'h2' : 'h3';

  return (
    <section
      id={asPage ? undefined : 'home-services'}
      className={`py-14 sm:py-20 bg-slate-50 dark:bg-[#091428] border-y border-slate-200/80 dark:border-slate-800/80 ${asPage ? '' : 'cv-auto'}`.trim()}
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <Reveal className="max-w-2xl space-y-3 mb-12">
          <p className="text-xs font-semibold tracking-widest uppercase text-[#1D4ED8] dark:text-[#D9B864]">
            Editorial Services
          </p>
          <HeadingTag className="text-2xl sm:text-4xl font-semibold tracking-tight text-[#091428] dark:text-white [text-wrap:balance]">
            Support tailored to your manuscript’s exact stage.
          </HeadingTag>
          <p className="text-base text-slate-600 dark:text-slate-300 leading-relaxed">
            Choose the level of editorial attention your draft needs right now. Each service
            includes a custom quote based on your word count and goals.
          </p>
        </Reveal>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {SITE_CONFIG.services.map((service, index) => (
            <Reveal
              key={service.id}
              delayMs={(index % 3) * 100}
              className={index === 0 ? 'md:col-span-2 lg:col-span-1 h-full' : 'h-full'}
            >
              <article
                className={`card-3d h-full flex flex-col justify-between rounded-2xl border p-6 ${
                  index === 0
                    ? 'border-[#C8A24A]/60 bg-white dark:bg-[#0F1E3D]'
                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1E3D]/80'
                }`}
              >
                <div>
                  <div className="flex items-baseline justify-between gap-2 mb-3">
                    <span className="font-display text-lg font-semibold text-[#C8A24A] tabular-nums">
                      {service.number}.
                    </span>
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      {service.turnaround}
                    </span>
                  </div>

                  <CardHeadingTag className="text-xl font-semibold text-[#091428] dark:text-white">
                    {service.title}
                  </CardHeadingTag>

                  <p className="mt-2.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                    {service.summary}
                  </p>

                  <ul className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2 text-xs text-slate-600 dark:text-slate-300">
                    {service.deliverables.map((item) => (
                      <li key={item} className="leading-relaxed">
                        — {item}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-6 pt-2">
                  <button
                    type="button"
                    onClick={() =>
                      onRequestQuote(
                        service.title,
                        `${asPage ? 'services_page' : 'home_services'}_${service.id}`
                      )
                    }
                    className="btn-3d group w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-xs font-semibold bg-[#091428] text-white hover:bg-[#1D4ED8] dark:bg-[#C8A24A] dark:text-[#091428] dark:hover:bg-[#d9b864] transition-colors whitespace-nowrap"
                  >
                    Request a Quote
                    <ArrowRight
                      className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1"
                      aria-hidden="true"
                    />
                  </button>
                </div>
              </article>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
