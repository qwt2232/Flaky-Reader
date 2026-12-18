import { useEffect, useState } from 'react';
import {
  ArrowRight,
  BookMarked,
  CheckCircle2,
  Eye,
  Film,
  Image as ImageIcon,
  Pause,
  Play,
  X,
} from 'lucide-react';
import { SITE_CONFIG, type PastProjectItem } from '../config/site';
import { trackButtonClick } from '../lib/analytics';
import { Reveal } from './Reveal';

interface PastProjectsSectionProps {
  onRequestSimilarProject: (serviceTitle: string, wordCountText: string) => void;
  compactHeader?: boolean;
}

const PROJECT_FILTERS = [
  'All',
  'Beta Reading',
  'Developmental Editing',
  'Line & Copy Editing',
  'Proofreading',
  'Ghostwriting',
  'Manuscript Critique',
];

function isSafeMediaUrl(url?: string): boolean {
  if (!url) return false;
  return url.startsWith('/') || url.startsWith('https://');
}

export function PastProjectsSection({
  onRequestSimilarProject,
  compactHeader = false,
}: PastProjectsSectionProps) {
  const [activeFilter, setActiveFilter] = useState<string>('All');
  const [activeProof, setActiveProof] = useState<PastProjectItem | null>(null);
  const [proofViewMode, setProofViewMode] = useState<'media' | 'reel'>('media');
  const [reelSlide, setReelSlide] = useState<number>(0);
  const [reelPlaying, setReelPlaying] = useState<boolean>(true);

  const projects =
    activeFilter === 'All'
      ? SITE_CONFIG.pastProjects
      : SITE_CONFIG.pastProjects.filter((p) => p.service === activeFilter);

  useEffect(() => {
    if (!activeProof) return;

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setActiveProof(null);
      }
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [activeProof]);

  useEffect(() => {
    if (!activeProof || proofViewMode !== 'reel' || !reelPlaying) return;
    const timer = window.setInterval(() => {
      setReelSlide((prev) => (prev + 1) % 3);
    }, 4500);
    return () => window.clearInterval(timer);
  }, [activeProof, proofViewMode, reelPlaying]);

  function openProjectProof(project: PastProjectItem, initialMode: 'media' | 'reel' = 'media') {
    trackButtonClick('Inspect Project Proof', `past_project_${project.id}`);
    setActiveProof(project);
    setProofViewMode(initialMode);
    setReelSlide(0);
    setReelPlaying(true);
  }

  return (
    <div className="space-y-8">
      <Reveal className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
        <div className="max-w-2xl space-y-2">
          <p className="text-xs font-semibold tracking-widest uppercase text-[#1D4ED8] dark:text-[#D9B864]">
            Past Projects &amp; Editorial Proof
          </p>
          <h2
            className={
              compactHeader
                ? 'text-2xl sm:text-3xl font-semibold tracking-tight text-[#091428] dark:text-white [text-wrap:balance]'
                : 'text-2xl sm:text-4xl font-semibold tracking-tight text-[#091428] dark:text-white [text-wrap:balance]'
            }
          >
            Selected books &amp; manuscript proof shaped with Flaky Reads.
          </h2>
          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
            Inspect annotated manuscript spreads, structural roadmaps, and before-and-after
            editorial proof across fiction, memoir, romance, thriller, and YA projects.
          </p>
        </div>
      </Reveal>

      {/* Clean Service Filter Tabs */}
      <div
        className="flex flex-wrap items-center gap-1.5 p-1.5 rounded-xl bg-white dark:bg-[#060e1d] border border-slate-200 dark:border-slate-800"
        role="tablist"
        aria-label="Filter past projects by service"
      >
        {PROJECT_FILTERS.map((filterName) => {
          const active = activeFilter === filterName;
          return (
            <button
              key={filterName}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveFilter(filterName)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                active
                  ? 'bg-[#091428] text-white dark:bg-[#C8A24A] dark:text-[#091428]'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#0F1E3D]'
              }`}
            >
              {filterName}
            </button>
          );
        })}
      </div>

      {/* Project Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {projects.map((project, idx) => {
          const hasVideo = isSafeMediaUrl(project.proofVideoUrl);
          return (
            <Reveal key={project.id} delayMs={(idx % 2) * 75} className="h-full">
              <article className="card-3d h-full flex flex-col justify-between rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1E3D]/85 overflow-hidden">
                <div>
                  {/* Editorial Proof Image Preview */}
                  <button
                    type="button"
                    onClick={() => openProjectProof(project, 'media')}
                    aria-label={`Inspect editorial proof for ${project.title}`}
                    className="group relative block w-full aspect-[4/3] overflow-hidden bg-[#091428] text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C8A24A]"
                  >
                    <div className="absolute inset-0 flex flex-col items-center justify-center p-4 text-center text-white/80 bg-gradient-to-br from-[#091428] via-[#0F1E3D] to-[#162b56]">
                      <BookMarked className="w-7 h-7 text-[#D9B864] mb-1.5" aria-hidden="true" />
                      <span className="font-display text-sm">{project.proofTypeLabel}</span>
                    </div>

                    <img
                      src={project.proofImage}
                      alt={`${project.proofTypeLabel} for ${project.title}`}
                      width={1200}
                      height={900}
                      referrerPolicy="no-referrer"
                      loading="lazy"
                      decoding="async"
                      className="relative z-10 w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                    />

                    <div className="absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-[#060e1d]/90 via-[#060e1d]/45 to-transparent p-4 flex items-end justify-between gap-3">
                      <p className="text-xs font-medium text-[#EBD599] leading-snug">
                        {project.proofTypeLabel}
                      </p>
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-white shrink-0">
                        {hasVideo ? (
                          <>
                            <Film className="w-3.5 h-3.5 text-[#D9B864]" aria-hidden="true" />
                            Watch Proof
                          </>
                        ) : (
                          <>
                            <Eye className="w-3.5 h-3.5 text-[#D9B864]" aria-hidden="true" />
                            View Proof
                          </>
                        )}
                      </span>
                    </div>
                  </button>

                  {/* Card Details */}
                  <div className="p-6 pb-4 space-y-3">
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span className="inline-flex items-center gap-1.5 font-semibold text-[#1D4ED8] dark:text-[#D9B864]">
                        <BookMarked className="w-3.5 h-3.5" aria-hidden="true" />
                        {project.service}
                      </span>
                      <span className="tabular-nums">{project.year}</span>
                    </div>

                    <div>
                      <h3 className="text-lg font-semibold text-[#091428] dark:text-white leading-snug">
                        {project.title}
                      </h3>
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                        {project.authorLabel} · {project.genre} · {project.wordCount}
                      </p>
                    </div>

                    <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                      {project.summary}
                    </p>

                    <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-start gap-2 text-xs text-slate-700 dark:text-slate-200">
                      <CheckCircle2
                        className="w-4 h-4 text-[#C8A24A] shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <span className="leading-relaxed">{project.outcome}</span>
                    </div>
                  </div>
                </div>

                {/* Card Footer Actions */}
                <div className="px-6 pb-5 pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => openProjectProof(project, 'reel')}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:text-[#1D4ED8] dark:hover:text-[#D9B864] transition-colors whitespace-nowrap"
                  >
                    <Play className="w-3.5 h-3.5 text-[#C8A24A]" aria-hidden="true" />
                    Before &amp; After Reel
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      trackButtonClick('Book Similar Scope', `past_project_${project.id}`);
                      onRequestSimilarProject(project.service, project.wordCount);
                    }}
                    className="group inline-flex items-center gap-1.5 text-xs font-semibold text-[#1D4ED8] dark:text-[#D9B864] hover:underline whitespace-nowrap"
                  >
                    Request Quote
                    <ArrowRight
                      className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1"
                      aria-hidden="true"
                    />
                  </button>
                </div>
              </article>
            </Reveal>
          );
        })}
      </div>

      {/* Full-Resolution Proof & Reel Lightbox Modal */}
      {activeProof && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#060e1d]/85 animate-fade-in"
          role="dialog"
          aria-modal="true"
          aria-labelledby="project-proof-modal-title"
          onClick={() => setActiveProof(null)}
        >
          <div
            className="w-full max-w-3xl max-h-[92vh] overflow-y-auto rounded-2xl border border-[#C8A24A]/50 bg-white dark:bg-[#091428] shadow-2xl animate-modal-in"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-slate-200 dark:border-slate-800">
              <div className="space-y-1">
                <p className="text-xs font-semibold tracking-wider uppercase text-[#1D4ED8] dark:text-[#D9B864]">
                  {activeProof.service} · {activeProof.proofTypeLabel}
                </p>
                <h3
                  id="project-proof-modal-title"
                  className="text-xl font-semibold text-[#091428] dark:text-white"
                >
                  {activeProof.title}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {activeProof.authorLabel} · {activeProof.genre} · {activeProof.wordCount}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setActiveProof(null)}
                aria-label="Close proof viewer"
                className="p-2 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            {/* Viewer Mode Tabs */}
            <div className="px-6 pt-4 flex flex-wrap items-center justify-between gap-3">
              <div
                className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-[#0F1E3D]"
                role="tablist"
                aria-label="Proof viewer mode"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={proofViewMode === 'media'}
                  onClick={() => setProofViewMode('media')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    proofViewMode === 'media'
                      ? 'bg-white dark:bg-[#C8A24A] text-[#091428] shadow-sm'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {isSafeMediaUrl(activeProof.proofVideoUrl) ? (
                    <Film className="w-3.5 h-3.5" aria-hidden="true" />
                  ) : (
                    <ImageIcon className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                  {isSafeMediaUrl(activeProof.proofVideoUrl) ? 'Video & Photo Proof' : 'Proof Photo'}
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={proofViewMode === 'reel'}
                  onClick={() => {
                    setProofViewMode('reel');
                    setReelPlaying(true);
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    proofViewMode === 'reel'
                      ? 'bg-white dark:bg-[#C8A24A] text-[#091428] shadow-sm'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <Play className="w-3.5 h-3.5" aria-hidden="true" />
                  Before &amp; After Walkthrough
                </button>
              </div>

              {proofViewMode === 'reel' && (
                <button
                  type="button"
                  onClick={() => setReelPlaying((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-[#C8A24A] transition-colors"
                >
                  {reelPlaying ? (
                    <>
                      <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                      Pause Reel
                    </>
                  ) : (
                    <>
                      <Play className="w-3.5 h-3.5" aria-hidden="true" />
                      Play Reel
                    </>
                  )}
                </button>
              )}
            </div>

            {/* Proof Media Content */}
            <div className="p-6 space-y-5">
              {proofViewMode === 'media' ? (
                <div className="space-y-3">
                  <div className="relative rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-[#091428] aspect-[4/3]">
                    {isSafeMediaUrl(activeProof.proofVideoUrl) ? (
                      <video
                        src={activeProof.proofVideoUrl}
                        poster={activeProof.proofImage}
                        controls
                        playsInline
                        preload="metadata"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <img
                        src={activeProof.proofImage}
                        alt={`${activeProof.proofTypeLabel} for ${activeProof.title}`}
                        width={1200}
                        height={900}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    )}
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {activeProof.proofCaption}
                  </p>
                </div>
              ) : (
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0F1E3D] overflow-hidden">
                  {/* Walkthrough Stage Frame */}
                  <div className="p-5 sm:p-6 min-h-[270px] flex flex-col justify-between space-y-4">
                    {reelSlide === 0 && (
                      <div className="space-y-4 animate-fade-in">
                        <p className="text-xs font-semibold uppercase tracking-wider text-[#1D4ED8] dark:text-[#D9B864]">
                          Stage 1 of 3 · Verified Project Proof
                        </p>
                        <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
                          <div className="sm:col-span-6 rounded-lg overflow-hidden border border-slate-200 dark:border-slate-700 aspect-[4/3] bg-[#091428]">
                            <img
                              src={activeProof.proofImage}
                              alt={activeProof.proofTypeLabel}
                              width={1200}
                              height={900}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <div className="sm:col-span-6 space-y-2">
                            <h4 className="text-base font-semibold text-[#091428] dark:text-white">
                              {activeProof.proofTypeLabel}
                            </h4>
                            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                              {activeProof.proofCaption}
                            </p>
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                              {activeProof.summary}
                            </p>
                          </div>
                        </div>
                      </div>
                    )}

                    {reelSlide === 1 && (
                      <div className="space-y-4 animate-fade-in">
                        <p className="text-xs font-semibold uppercase tracking-wider text-[#1D4ED8] dark:text-[#D9B864]">
                          Stage 2 of 3 · Before &amp; After Craft Sample
                        </p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#091428] p-4 space-y-1.5">
                            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                              Before Revision
                            </p>
                            <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                              {activeProof.proofExcerpt.before}
                            </p>
                          </div>
                          <div className="rounded-xl border border-[#C8A24A]/60 bg-white dark:bg-[#091428] p-4 space-y-1.5">
                            <p className="text-xs font-semibold text-[#1D4ED8] dark:text-[#D9B864]">
                              After Flaky Reads Pass
                            </p>
                            <p className="text-sm text-[#091428] dark:text-white leading-relaxed">
                              {activeProof.proofExcerpt.after}
                            </p>
                          </div>
                        </div>
                        <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                          <span className="font-semibold text-[#091428] dark:text-white">
                            Editor note:
                          </span>{' '}
                          {activeProof.proofExcerpt.editorNote}
                        </p>
                      </div>
                    )}

                    {reelSlide === 2 && (
                      <div className="space-y-4 animate-fade-in">
                        <p className="text-xs font-semibold uppercase tracking-wider text-[#1D4ED8] dark:text-[#D9B864]">
                          Stage 3 of 3 · Deliverables &amp; Outcome
                        </p>
                        <ul className="space-y-2.5 text-sm text-slate-700 dark:text-slate-200">
                          {activeProof.deliverables.map((item) => (
                            <li key={item} className="flex items-start gap-2.5">
                              <CheckCircle2
                                className="w-4 h-4 text-[#C8A24A] shrink-0 mt-0.5"
                                aria-hidden="true"
                              />
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                        <div className="rounded-xl border border-[#C8A24A]/40 bg-[#091428] text-white p-4 text-xs sm:text-sm">
                          <span className="font-semibold text-[#D9B864]">Final Outcome:</span>{' '}
                          {activeProof.outcome}
                        </div>
                      </div>
                    )}

                    {/* Slide Controls */}
                    <div className="pt-3 border-t border-slate-200 dark:border-slate-700 flex flex-wrap items-center gap-2">
                      {['1. Proof Visual', '2. Before & After', '3. Deliverables'].map(
                        (label, slideIdx) => (
                          <button
                            key={label}
                            type="button"
                            onClick={() => {
                              setReelSlide(slideIdx);
                              setReelPlaying(false);
                            }}
                            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                              reelSlide === slideIdx
                                ? 'bg-[#091428] text-white dark:bg-[#C8A24A] dark:text-[#091428]'
                                : 'bg-white dark:bg-[#091428] text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
                            }`}
                          >
                            {label}
                          </button>
                        )
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Bottom Summary & Quote Action */}
              <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  Outcome: {activeProof.outcome}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    const chosen = activeProof;
                    setActiveProof(null);
                    trackButtonClick('Book Similar Scope', `proof_modal_${chosen.id}`);
                    onRequestSimilarProject(chosen.service, chosen.wordCount);
                  }}
                  className="btn-3d inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg text-xs font-semibold bg-[#1D4ED8] hover:bg-[#1e40af] text-white dark:bg-[#C8A24A] dark:text-[#091428] dark:hover:bg-[#d9b864] transition-colors whitespace-nowrap shrink-0"
                >
                  Request Similar {activeProof.service}
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
