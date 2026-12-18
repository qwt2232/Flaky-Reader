import React, { useId, useState } from 'react';
import { ArrowRight, CheckCircle2, Loader2, MessageSquarePlus, Star, X } from 'lucide-react';
import { SITE_CONFIG } from '../config/site';
import { trackButtonClick } from '../lib/analytics';
import { Reveal } from './Reveal';

export interface AuthorReview {
  id: string;
  authorName: string;
  bookTitle: string;
  genre: string;
  serviceUsed: string;
  rating: number;
  reviewText: string;
  createdAt: string;
}

interface TestimonialsSectionProps {
  reviews: AuthorReview[];
  onReviewAdded: (review: AuthorReview) => void;
  onRequestServiceQuote: (serviceTitle: string, source: string) => void;
  onExploreService: () => void;
  onNotify: (type: 'success' | 'warning' | 'error', text: string) => void;
  compact?: boolean;
}

const REVIEW_SERVICES = SITE_CONFIG.serviceOptions.filter((s) => s !== 'Other Editorial Inquiry');

function formatReviewDate(iso: string): string {
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    return d.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
  } catch {
    return '';
  }
}

export function TestimonialsSection({
  reviews,
  onReviewAdded,
  onRequestServiceQuote,
  onExploreService,
  onNotify,
  compact = false,
}: TestimonialsSectionProps) {
  const formId = useId();
  const [activeFilter, setActiveFilter] = useState<string>('All');
  const [showForm, setShowForm] = useState<boolean>(!compact);

  const [authorName, setAuthorName] = useState('');
  const [bookTitle, setBookTitle] = useState('');
  const [genre, setGenre] = useState('');
  const [serviceUsed, setServiceUsed] = useState<string>('Beta Reading');
  const [rating, setRating] = useState<number>(5);
  const [hoverRating, setHoverRating] = useState<number | null>(null);
  const [reviewText, setReviewText] = useState('');
  const [honeypot, setHoneypot] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [submittedNotice, setSubmittedNotice] = useState<string | null>(null);

  const totalCount = reviews.length;
  const averageRating =
    totalCount > 0
      ? (reviews.reduce((sum, r) => sum + (r.rating || 5), 0) / totalCount).toFixed(1)
      : '5.0';

  const filteredReviews =
    activeFilter === 'All'
      ? reviews
      : reviews.filter((r) => r.serviceUsed === activeFilter);

  const visibleReviews = filteredReviews;

  async function handleSubmitReview(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (submitting) return;

    setFormError(null);
    setSubmittedNotice(null);

    const trimmedAuthor = authorName.trim();
    const trimmedReview = reviewText.trim();

    if (!trimmedAuthor || !serviceUsed || !trimmedReview) {
      const msg = 'Please complete your name, related service, and review before submitting.';
      setFormError(msg);
      onNotify('warning', msg);
      return;
    }

    if (trimmedReview.length < 15) {
      const msg = 'Please share at least 15 characters in your review.';
      setFormError(msg);
      onNotify('warning', msg);
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          authorName: trimmedAuthor,
          bookTitle: bookTitle.trim(),
          genre: genre.trim(),
          serviceUsed,
          rating,
          reviewText: trimmedReview,
          _honey: honeypot,
        }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        review?: AuthorReview;
        error?: string;
      };

      if (!res.ok || !data.ok || !data.review) {
        const errText = data.error || 'Could not save your review right now. Please try again.';
        setFormError(errText);
        onNotify('error', errText);
        return;
      }

      onReviewAdded(data.review);
      setActiveFilter('All');
      setAuthorName('');
      setBookTitle('');
      setGenre('');
      setRating(5);
      setReviewText('');
      const okMsg = 'Thank you for sharing your testimony! Your review is now live on Flaky Reads.';
      setSubmittedNotice(okMsg);
      onNotify('success', okMsg);
    } catch {
      const errText = 'Could not connect to save your review. Please try again.';
      setFormError(errText);
      onNotify('error', errText);
    } finally {
      setSubmitting(false);
    }
  }

  const inputBase =
    'w-full rounded-lg border border-slate-300 dark:border-slate-700 px-3.5 py-2.5 text-sm bg-white dark:bg-[#091428] text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#1D4ED8] dark:focus-visible:outline-[#D9B864]';

  return (
    <section
      aria-labelledby="testimonials-heading"
      className={
        compact
          ? 'py-14 sm:py-20 bg-white dark:bg-[#060e1d] cv-auto'
          : 'py-14 sm:py-20 bg-slate-50 dark:bg-[#091428] border-t border-slate-200/80 dark:border-slate-800/80'
      }
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-10">
        {/* Header & Rating Summary */}
        <Reveal className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <p className="text-xs font-semibold tracking-widest uppercase text-[#1D4ED8] dark:text-[#D9B864]">
              Author Testimonials &amp; Reviews
            </p>
            <h2
              id="testimonials-heading"
              className="text-2xl sm:text-4xl font-semibold tracking-tight text-[#091428] dark:text-white [text-wrap:balance]"
            >
              Trusted by authors shaping stories across genres.
            </h2>
            <div className="flex flex-wrap items-center gap-3 text-sm text-slate-600 dark:text-slate-300">
              <div className="inline-flex items-center gap-1" aria-label={`${averageRating} out of 5 stars`}>
                {[1, 2, 3, 4, 5].map((n) => (
                  <Star
                    key={n}
                    className="w-4 h-4 fill-[#C8A24A] text-[#C8A24A]"
                    aria-hidden="true"
                  />
                ))}
              </div>
              <span className="font-semibold text-[#091428] dark:text-white tabular-nums">
                {averageRating} / 5.0
              </span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">
                {totalCount} {totalCount === 1 ? 'Author Review' : 'Author Reviews'}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => {
                trackButtonClick('Add Author Review', 'testimonials_section');
                setShowForm((prev) => !prev);
              }}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold bg-[#091428] text-white hover:bg-[#162b56] dark:bg-[#C8A24A] dark:text-[#091428] dark:hover:bg-[#d9b864] transition-colors whitespace-nowrap"
            >
              {showForm ? (
                <>
                  <X className="w-4 h-4" aria-hidden="true" />
                  Hide Review Form
                </>
              ) : (
                <>
                  <MessageSquarePlus className="w-4 h-4" aria-hidden="true" />
                  Add Your Review
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onExploreService}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold border border-slate-300 dark:border-slate-700 text-[#091428] dark:text-white hover:border-[#C8A24A] transition-colors whitespace-nowrap"
            >
              Explore Services
            </button>
          </div>
        </Reveal>

        {/* Add New Author Review & Testimony Form (tied to related service) */}
        {showForm && (
          <div className="rounded-2xl border border-[#C8A24A]/50 bg-white dark:bg-[#0F1E3D] p-6 sm:p-8 shadow-sm animate-fade-slide-up">
            <div className="max-w-2xl mb-6 space-y-1.5">
              <h3 className="text-xl sm:text-2xl font-semibold text-[#091428] dark:text-white">
                Share Your Author Testimony
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-300">
                Worked with Flaky Reads on a manuscript? Leave your rating, select the related
                service, and share your experience with fellow writers.
              </p>
            </div>

            {submittedNotice && (
              <div
                role="status"
                aria-live="polite"
                className="mb-5 rounded-xl border border-[#C8A24A] bg-[#091428] text-white p-4 text-sm flex items-start gap-3"
              >
                <CheckCircle2 className="w-5 h-5 text-[#D9B864] shrink-0 mt-0.5" aria-hidden="true" />
                <p>{submittedNotice}</p>
              </div>
            )}

            {formError && (
              <div
                role="alert"
                className="mb-5 rounded-xl border border-rose-300 dark:border-rose-700 bg-rose-50 dark:bg-rose-950/60 text-rose-900 dark:text-rose-100 p-4 text-sm"
              >
                {formError}
              </div>
            )}

            <form onSubmit={handleSubmitReview} noValidate className="space-y-4">
              <div className="sr-only" aria-hidden="true">
                <label htmlFor={`${formId}-honey`}>Leave blank</label>
                <input
                  id={`${formId}-honey`}
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  value={honeypot}
                  onChange={(e) => setHoneypot(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div>
                  <label
                    htmlFor={`${formId}-author`}
                    className="block text-sm font-medium text-slate-800 dark:text-slate-200 mb-1.5"
                  >
                    Author name <span className="text-rose-600 dark:text-rose-400">*</span>
                  </label>
                  <input
                    id={`${formId}-author`}
                    type="text"
                    required
                    placeholder="Your name or pen name"
                    value={authorName}
                    onChange={(e) => setAuthorName(e.target.value)}
                    className={inputBase}
                  />
                </div>

                <div>
                  <label
                    htmlFor={`${formId}-book`}
                    className="block text-sm font-medium text-slate-800 dark:text-slate-200 mb-1.5"
                  >
                    Book title <span className="text-xs font-normal text-slate-500">(optional)</span>
                  </label>
                  <input
                    id={`${formId}-book`}
                    type="text"
                    placeholder="Your book or project"
                    value={bookTitle}
                    onChange={(e) => setBookTitle(e.target.value)}
                    className={inputBase}
                  />
                </div>

                <div>
                  <label
                    htmlFor={`${formId}-genre`}
                    className="block text-sm font-medium text-slate-800 dark:text-slate-200 mb-1.5"
                  >
                    Genre <span className="text-xs font-normal text-slate-500">(optional)</span>
                  </label>
                  <input
                    id={`${formId}-genre`}
                    type="text"
                    placeholder="e.g., Romance, Fantasy"
                    value={genre}
                    onChange={(e) => setGenre(e.target.value)}
                    className={inputBase}
                  />
                </div>

                <div>
                  <label
                    htmlFor={`${formId}-service`}
                    className="block text-sm font-medium text-slate-800 dark:text-slate-200 mb-1.5"
                  >
                    Related service <span className="text-rose-600 dark:text-rose-400">*</span>
                  </label>
                  <select
                    id={`${formId}-service`}
                    value={serviceUsed}
                    onChange={(e) => setServiceUsed(e.target.value)}
                    className={inputBase}
                  >
                    {REVIEW_SERVICES.map((srv) => (
                      <option key={srv} value={srv}>
                        {srv}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center gap-3 pt-1">
                <span className="text-sm font-medium text-slate-800 dark:text-slate-200">
                  Your rating:
                </span>
                <div
                  className="inline-flex items-center gap-1"
                  role="radiogroup"
                  aria-label="Star rating"
                >
                  {[1, 2, 3, 4, 5].map((starValue) => {
                    const active = starValue <= (hoverRating ?? rating);
                    return (
                      <button
                        key={starValue}
                        type="button"
                        role="radio"
                        aria-checked={rating === starValue}
                        aria-label={`${starValue} ${starValue === 1 ? 'star' : 'stars'}`}
                        onClick={() => setRating(starValue)}
                        onMouseEnter={() => setHoverRating(starValue)}
                        onMouseLeave={() => setHoverRating(null)}
                        className="p-1.5 rounded-md hover:bg-slate-100 dark:hover:bg-[#091428] focus-visible:outline-2 focus-visible:outline-[#C8A24A]"
                      >
                        <Star
                          className={`w-5 h-5 transition-colors ${
                            active
                              ? 'fill-[#C8A24A] text-[#C8A24A]'
                              : 'text-slate-300 dark:text-slate-600'
                          }`}
                          aria-hidden="true"
                        />
                      </button>
                    );
                  })}
                  <span className="ml-2 text-xs font-semibold text-slate-600 dark:text-slate-300 tabular-nums">
                    {rating}.0 / 5.0
                  </span>
                </div>
              </div>

              <div>
                <label
                  htmlFor={`${formId}-review`}
                  className="block text-sm font-medium text-slate-800 dark:text-slate-200 mb-1.5"
                >
                  Your testimony &amp; review <span className="text-rose-600 dark:text-rose-400">*</span>
                </label>
                <textarea
                  id={`${formId}-review`}
                  rows={3}
                  required
                  placeholder="Share how Flaky Reads helped strengthen your manuscript..."
                  value={reviewText}
                  onChange={(e) => setReviewText(e.target.value)}
                  className={`${inputBase} resize-y min-h-[96px]`}
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg text-sm font-semibold bg-[#1D4ED8] hover:bg-[#1e40af] text-white dark:bg-[#C8A24A] dark:text-[#091428] dark:hover:bg-[#d9b864] disabled:opacity-65 transition-colors"
                >
                  {submitting && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
                  {submitting ? 'Publishing…' : 'Publish Review'}
                </button>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Reviews appear immediately alongside the related service.
                </p>
              </div>
            </form>
          </div>
        )}

        {/* Interactive Service Filter Tabs */}
        <div
          className="flex flex-wrap items-center gap-1.5 p-1.5 rounded-xl bg-white dark:bg-[#060e1d] border border-slate-200 dark:border-slate-800"
          role="tablist"
          aria-label="Filter testimonials by related service"
        >
          {['All', ...REVIEW_SERVICES].map((serviceTab) => {
            const active = activeFilter === serviceTab;
            return (
              <button
                key={serviceTab}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveFilter(serviceTab)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#091428] text-white dark:bg-[#C8A24A] dark:text-[#091428]'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#0F1E3D]'
                }`}
              >
                {serviceTab}
              </button>
            );
          })}
        </div>

        {/* Testimonials Grid */}
        {visibleReviews.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1E3D] p-8 text-center space-y-3">
            <p className="text-sm text-slate-600 dark:text-slate-300">
              No reviews have been posted for {activeFilter} yet.
            </p>
            <button
              type="button"
              onClick={() => {
                setServiceUsed(activeFilter === 'All' ? 'Beta Reading' : activeFilter);
                setShowForm(true);
              }}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold bg-[#1D4ED8] text-white dark:bg-[#C8A24A] dark:text-[#091428]"
            >
              Be the first to review {activeFilter}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {visibleReviews.map((review, idx) => {
              const dateLabel = formatReviewDate(review.createdAt);
              return (
                <Reveal key={review.id} delayMs={(idx % 2) * 100} className="h-full">
                  <article
                    className={`card-3d h-full flex flex-col justify-between rounded-2xl border border-slate-200 dark:border-slate-800 p-6 ${
                      compact ? 'bg-slate-50/70 dark:bg-[#0F1E3D]' : 'bg-white dark:bg-[#0F1E3D]'
                    }`}
                  >
                    <div className="space-y-4">
                      <div className="flex items-center justify-between gap-3">
                        <div
                          className="inline-flex items-center gap-1"
                          aria-label={`${review.rating} out of 5 stars`}
                        >
                          {[1, 2, 3, 4, 5].map((n) => (
                            <Star
                              key={n}
                              className={`w-4 h-4 ${
                                n <= review.rating
                                  ? 'fill-[#C8A24A] text-[#C8A24A]'
                                  : 'text-slate-300 dark:text-slate-600'
                              }`}
                              aria-hidden="true"
                            />
                          ))}
                          <span className="ml-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 tabular-nums">
                            {review.rating}.0 / 5
                          </span>
                        </div>

                        {dateLabel && (
                          <span className="text-xs text-slate-500 dark:text-slate-400">
                            {dateLabel}
                          </span>
                        )}
                      </div>

                      <blockquote className="text-sm sm:text-base leading-relaxed text-slate-700 dark:text-slate-200">
                        “{review.reviewText}”
                      </blockquote>
                    </div>

                    <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                      <div>
                        <p className="text-sm font-semibold text-[#091428] dark:text-white">
                          {review.authorName}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {[review.bookTitle, review.genre, review.serviceUsed]
                            .filter(Boolean)
                            .join(' · ')}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          onRequestServiceQuote(review.serviceUsed, `review_${review.id}`)
                        }
                        className="group inline-flex items-center gap-1.5 text-xs font-semibold text-[#1D4ED8] dark:text-[#D9B864] hover:underline whitespace-nowrap shrink-0"
                      >
                        Book {review.serviceUsed}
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
        )}
      </div>
    </section>
  );
}
