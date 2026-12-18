import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  ChevronDown,
  Clock,
  ExternalLink,
  FileText,
  Mail,
  SlidersHorizontal,
} from 'lucide-react';
import { SITE_CONFIG } from '../config/site';
import { trackButtonClick } from '../lib/analytics';
import { PastProjectsSection } from './PastProjectsSection';
import { Reveal } from './Reveal';

interface HomeShowcaseExtrasProps {
  onRequestEstimatorQuote: (serviceTitle: string, wordCountText: string) => void;
  onNavigateProcess: () => void;
  onNavigatePortfolio: () => void;
  onNavigateContact: () => void;
}

const WORD_PRESETS = [
  { label: '25,000', value: 25000 },
  { label: '55,000', value: 55000 },
  { label: '80,000', value: 80000 },
  { label: '110,000', value: 110000 },
];

interface EditorialSample {
  id: string;
  service: string;
  context: string;
  beforeText: string;
  afterText: string;
  marginNote: string;
}

const EDITORIAL_SAMPLES: EditorialSample[] = [
  {
    id: 'line-edit',
    service: 'Line & Copy Editing',
    context: 'Contemporary Fiction · Scene Tension & Prose Rhythm',
    beforeText:
      'Clara walked very slowly down the dark hallway because she was feeling extremely nervous about what she might find behind the old wooden door at the end.',
    afterText:
      'Clara eased down the darkened hallway, her pulse hammering against her ribs with every step toward the oak door at the far end.',
    marginNote:
      'Replaced filter words ("was feeling extremely nervous") and stacked adverbs with tactile sensory detail while keeping Clara’s grounded voice intact.',
  },
  {
    id: 'beta-read',
    service: 'Beta Reading',
    context: 'Fantasy · Pacing & Character Motivation Check',
    beforeText:
      '“I never wanted the crown,” Kael said, handing the ledger over without explaining why he had ridden three days through the mountain storm to claim it.',
    afterText:
      '“I never wanted the crown,” Kael said, though his gloved fingers lingered on the ledger’s seal—the only proof that could clear his sister’s name.',
    marginNote:
      'Reader reaction: As a first-time reader, Kael’s sudden surrender felt abrupt here. Adding one hint of his personal stakes makes this turning point hit twice as hard.',
  },
  {
    id: 'proofread',
    service: 'Proofreading',
    context: 'Romance · Final-Pass Formatting & Punctuation Sweep',
    beforeText:
      '“Wait,” he called out, “you forgot your coat”. Elena paused at the café doorway—her breath catching in the crisp November air as she looked back.',
    afterText:
      '“Wait,” he called out, “you forgot your coat.” Elena paused at the café doorway, her breath catching in the crisp November air as she looked back.',
    marginNote:
      'Corrected dialogue closing punctuation placement inside quotation marks, normalized smart quotes, and smoothed em-dash rhythm before paperback proof upload.',
  },
];

const AUTHOR_FAQS = [
  {
    question: 'Which manuscript file formats do you accept?',
    answer:
      'Microsoft Word (.docx) and Google Docs are preferred for Beta Reading, Developmental Editing, Line & Copy Editing, and Proofreading so every note appears cleanly in tracked changes and margin comments.',
  },
  {
    question: 'Will my manuscript and story ideas stay private?',
    answer:
      'Yes—100%. Every draft, outline, and voice note shared with Flaky Reads is handled in strict confidence, and you always retain full copyright and creative ownership of your work.',
  },
  {
    question: 'Can I start with my opening chapters before booking the full book?',
    answer:
      'Absolutely. Manuscript Critique lets you submit your opening chapters or partial draft for focused hook, pacing, and voice feedback before committing to a full-length edit.',
  },
  {
    question: 'How are quotes and turnaround timelines decided?',
    answer:
      'Every project receives a custom quote based on your word count and editorial scope. You can preview estimated timelines right in the Manuscript Planner above before sending your inquiry.',
  },
  {
    question: 'Can I ask follow-up questions after receiving my notes?',
    answer:
      'Yes. Once your annotated draft and editorial summary are delivered, follow-up questions by email are welcome so your revision plan feels completely clear.',
  },
];

function estimateTurnaroundDays(serviceId: string, words: number): string {
  const units = Math.max(1, words / 25000);
  switch (serviceId) {
    case 'manuscript-critique': {
      const min = Math.max(3, Math.round(units * 2));
      return `${min}–${min + 2} days`;
    }
    case 'proofreading': {
      const min = Math.max(3, Math.round(units * 2.5));
      return `${min}–${min + 3} days`;
    }
    case 'beta-reading': {
      const min = Math.max(4, Math.round(units * 3));
      return `${min}–${min + 3} days`;
    }
    case 'line-copy-editing': {
      const min = Math.max(5, Math.round(units * 4));
      return `${min}–${min + 4} days`;
    }
    case 'developmental-editing': {
      const min = Math.max(7, Math.round(units * 5));
      return `${min}–${min + 5} days`;
    }
    case 'ghostwriting': {
      const weeks = Math.max(3, Math.round(units * 3));
      return `${weeks}–${weeks + 3} weeks (milestone rounds)`;
    }
    default:
      return '5–10 days';
  }
}

export function HomeShowcaseExtras({
  onRequestEstimatorQuote,
  onNavigateProcess,
  onNavigatePortfolio,
  onNavigateContact,
}: HomeShowcaseExtrasProps) {
  const [selectedServiceId, setSelectedServiceId] = useState<string>(SITE_CONFIG.services[0].id);
  const [wordCount, setWordCount] = useState<number>(65000);
  const [activeSampleId, setActiveSampleId] = useState<string>(EDITORIAL_SAMPLES[0].id);
  const [sampleMode, setSampleMode] = useState<'before' | 'after'>('after');
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);

  const selectedSample = useMemo(
    () => EDITORIAL_SAMPLES.find((s) => s.id === activeSampleId) ?? EDITORIAL_SAMPLES[0],
    [activeSampleId]
  );

  const selectedService = useMemo(
    () => SITE_CONFIG.services.find((s) => s.id === selectedServiceId) ?? SITE_CONFIG.services[0],
    [selectedServiceId]
  );

  const turnaroundEstimate = useMemo(
    () => estimateTurnaroundDays(selectedService.id, wordCount),
    [selectedService.id, wordCount]
  );

  const formattedWords = wordCount.toLocaleString('en-US');

  return (
    <>
      {/* Interactive Manuscript Turnaround & Service Estimator */}
      <section
        aria-labelledby="estimator-heading"
        className="py-14 sm:py-20 bg-slate-50 dark:bg-[#091428] border-y border-slate-200/80 dark:border-slate-800/80 cv-auto"
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
            <Reveal className="lg:col-span-5 flex flex-col justify-center space-y-4">
              <p className="text-xs font-semibold tracking-widest uppercase text-[#1D4ED8] dark:text-[#D9B864]">
                Manuscript Planner
              </p>
              <h2
                id="estimator-heading"
                className="text-2xl sm:text-4xl font-semibold tracking-tight text-[#091428] dark:text-white [text-wrap:balance]"
              >
                Estimate your timeline before you reach out.
              </h2>
              <p className="text-base leading-relaxed text-slate-600 dark:text-slate-300">
                Select the editorial service you need and adjust your approximate word count to
                preview typical turnaround time and deliverables—then send your details straight to{' '}
                <span className="font-medium text-[#091428] dark:text-white">
                  {SITE_CONFIG.email}
                </span>
                .
              </p>
              <div className="pt-2 flex flex-wrap gap-3 text-xs text-slate-600 dark:text-slate-400">
                <span className="inline-flex items-center gap-1.5">
                  <Check className="w-3.5 h-3.5 text-[#C8A24A]" aria-hidden="true" />
                  Custom quote per manuscript
                </span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1.5">
                  <Check className="w-3.5 h-3.5 text-[#C8A24A]" aria-hidden="true" />
                  No hidden fees
                </span>
              </div>
            </Reveal>

            <Reveal delayMs={75} className="lg:col-span-7">
              <div className="card-3d rounded-2xl border border-[#C8A24A]/45 bg-white dark:bg-[#0F1E3D] p-6 sm:p-8 shadow-sm space-y-6">
                <div>
                  <label
                    htmlFor="home-estimator-service"
                    className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2.5"
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5 text-[#C8A24A]" aria-hidden="true" />
                    1. Choose Editorial Service
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {SITE_CONFIG.services.map((srv) => {
                      const active = srv.id === selectedService.id;
                      return (
                        <button
                          key={srv.id}
                          type="button"
                          onClick={() => setSelectedServiceId(srv.id)}
                          className={`px-3 py-2 rounded-lg text-xs font-semibold text-left border transition-colors ${
                            active
                              ? 'border-[#1D4ED8] bg-[#1D4ED8] text-white dark:border-[#C8A24A] dark:bg-[#C8A24A] dark:text-[#091428]'
                              : 'border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-[#091428] text-slate-700 dark:text-slate-200 hover:border-[#C8A24A]'
                          }`}
                        >
                          {srv.title}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <div className="flex flex-wrap items-baseline justify-between gap-2 mb-2">
                    <label
                      htmlFor="home-estimator-words"
                      className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400"
                    >
                      2. Manuscript Length
                    </label>
                    <span className="font-display text-xl font-bold text-[#091428] dark:text-[#D9B864] tabular-nums">
                      {formattedWords} words
                    </span>
                  </div>

                  <input
                    id="home-estimator-words"
                    type="range"
                    min={5000}
                    max={150000}
                    step={5000}
                    value={wordCount}
                    onChange={(e) => setWordCount(Number(e.target.value))}
                    className="w-full accent-[#1D4ED8] dark:accent-[#C8A24A] cursor-pointer"
                  />

                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {WORD_PRESETS.map((preset) => (
                      <button
                        key={preset.value}
                        type="button"
                        onClick={() => setWordCount(preset.value)}
                        className={`px-2.5 py-1 rounded-md text-xs font-medium border transition-colors tabular-nums ${
                          wordCount === preset.value
                            ? 'border-[#C8A24A] bg-[#C8A24A]/15 text-[#091428] dark:text-[#D9B864]'
                            : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-[#C8A24A]'
                        }`}
                      >
                        {preset.label} words
                      </button>
                    ))}
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50/80 dark:bg-[#091428] p-4 sm:p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Estimated Turnaround
                      </p>
                      <p className="mt-0.5 inline-flex items-center gap-1.5 text-lg font-semibold text-[#091428] dark:text-white tabular-nums">
                        <Clock className="w-4 h-4 text-[#C8A24A]" aria-hidden="true" />
                        {turnaroundEstimate}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        trackButtonClick('Estimator Request Quote', 'home_estimator');
                        onRequestEstimatorQuote(selectedService.title, `${formattedWords} words`);
                      }}
                      className="btn-3d group inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-xs sm:text-sm font-semibold bg-[#1D4ED8] text-white hover:bg-[#1e40af] dark:bg-[#C8A24A] dark:text-[#091428] dark:hover:bg-[#d9b864] transition-colors whitespace-nowrap"
                    >
                      Request Quote for This Manuscript
                      <ArrowRight
                        className="w-4 h-4 transition-transform group-hover:translate-x-1"
                        aria-hidden="true"
                      />
                    </button>
                  </div>

                  <ul className="pt-3 border-t border-slate-200 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs text-slate-600 dark:text-slate-300">
                    {selectedService.deliverables.map((item) => (
                      <li key={item} className="leading-relaxed">
                        — {item}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* 4-Step Editorial Process Overview on First Page */}
      <section aria-labelledby="home-process-heading" className="py-14 sm:py-20 bg-white dark:bg-[#060e1d] cv-auto">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-10">
          <Reveal className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
            <div className="max-w-2xl space-y-2.5">
              <p className="text-xs font-semibold tracking-widest uppercase text-[#1D4ED8] dark:text-[#D9B864]">
                How We Work
              </p>
              <h2
                id="home-process-heading"
                className="text-2xl sm:text-4xl font-semibold tracking-tight text-[#091428] dark:text-white [text-wrap:balance]"
              >
                Four calm steps from draft to revision clarity.
              </h2>
            </div>
            <button
              type="button"
              onClick={onNavigateProcess}
              className="group inline-flex items-center gap-1.5 text-sm font-semibold text-[#1D4ED8] dark:text-[#D9B864] hover:underline whitespace-nowrap shrink-0"
            >
              Full process overview
              <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
            </button>
          </Reveal>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {SITE_CONFIG.processSteps.map((step, idx) => (
              <Reveal key={step.number} delayMs={(idx % 2) * 75} className="h-full">
                <div className="card-3d h-full rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0F1E3D]/70 p-6">
                  <p className="font-display text-2xl font-semibold text-[#C8A24A] tabular-nums">
                    {step.number}.
                  </p>
                  <h3 className="mt-3 text-lg font-semibold text-[#091428] dark:text-white">
                    {step.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                    {step.description}
                  </p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Supported Genres & Direct Contact Strip */}
      <section
        aria-labelledby="home-genres-heading"
        className="py-14 sm:py-16 bg-slate-50/80 dark:bg-[#091428] border-t border-slate-200/80 dark:border-slate-800/80 cv-auto"
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-10">
          <Reveal className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
            <div className="max-w-2xl space-y-2.5">
              <p className="text-xs font-semibold tracking-widest uppercase text-[#1D4ED8] dark:text-[#D9B864]">
                Genres &amp; Story Focus
              </p>
              <h2
                id="home-genres-heading"
                className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#091428] dark:text-white [text-wrap:balance]"
              >
                Tailored editorial eyes across fiction and non-fiction.
              </h2>
            </div>
            <button
              type="button"
              onClick={onNavigatePortfolio}
              className="group inline-flex items-center gap-1.5 text-sm font-semibold text-[#1D4ED8] dark:text-[#D9B864] hover:underline whitespace-nowrap shrink-0"
            >
              Explore genres
              <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
            </button>
          </Reveal>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {SITE_CONFIG.genres.map((genre, idx) => (
              <Reveal key={genre.name} delayMs={(idx % 2) * 75} className="h-full">
                <div className="card-3d h-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1E3D]/80 p-5">
                  <h3 className="text-sm font-semibold text-[#091428] dark:text-white">
                    {genre.name}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                    {genre.focus}
                  </p>
                </div>
              </Reveal>
            ))}
          </div>

          {/* Interactive Before & After Editorial Sample Showcase */}
          <div className="pt-6 space-y-6">
            <Reveal className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
              <div className="max-w-2xl space-y-2">
                <p className="text-xs font-semibold tracking-widest uppercase text-[#1D4ED8] dark:text-[#D9B864]">
                  Editorial Craft Preview
                </p>
                <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#091428] dark:text-white [text-wrap:balance]">
                  See how margin feedback &amp; polish work in practice.
                </h2>
              </div>

              <div className="flex flex-wrap gap-2">
                {EDITORIAL_SAMPLES.map((sample) => {
                  const active = sample.id === selectedSample.id;
                  return (
                    <button
                      key={sample.id}
                      type="button"
                      onClick={() => {
                        setActiveSampleId(sample.id);
                        setSampleMode('after');
                      }}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                        active
                          ? 'border-[#1D4ED8] bg-[#1D4ED8] text-white dark:border-[#C8A24A] dark:bg-[#C8A24A] dark:text-[#091428]'
                          : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0F1E3D] text-slate-700 dark:text-slate-200 hover:border-[#C8A24A]'
                      }`}
                    >
                      {sample.service}
                    </button>
                  );
                })}
              </div>
            </Reveal>

            <Reveal>
              <div className="card-3d rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1E3D] p-6 sm:p-8 space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
                  <div className="flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
                    <FileText className="w-4 h-4 text-[#C8A24A]" aria-hidden="true" />
                    <span>{selectedSample.context}</span>
                  </div>

                  <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 p-0.5 bg-slate-50 dark:bg-[#091428] self-start">
                    <button
                      type="button"
                      onClick={() => setSampleMode('before')}
                      className={`px-3 py-1 rounded-md text-xs font-semibold transition-colors ${
                        sampleMode === 'before'
                          ? 'bg-[#091428] text-white dark:bg-[#C8A24A] dark:text-[#091428]'
                          : 'text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      Original Draft
                    </button>
                    <button
                      type="button"
                      onClick={() => setSampleMode('after')}
                      className={`px-3 py-1 rounded-md text-xs font-semibold transition-colors ${
                        sampleMode === 'after'
                          ? 'bg-[#1D4ED8] text-white dark:bg-[#C8A24A] dark:text-[#091428]'
                          : 'text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      Edited &amp; Polished
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
                  <div className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-[#091428] p-5 flex flex-col justify-between">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                      {sampleMode === 'before' ? 'Before Editorial Pass' : 'After Editorial Pass'}
                    </p>
                    <p className="font-display text-base sm:text-lg leading-relaxed text-[#091428] dark:text-white">
                      “{sampleMode === 'before' ? selectedSample.beforeText : selectedSample.afterText}”
                    </p>
                  </div>

                  <div className="lg:col-span-5 rounded-xl border border-[#C8A24A]/50 bg-[#091428] text-white p-5 flex flex-col justify-between space-y-4">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-[#D9B864] mb-1.5">
                        Editor Margin Note
                      </p>
                      <p className="text-sm leading-relaxed text-slate-200">
                        {selectedSample.marginNote}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        trackButtonClick('Sample Book Service', 'home_sample_preview');
                        onRequestEstimatorQuote(selectedSample.service, '');
                      }}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#D9B864] hover:underline self-start"
                    >
                      Book {selectedSample.service}
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </div>
            </Reveal>
          </div>

          {/* Past Projects Showcase on First Page */}
          <div className="pt-8">
            <PastProjectsSection
              compactHeader
              onRequestSimilarProject={(service, wordCountText) =>
                onRequestEstimatorQuote(service, wordCountText)
              }
            />
          </div>

          {/* Frequently Asked Questions Accordion */}
          <div className="pt-6 space-y-5">
            <Reveal className="max-w-2xl space-y-2">
              <p className="text-xs font-semibold tracking-widest uppercase text-[#1D4ED8] dark:text-[#D9B864]">
                Author Questions
              </p>
              <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#091428] dark:text-white">
                Frequently asked questions.
              </h2>
            </Reveal>

            <div className="space-y-2.5">
              {AUTHOR_FAQS.map((faq, idx) => {
                const isOpen = openFaqIdx === idx;
                return (
                  <div
                    key={faq.question}
                    className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1E3D]/80 overflow-hidden"
                  >
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                      className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left hover:bg-slate-50 dark:hover:bg-[#0F1E3D] transition-colors"
                    >
                      <span className="text-sm sm:text-base font-semibold text-[#091428] dark:text-white">
                        {faq.question}
                      </span>
                      <ChevronDown
                        className={`w-4 h-4 shrink-0 text-[#C8A24A] transition-transform duration-200 ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                    {isOpen && (
                      <div className="px-5 pb-4 pt-0 text-sm leading-relaxed text-slate-600 dark:text-slate-300 border-t border-slate-100 dark:border-slate-800/80">
                        <p className="pt-3">{faq.answer}</p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Direct First-Page Inquiry & Social Bar */}
          <Reveal>
            <div className="card-3d rounded-2xl border border-[#C8A24A]/45 bg-[#091428] text-white p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
              <div className="space-y-1.5 max-w-xl">
                <p className="text-xs font-semibold tracking-widest uppercase text-[#D9B864]">
                  Ready When You Are
                </p>
                <h3 className="text-xl sm:text-2xl font-semibold">
                  Send your manuscript details or connect with Flaky Reads.
                </h3>
                <p className="text-sm text-slate-300">
                  Direct inbox: {SITE_CONFIG.email} · Follow updates on TikTok and Instagram.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    trackButtonClick('Home Bottom Contact', 'home_bottom_cta');
                    onNavigateContact();
                  }}
                  className="btn-3d inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold bg-[#C8A24A] text-[#091428] hover:bg-[#d9b864] transition-colors whitespace-nowrap"
                >
                  <Mail className="w-4 h-4" aria-hidden="true" />
                  Open Contact Form
                </button>
                <a
                  href={`https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(SITE_CONFIG.email)}&su=${encodeURIComponent('[Flaky Reads] Manuscript Inquiry')}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => trackButtonClick('Home Bottom Gmail', 'home_bottom_cta')}
                  className="btn-3d inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg text-sm font-semibold border border-[#C8A24A]/60 text-white hover:bg-[#0F1E3D] transition-colors whitespace-nowrap"
                >
                  <ExternalLink className="w-4 h-4" aria-hidden="true" />
                  Open in Gmail
                </a>
                {SITE_CONFIG.social.tiktokUrl && (
                  <a
                    href={SITE_CONFIG.social.tiktokUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => trackButtonClick('TikTok', 'home_bottom_cta')}
                    className="px-3.5 py-2.5 rounded-lg text-xs font-semibold border border-slate-700 text-slate-200 hover:border-[#C8A24A] hover:text-[#D9B864] transition-colors whitespace-nowrap"
                  >
                    TikTok
                  </a>
                )}
                {SITE_CONFIG.social.instagramUrl && (
                  <a
                    href={SITE_CONFIG.social.instagramUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => trackButtonClick('Instagram', 'home_bottom_cta')}
                    className="px-3.5 py-2.5 rounded-lg text-xs font-semibold border border-slate-700 text-slate-200 hover:border-[#C8A24A] hover:text-[#D9B864] transition-colors whitespace-nowrap"
                  >
                    Instagram
                  </a>
                )}
              </div>
            </div>
          </Reveal>
        </div>
      </section>
    </>
  );
}
