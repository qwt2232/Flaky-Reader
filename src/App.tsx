import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BarChart3,
  BookOpen,
  ExternalLink,
  Feather,
  Lock,
  Mail,
  Menu,
  MessageSquare,
  Shield,
  ShieldCheck,
  X,
} from 'lucide-react';
import { SITE_CONFIG } from './config/site';
import {
  ConsentStatus,
  getConsentStatus,
  getMeasurementId,
  initializeAnalyticsIfConsented,
  isAnalyticsConfigured,
  isTrackingActive,
  setConsentStatus,
  trackButtonClick,
  trackPageView,
} from './lib/analytics';
import { DEFAULT_AUTHOR_REVIEWS } from './data/defaultReviews';
import type { ToastMessage } from './components/ToastBanner';
import { AboutSection } from './components/AboutSection';
import { Reveal } from './components/Reveal';
import { ServicesSection } from './components/ServicesSection';
import { ThemeToggle3D } from './components/ThemeToggle3D';
import { HomeShowcaseExtras } from './components/HomeShowcaseExtras';
import { PastProjectsSection } from './components/PastProjectsSection';
import { TestimonialsSection, type AuthorReview } from './components/TestimonialsSection';

const ContactForm = lazy(() =>
  import('./components/ContactForm').then((m) => ({ default: m.ContactForm }))
);
const ContactModal = lazy(() =>
  import('./components/ContactModal').then((m) => ({ default: m.ContactModal }))
);
const ToastBanner = lazy(() =>
  import('./components/ToastBanner').then((m) => ({ default: m.ToastBanner }))
);
const CookieConsentBanner = lazy(() =>
  import('./components/CookieConsentBanner').then((m) => ({ default: m.CookieConsentBanner }))
);
const AnalyticsDashboard = lazy(() =>
  import('./components/AnalyticsDashboard').then((m) => ({ default: m.AnalyticsDashboard }))
);

function mergeReviewsWithDefaults(incoming: AuthorReview[]): AuthorReview[] {
  const seen = new Set(incoming.map((r) => r.id));
  const missing = DEFAULT_AUTHOR_REVIEWS.filter((r) => !seen.has(r.id));
  return [...incoming, ...missing];
}

type PageId =
  | 'home'
  | 'about'
  | 'services'
  | 'process'
  | 'portfolio'
  | 'testimonials'
  | 'contact'
  | 'analytics'
  | 'privacy'
  | 'terms';

const PAGE_TITLES: Record<PageId, string> = {
  home: 'Flaky Reads — Author Services, Beta Reading & Editorial Studio',
  about: 'About — Flaky Reads',
  services: 'Services — Flaky Reads',
  process: 'How It Works — Flaky Reads',
  portfolio: 'Genres & Focus — Flaky Reads',
  testimonials: 'Author Standards — Flaky Reads',
  contact: 'Contact — Flaky Reads',
  analytics: 'Visitor Analytics — Flaky Reads',
  privacy: 'Privacy & Analytics — Flaky Reads',
  terms: 'Terms of Service — Flaky Reads',
};

const VALID_PAGES = new Set<PageId>(Object.keys(PAGE_TITLES) as PageId[]);

const THEME_KEY = 'flaky_reads_theme';

function parseHashRoute(): PageId {
  if (typeof window === 'undefined') return 'home';
  const raw = window.location.hash.replace(/^#/, '').toLowerCase() as PageId;
  return VALID_PAGES.has(raw) ? raw : 'home';
}

export default function App() {
  const pageLoadedAtRef = useRef<number>(Date.now());
  const toastTimerRef = useRef<number | null>(null);

  const [currentPage, setCurrentPage] = useState<PageId>(() => parseHashRoute());

  const [isDark, setIsDark] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    try {
      const saved = window.localStorage.getItem(THEME_KEY);
      if (saved === 'dark') return true;
      if (saved === 'light') return false;
      return window.matchMedia('(prefers-color-scheme: dark)').matches;
    } catch {
      return false;
    }
  });

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [contactModalOpen, setContactModalOpen] = useState(false);
  const [selectedService, setSelectedService] = useState<string>('Beta Reading');
  const [selectedWordCount, setSelectedWordCount] = useState<string>('');
  const [consent, setConsent] = useState<ConsentStatus>(() => getConsentStatus());
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [ownerToken, setOwnerToken] = useState<string | null>(null);
  const [emailConfigured, setEmailConfigured] = useState<boolean | null>(null);
  const [reviews, setReviews] = useState<AuthorReview[]>(() => {
    if (typeof window === 'undefined') return DEFAULT_AUTHOR_REVIEWS;
    try {
      const cached = window.localStorage.getItem('flaky_reads_reviews_cache');
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return mergeReviewsWithDefaults(parsed as AuthorReview[]);
        }
      }
    } catch {
      // Ignore cache error
    }
    return DEFAULT_AUTHOR_REVIEWS;
  });

  // Refresh persisted author reviews during browser idle time so initial render is never blocked
  useEffect(() => {
    const runFetch = () => {
      fetch('/api/reviews')
        .then((res) => res.json())
        .then((data: { ok?: boolean; reviews?: AuthorReview[] }) => {
          if (data.ok && Array.isArray(data.reviews)) {
            const merged = mergeReviewsWithDefaults(data.reviews);
            setReviews(merged);
            try {
              window.localStorage.setItem('flaky_reads_reviews_cache', JSON.stringify(merged));
            } catch {
              // Ignore cache write error
            }
          }
        })
        .catch(() => {
          // Keep seeded & cached reviews if offline
        });
    };

    const w = window as unknown as {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    if (typeof w.requestIdleCallback === 'function') {
      const idleId = w.requestIdleCallback(runFetch, { timeout: 600 });
      return () => w.cancelIdleCallback?.(idleId);
    }
    const timer = window.setTimeout(runFetch, 150);
    return () => window.clearTimeout(timer);
  }, []);

  // Sync dark mode class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      window.localStorage.setItem(THEME_KEY, isDark ? 'dark' : 'light');
    } catch {
      // Ignore storage errors
    }
  }, [isDark]);

  // Check backend health only when viewing Privacy & Analytics status
  useEffect(() => {
    if (currentPage !== 'privacy' || emailConfigured !== null) return;
    fetch('/api/health')
      .then((res) => res.json())
      .then((data: { emailConfigured?: boolean }) => {
        setEmailConfigured(Boolean(data.emailConfigured));
      })
      .catch(() => {
        setEmailConfigured(null);
      });
  }, [currentPage, emailConfigured]);

  // Initialize analytics if consented + listen for hash changes across pages
  useEffect(() => {
    const initial = parseHashRoute();
    document.title = PAGE_TITLES[initial];

    const w = window as unknown as {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
    };
    const initAnalytics = () => {
      initializeAnalyticsIfConsented();
      trackPageView(initial, PAGE_TITLES[initial]);
    };
    if (typeof w.requestIdleCallback === 'function') {
      w.requestIdleCallback(initAnalytics, { timeout: 800 });
    } else {
      window.setTimeout(initAnalytics, 120);
    }

    function handleHashChange() {
      const next = parseHashRoute();
      setCurrentPage(next);
      document.title = PAGE_TITLES[next];
      trackPageView(next, PAGE_TITLES[next]);
      window.scrollTo({ top: 0, behavior: 'auto' });
    }

    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const showToast = useCallback((type: ToastMessage['type'], text: string) => {
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast({ id: Date.now(), type, text });
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 7000);
  }, []);

  const navigateToPage = useCallback((page: PageId) => {
    setMobileMenuOpen(false);
    const title = PAGE_TITLES[page];
    if (window.location.hash !== `#${page}`) {
      window.history.pushState(null, '', `#${page}`);
    }
    setCurrentPage(page);
    document.title = title;
    trackPageView(page, title);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const openContactWithService = useCallback(
    (serviceTitle?: string, sourceLabel = 'page', wordCountText?: string) => {
      if (serviceTitle) {
        setSelectedService(serviceTitle);
      }
      if (wordCountText !== undefined) {
        setSelectedWordCount(wordCountText);
      }
      setMobileMenuOpen(false);
      trackButtonClick('Request a Quote', sourceLabel);
      if (currentPage === 'contact') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      setContactModalOpen(true);
    },
    [currentPage]
  );

  const handleAcceptAnalytics = useCallback(() => {
    setConsentStatus('accepted');
    setConsent('accepted');
  }, []);

  const handleDeclineAnalytics = useCallback(() => {
    setConsentStatus('declined');
    setConsent('declined');
  }, []);

  const handleReviewAdded = useCallback((newReview: AuthorReview) => {
    setReviews((prev) => {
      const updated = [newReview, ...prev];
      try {
        window.localStorage.setItem('flaky_reads_reviews_cache', JSON.stringify(updated));
      } catch {
        // Ignore storage errors
      }
      return updated;
    });
  }, []);

  const gaConfigured = isAnalyticsConfigured();
  const measurementId = getMeasurementId();
  const trackingActive = isTrackingActive();

  return (
    <div className="min-h-screen flex flex-col bg-white text-slate-900 dark:bg-[#060e1d] dark:text-slate-100 transition-colors duration-200 overflow-x-hidden">
      {/* Toast Notifications */}
      {toast && (
        <Suspense fallback={null}>
          <ToastBanner toast={toast} onDismiss={() => setToast(null)} />
        </Suspense>
      )}

      {/* Header — Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 border-b border-slate-200/90 dark:border-slate-800/90 bg-white/[0.98] dark:bg-[#060e1d]/[0.98]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single text wordmark */}
          <a
            href="#home"
            onClick={(e) => {
              e.preventDefault();
              navigateToPage('home');
            }}
            className="font-display text-xl sm:text-2xl font-bold tracking-tight text-[#091428] dark:text-white whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C8A24A]"
          >
            {SITE_CONFIG.brandName}
          </a>

          {/* Zone 2: Concise single-line navigation links */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600 dark:text-slate-300"
          >
            {SITE_CONFIG.navLinks.map((link) => {
              const isActive = currentPage === link.id;
              return (
                <a
                  key={link.id}
                  href={link.href}
                  aria-current={isActive ? 'page' : undefined}
                  onClick={(e) => {
                    e.preventDefault();
                    navigateToPage(link.id as PageId);
                  }}
                  className={`transition-colors whitespace-nowrap shrink-0 py-1 border-b-2 ${
                    isActive
                      ? 'text-[#1D4ED8] dark:text-[#D9B864] border-[#C8A24A] font-semibold'
                      : 'border-transparent hover:text-[#1D4ED8] dark:hover:text-[#D9B864] hover:border-[#C8A24A]/60'
                  }`}
                >
                  {link.label}
                </a>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary CTA + mobile drawer button */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => openContactWithService(undefined, 'header')}
              className="hidden sm:inline-flex items-center justify-center px-4 py-2 rounded-lg text-xs font-semibold tracking-wide bg-[#091428] text-white hover:bg-[#162b56] dark:bg-[#C8A24A] dark:text-[#091428] dark:hover:bg-[#d9b864] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C8A24A]"
            >
              Request a Quote
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-expanded={mobileMenuOpen}
              aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
              className="md:hidden p-2 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              {mobileMenuOpen ? (
                <X className="w-5 h-5" aria-hidden="true" />
              ) : (
                <Menu className="w-5 h-5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile Menu Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-[#091428] px-4 py-4 space-y-3">
            <nav aria-label="Mobile navigation" className="flex flex-col space-y-1">
              <a
                href="#home"
                aria-current={currentPage === 'home' ? 'page' : undefined}
                onClick={(e) => {
                  e.preventDefault();
                  navigateToPage('home');
                }}
                className={`px-3 py-2.5 rounded-lg text-sm font-medium ${
                  currentPage === 'home'
                    ? 'bg-slate-100 dark:bg-[#0F1E3D] text-[#1D4ED8] dark:text-[#D9B864]'
                    : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#0F1E3D]'
                }`}
              >
                Home
              </a>
              {SITE_CONFIG.navLinks.map((link) => {
                const isActive = currentPage === link.id;
                return (
                  <a
                    key={link.id}
                    href={link.href}
                    aria-current={isActive ? 'page' : undefined}
                    onClick={(e) => {
                      e.preventDefault();
                      navigateToPage(link.id as PageId);
                    }}
                    className={`px-3 py-2.5 rounded-lg text-sm font-medium ${
                      isActive
                        ? 'bg-slate-100 dark:bg-[#0F1E3D] text-[#1D4ED8] dark:text-[#D9B864]'
                        : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#0F1E3D]'
                    }`}
                  >
                    {link.label}
                  </a>
                );
              })}
            </nav>

            <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
              <ThemeToggle3D
                isDark={isDark}
                onToggle={() => setIsDark((prev) => !prev)}
                locationLabel="mobile_menu"
                labelMode="full"
              />

              <button
                type="button"
                onClick={() => openContactWithService(undefined, 'mobile_menu')}
                className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#1D4ED8] text-white dark:bg-[#C8A24A] dark:text-[#091428]"
              >
                Request a Quote
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Page-by-Page Main Viewport */}
      <main className="flex-1">
        {/* HOME PAGE */}
        {currentPage === 'home' && (
          <div key="page-home" className="animate-fade-slide-up">
            <section className="relative bg-gradient-to-b from-slate-50 via-white to-white dark:from-[#091428] dark:via-[#091428] dark:to-[#060e1d] border-b border-slate-200/80 dark:border-slate-800/80">
              <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 sm:py-16 lg:py-20">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
                  <div className="lg:col-span-6 flex flex-col justify-between space-y-8">
                    <div className="space-y-5">
                      <p className="text-xs font-semibold tracking-widest uppercase text-[#1D4ED8] dark:text-[#D9B864]">
                        Author Services · Beta Reading · Editing · Ghostwriting
                      </p>

                      <h1 className="text-[clamp(2.25rem,4vw,3.5rem)] leading-[1.12] font-semibold tracking-tight text-[#091428] dark:text-white [text-wrap:balance]">
                        Thoughtful editorial craft for stories ready to shine.
                      </h1>

                      <p className="text-base sm:text-lg leading-relaxed text-slate-600 dark:text-slate-300 max-w-xl">
                        Every story deserves a chance to shine. Flaky Reads pairs candid reader
                        perspective with disciplined line-by-line craft so your manuscript reaches
                        readers at its strongest.
                      </p>

                      <div className="pt-2 flex flex-wrap items-center gap-4">
                        <button
                          type="button"
                          onClick={() => openContactWithService(undefined, 'hero_primary')}
                          className="btn-3d group inline-flex items-center gap-2 px-6 py-3.5 rounded-lg text-sm font-semibold bg-[#1D4ED8] hover:bg-[#1e40af] text-white dark:bg-[#C8A24A] dark:text-[#091428] dark:hover:bg-[#d9b864] shadow-sm transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C8A24A]"
                        >
                          Request a Quote
                          <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            trackButtonClick('Explore Our Services', 'hero_secondary');
                            const el = document.getElementById('home-services');
                            if (el) {
                              el.scrollIntoView({ behavior: 'smooth' });
                            } else {
                              navigateToPage('services');
                            }
                          }}
                          className="btn-3d inline-flex items-center gap-2 px-5 py-3.5 rounded-lg text-sm font-semibold border border-slate-300 dark:border-slate-700 text-[#091428] dark:text-white hover:border-[#C8A24A] dark:hover:border-[#C8A24A] transition-colors whitespace-nowrap shrink-0"
                        >
                          Explore Our Services
                        </button>
                      </div>
                    </div>

                    <div className="pt-6 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
                      <div className="flex flex-wrap items-center gap-3">
                        <a
                          href={`mailto:${SITE_CONFIG.email}`}
                          className="inline-flex items-center gap-1.5 font-medium text-slate-700 dark:text-slate-200 hover:text-[#1D4ED8] dark:hover:text-[#D9B864]"
                        >
                          <Mail className="w-3.5 h-3.5" aria-hidden="true" />
                          {SITE_CONFIG.email}
                        </a>
                        <span aria-hidden="true">·</span>
                        <span>Confidential manuscript review</span>
                      </div>

                      <ThemeToggle3D
                        isDark={isDark}
                        onToggle={() => setIsDark((prev) => !prev)}
                        locationLabel="hero_bar"
                        labelMode="short"
                      />
                    </div>
                  </div>

                  <div className="lg:col-span-6">
                    <div className="media-3d relative h-full min-h-[280px] sm:min-h-[360px] rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-[#091428] shadow-md">
                      <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center text-white/80 bg-gradient-to-br from-[#091428] via-[#0F1E3D] to-[#162b56]">
                        <Feather className="w-8 h-8 text-[#D9B864] mb-2" aria-hidden="true" />
                        <span className="font-display text-lg">Flaky Reads Studio</span>
                      </div>
                      <img
                        src={SITE_CONFIG.images.heroDesk}
                        alt="Printed book manuscript pages, brass fountain pen, and navy notebook on an editorial desk"
                        width={1100}
                        height={733}
                        referrerPolicy="no-referrer"
                        loading="eager"
                        decoding="sync"
                        fetchPriority="high"
                        className="relative z-10 w-full h-full object-cover"
                      />
                      <div className="absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-[#060e1d]/90 via-[#060e1d]/40 to-transparent p-5">
                        <p className="text-xs font-medium text-[#EBD599]">
                          Focused Beta Reading &amp; Developmental Care
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* About Us Section on First Page */}
            <AboutSection
              onExploreServices={() => {
                const el = document.getElementById('home-services');
                if (el) {
                  el.scrollIntoView({ behavior: 'smooth' });
                } else {
                  navigateToPage('services');
                }
              }}
              onContactMe={() => navigateToPage('contact')}
            />

            {/* Editorial Services Section on First Page */}
            <ServicesSection
              onRequestQuote={(service, source) => openContactWithService(service, source)}
            />

            {/* Front Page Author Testimonials, 5-Star Reviews & Add Review Form */}
            <TestimonialsSection
              reviews={reviews}
              onReviewAdded={handleReviewAdded}
              onRequestServiceQuote={(service, source) => openContactWithService(service, source)}
              onExploreService={() => {
                const el = document.getElementById('home-services');
                if (el) {
                  el.scrollIntoView({ behavior: 'smooth' });
                } else {
                  navigateToPage('services');
                }
              }}
              onNotify={showToast}
              compact
            />

            {/* First-Page Manuscript Estimator, Process, Past Projects, Genres & Direct Connect */}
            <HomeShowcaseExtras
              onRequestEstimatorQuote={(service, words) =>
                openContactWithService(service, 'home_estimator', words)
              }
              onNavigateProcess={() => navigateToPage('process')}
              onNavigatePortfolio={() => navigateToPage('portfolio')}
              onNavigateContact={() => navigateToPage('contact')}
            />
          </div>
        )}

        {/* ABOUT PAGE */}
        {currentPage === 'about' && (
          <div key="page-about" className="animate-fade-slide-up">
            <AboutSection
              asPage
              onExploreServices={() => navigateToPage('services')}
              onContactMe={() => navigateToPage('contact')}
            />
          </div>
        )}

        {/* SERVICES PAGE */}
        {currentPage === 'services' && (
          <div key="page-services" className="animate-fade-slide-up">
            <ServicesSection
              asPage
              onRequestQuote={(service, source) => openContactWithService(service, source)}
            />
          </div>
        )}

        {/* PROCESS PAGE */}
        {currentPage === 'process' && (
          <section key="page-process" className="py-12 sm:py-16 bg-white dark:bg-[#060e1d] animate-fade-slide-up">
            <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-12">
              <div className="max-w-2xl space-y-3">
                <p className="text-xs font-semibold tracking-widest uppercase text-[#1D4ED8] dark:text-[#D9B864]">
                  How It Works
                </p>
                <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight text-[#091428] dark:text-white [text-wrap:balance]">
                  A calm, transparent collaboration from first inquiry to final notes.
                </h1>
                <p className="text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                  Every manuscript moves through four clear stages so you always know what comes
                  next and when to expect your feedback.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {SITE_CONFIG.processSteps.map((step, idx) => (
                  <Reveal key={step.number} delayMs={(idx % 4) * 75} className="h-full">
                    <div className="card-3d h-full rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#091428] p-6">
                      <p className="font-display text-2xl font-semibold text-[#1D4ED8] dark:text-[#D9B864] tabular-nums">
                        {step.number}.
                      </p>
                      <h2 className="mt-3 text-lg font-semibold text-[#091428] dark:text-white">
                        {step.title}
                      </h2>
                      <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                        {step.description}
                      </p>
                    </div>
                  </Reveal>
                ))}
              </div>

              <Reveal>
                <div className="card-3d rounded-2xl border border-[#C8A24A]/40 bg-[#091428] text-white p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6">
                  <div className="space-y-1.5">
                    <h2 className="text-xl sm:text-2xl font-semibold">Ready to begin step one?</h2>
                    <p className="text-sm text-slate-300">
                      Share your genre, word count, and timeline to receive a personalized quote.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => openContactWithService(undefined, 'process_page')}
                    className="btn-3d group inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg text-sm font-semibold bg-[#C8A24A] text-[#091428] hover:bg-[#d9b864] transition-colors whitespace-nowrap shrink-0"
                  >
                    Request a Quote
                    <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
                  </button>
                </div>
              </Reveal>
            </div>
          </section>
        )}

        {/* GENRES / PORTFOLIO PAGE */}
        {currentPage === 'portfolio' && (
          <section
            key="page-portfolio"
            className="py-12 sm:py-16 bg-slate-50 dark:bg-[#091428] animate-fade-slide-up"
          >
            <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-12">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
                <div className="lg:col-span-7 flex flex-col justify-center">
                  <p className="text-xs font-semibold tracking-widest uppercase text-[#1D4ED8] dark:text-[#D9B864]">
                    Genres &amp; Story Focus
                  </p>
                  <h1 className="mt-2 text-3xl sm:text-4xl font-semibold tracking-tight text-[#091428] dark:text-white [text-wrap:balance]">
                    Editorial attention shaped around genre expectations.
                  </h1>
                  <p className="mt-3 text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                    Every genre makes a different promise to its readers. Reviews calibrate pacing,
                    tropes, structure, and prose tone against what delights audiences in your shelf
                    category.
                  </p>

                  <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {SITE_CONFIG.genres.map((genre, idx) => (
                      <Reveal key={genre.name} delayMs={(idx % 2) * 75} className="h-full">
                        <div className="card-3d h-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1E3D] p-4">
                          <h2 className="text-sm font-semibold text-[#091428] dark:text-white">
                            {genre.name}
                          </h2>
                          <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                            {genre.focus}
                          </p>
                        </div>
                      </Reveal>
                    ))}
                  </div>
                </div>

                <Reveal delayMs={100} className="lg:col-span-5">
                  <div className="media-3d relative h-full min-h-[280px] rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-[#091428]">
                    <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center text-white/80">
                      <BookOpen className="w-8 h-8 text-[#D9B864] mb-2" aria-hidden="true" />
                      <span className="font-display text-base">Curated Literary Genres</span>
                    </div>
                    <img
                      src={SITE_CONFIG.images.libraryShelf}
                      alt="Deep navy built-in bookshelves lit with warm champagne gold lighting"
                      width={1200}
                      height={800}
                      referrerPolicy="no-referrer"
                      loading="lazy"
                      decoding="async"
                      className="relative z-10 w-full h-full object-cover"
                    />
                  </div>
                </Reveal>
              </div>

              <PastProjectsSection
                onRequestSimilarProject={(service, words) =>
                  openContactWithService(service, 'portfolio_past_projects', words)
                }
              />

              <Reveal>
                <div className="card-3d rounded-2xl border border-[#C8A24A]/40 bg-[#091428] text-white p-6 sm:p-10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6">
                  <div className="space-y-2 max-w-2xl">
                    <p className="text-xs font-semibold tracking-widest uppercase text-[#D9B864]">
                      Author Standards
                    </p>
                    <h2 className="text-2xl font-semibold">
                      Looking for reader standards and sample critique options?
                    </h2>
                    <p className="text-sm text-slate-300">
                      Read our transparent editorial standards or reach out to discuss your manuscript.
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-3 shrink-0">
                    <button
                      type="button"
                      onClick={() => navigateToPage('testimonials')}
                      className="btn-3d px-5 py-3 rounded-lg text-sm font-semibold border border-[#C8A24A]/60 text-white hover:bg-[#0F1E3D] transition-colors whitespace-nowrap"
                    >
                      Author Standards
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        trackButtonClick('Contact Me', 'genres_page');
                        navigateToPage('contact');
                      }}
                      className="btn-3d px-5 py-3 rounded-lg text-sm font-semibold bg-[#C8A24A] text-[#091428] hover:bg-[#d9b864] transition-colors whitespace-nowrap"
                    >
                      Contact Me
                    </button>
                  </div>
                </div>
              </Reveal>
            </div>
          </section>
        )}

        {/* TESTIMONIALS / AUTHOR REVIEWS PAGE */}
        {currentPage === 'testimonials' && (
          <div key="page-testimonials" className="animate-fade-slide-up">
            <TestimonialsSection
              reviews={reviews}
              onReviewAdded={handleReviewAdded}
              onRequestServiceQuote={(service, source) => openContactWithService(service, source)}
              onExploreService={() => navigateToPage('services')}
              onNotify={showToast}
            />
          </div>
        )}

        {/* CONTACT PAGE */}
        {currentPage === 'contact' && (
          <section key="page-contact" className="py-12 sm:py-16 bg-white dark:bg-[#060e1d] animate-fade-slide-up">
            <div className="max-w-6xl mx-auto px-4 sm:px-6">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
                <Reveal className="lg:col-span-5 space-y-6">
                  <div className="space-y-3">
                    <p className="text-xs font-semibold tracking-widest uppercase text-[#1D4ED8] dark:text-[#D9B864]">
                      Start a Conversation
                    </p>
                    <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight text-[#091428] dark:text-white [text-wrap:balance]">
                      Tell me about your book.
                    </h1>
                    <p className="text-base leading-relaxed text-slate-600 dark:text-slate-300">
                      Share your working title, approximate word count, and what kind of support you
                      are looking for. Every message goes directly to{' '}
                      <span className="font-medium text-[#091428] dark:text-white">
                        {SITE_CONFIG.email}
                      </span>
                      .
                    </p>
                  </div>

                  <div className="card-3d rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#091428] p-5 space-y-4 text-sm">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Direct Email
                      </p>
                      <div className="mt-1.5 flex flex-wrap items-center gap-3">
                        <a
                          href={`mailto:${SITE_CONFIG.email}`}
                          className="inline-flex items-center gap-2 font-semibold text-[#1D4ED8] dark:text-[#D9B864] hover:underline"
                        >
                          <Mail className="w-4 h-4" aria-hidden="true" />
                          {SITE_CONFIG.email}
                        </a>
                        <a
                          href={`https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(SITE_CONFIG.email)}&su=${encodeURIComponent('[Flaky Reads] Editorial Inquiry')}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => trackButtonClick('Open in Gmail', 'contact_page')}
                          className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-[#1D4ED8] dark:hover:text-[#D9B864] underline"
                        >
                          <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                          Open in Gmail
                        </a>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-slate-200 dark:border-slate-800">
                      <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Social
                      </p>
                      <div className="mt-1.5 flex flex-wrap items-center gap-4">
                        {SITE_CONFIG.social.tiktokUrl ? (
                          <a
                            href={SITE_CONFIG.social.tiktokUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={() => trackButtonClick('TikTok', 'contact_page')}
                            className="inline-block font-medium text-[#091428] dark:text-white hover:text-[#1D4ED8] dark:hover:text-[#D9B864] underline"
                          >
                            TikTok (@flaky.reader)
                          </a>
                        ) : (
                          <span className="font-medium text-slate-700 dark:text-slate-300">
                            TikTok
                          </span>
                        )}
                        {SITE_CONFIG.social.instagramUrl && (
                          <a
                            href={SITE_CONFIG.social.instagramUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={() => trackButtonClick('Instagram', 'contact_page')}
                            className="inline-block font-medium text-[#091428] dark:text-white hover:text-[#1D4ED8] dark:hover:text-[#D9B864] underline"
                          >
                            Instagram (@flakyreads)
                          </a>
                        )}
                      </div>
                    </div>

                    <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-1 text-xs text-slate-600 dark:text-slate-400">
                      <p className="font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        What Happens Next
                      </p>
                      <p>
                        Personal review · Custom quote for your word count · Strict confidentiality
                      </p>
                    </div>
                  </div>
                </Reveal>

                <Reveal
                  delayMs={100}
                  className="lg:col-span-7"
                >
                  <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0F1E3D] p-6 sm:p-8 shadow-sm">
                    <Suspense
                      fallback={
                        <p className="text-sm text-slate-500 dark:text-slate-400">
                          Loading contact form…
                        </p>
                      }
                    >
                      <ContactForm
                        initialService={selectedService}
                        initialWordCount={selectedWordCount}
                        pageLoadedAt={pageLoadedAtRef.current}
                        onNotify={showToast}
                      />
                    </Suspense>
                  </div>
                </Reveal>
              </div>
            </div>
          </section>
        )}

        {/* VISITOR ANALYTICS DASHBOARD PAGE */}
        {currentPage === 'analytics' && (
          <div key="page-analytics" className="animate-fade-slide-up">
            <Suspense
              fallback={
                <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16 text-sm text-slate-500 dark:text-slate-400">
                  Loading visitor analytics…
                </div>
              }
            >
              <AnalyticsDashboard
                ownerToken={ownerToken}
                onOwnerTokenChange={setOwnerToken}
                onBackHome={() => navigateToPage('home')}
                onOpenPrivacy={() => navigateToPage('privacy')}
              />
            </Suspense>
          </div>
        )}

        {/* PRIVACY & ANALYTICS PAGE */}
        {currentPage === 'privacy' && (
          <section key="page-privacy" className="py-12 sm:py-16 bg-white dark:bg-[#060e1d] animate-fade-slide-up">
            <div className="max-w-3xl mx-auto px-4 sm:px-6 space-y-6">
              <button
                type="button"
                onClick={() => navigateToPage('home')}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1D4ED8] dark:text-[#D9B864] hover:underline"
              >
                <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                Back to Home
              </button>

              <div className="flex items-center gap-3">
                <Shield className="w-6 h-6 text-[#1D4ED8] dark:text-[#D9B864]" aria-hidden="true" />
                <h1 className="text-3xl font-semibold text-[#091428] dark:text-white">
                  Privacy &amp; Analytics Preferences
                </h1>
              </div>

              <div className="space-y-5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                <div>
                  <h2 className="text-base font-semibold text-[#091428] dark:text-white mb-1.5">
                    Manuscript Confidentiality &amp; Contact Inquiries
                  </h2>
                  <p>
                    All manuscript details, book titles, word counts, and messages submitted through
                    the Flaky Reads contact form are sent directly to{' '}
                    <a href={`mailto:${SITE_CONFIG.email}`} className="underline">
                      {SITE_CONFIG.email}
                    </a>{' '}
                    solely to review your editorial inquiry and respond to you. Your work is never
                    shared with third parties.
                  </p>
                </div>

                <div>
                  <h2 className="text-base font-semibold text-[#091428] dark:text-white mb-1.5">
                    Cookieless Visitor Analytics &amp; Opt-Out
                  </h2>
                  <p>
                    Flaky Reads records privacy-friendly first-party visit metrics (total visits,
                    anonymous daily unique visitors, pages visited, referral sources such as Google,
                    TikTok, Instagram, or direct links, CTA button clicks, and contact submissions)
                    without setting tracking cookies or storing raw IP addresses. Optional Google
                    Analytics 4 scripts only load when configured and accepted.
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#091428] p-5 space-y-3">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Live Configuration Status
                  </p>
                  <ul className="space-y-1.5 text-xs">
                    <li>
                      <span className="font-semibold text-slate-800 dark:text-slate-200">
                        Built-in Visitor Tracker:
                      </span>{' '}
                      {consent === 'declined'
                        ? 'Opted out for this browser'
                        : 'Active (cookieless first-party server tracking)'}
                    </li>
                    <li>
                      <span className="font-semibold text-slate-800 dark:text-slate-200">
                        Google Analytics 4:
                      </span>{' '}
                      {gaConfigured
                        ? `Configured (${measurementId})`
                        : 'Optional — set VITE_GA_MEASUREMENT_ID if you also want GA4'}
                    </li>
                    <li>
                      <span className="font-semibold text-slate-800 dark:text-slate-200">
                        Your Preference Choice:
                      </span>{' '}
                      {consent === 'accepted'
                        ? 'Accepted'
                        : consent === 'declined'
                          ? 'Declined (opted out)'
                          : 'Default cookieless tracking active'}
                    </li>
                    <li>
                      <span className="font-semibold text-slate-800 dark:text-slate-200">
                        Active Tracking State:
                      </span>{' '}
                      {trackingActive ? 'Active for this session' : 'Paused (opted out)'}
                    </li>
                    <li>
                      <span className="font-semibold text-slate-800 dark:text-slate-200">
                        Contact Email Delivery:
                      </span>{' '}
                      {emailConfigured === null
                        ? 'Checking server status…'
                        : emailConfigured
                          ? 'Direct server mail active'
                          : 'Automatic browser relay & Gmail compose active'}
                    </li>
                  </ul>

                  <div className="pt-2 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={handleAcceptAnalytics}
                      className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#1D4ED8] text-white hover:bg-[#1e40af] transition-colors"
                    >
                      Accept Analytics
                    </button>
                    <button
                      type="button"
                      onClick={handleDeclineAnalytics}
                      className="px-4 py-2 rounded-lg text-xs font-medium border border-slate-300 dark:border-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                    >
                      Decline Analytics
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* TERMS PAGE */}
        {currentPage === 'terms' && (
          <section key="page-terms" className="py-12 sm:py-16 bg-white dark:bg-[#060e1d] animate-fade-slide-up">
            <div className="max-w-3xl mx-auto px-4 sm:px-6 space-y-6">
              <button
                type="button"
                onClick={() => navigateToPage('home')}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1D4ED8] dark:text-[#D9B864] hover:underline"
              >
                <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                Back to Home
              </button>

              <div className="flex items-center gap-3">
                <BarChart3 className="w-6 h-6 text-[#1D4ED8] dark:text-[#D9B864]" aria-hidden="true" />
                <h1 className="text-3xl font-semibold text-[#091428] dark:text-white">
                  Terms of Service
                </h1>
              </div>

              <div className="space-y-5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                <div>
                  <h2 className="text-base font-semibold text-[#091428] dark:text-white mb-1.5">
                    Editorial Services &amp; Quotes
                  </h2>
                  <p>
                    All editorial scopes, turnaround schedules, and quotes are agreed individually
                    in writing prior to manuscript delivery or project start. Submitting an inquiry
                    does not create a binding contract until both author and Flaky Reads confirm
                    terms.
                  </p>
                </div>
                <div>
                  <h2 className="text-base font-semibold text-[#091428] dark:text-white mb-1.5">
                    Author Rights &amp; Ownership
                  </h2>
                  <p>
                    Authors retain 100% copyright and creative ownership of all manuscripts,
                    outlines, and written material shared for beta reading, editing, critique, or
                    ghostwriting.
                  </p>
                </div>
                <div>
                  <h2 className="text-base font-semibold text-[#091428] dark:text-white mb-1.5">
                    Direct Correspondence
                  </h2>
                  <p>
                    Questions regarding editorial terms may be sent anytime to{' '}
                    <a href={`mailto:${SITE_CONFIG.email}`} className="underline">
                      {SITE_CONFIG.email}
                    </a>
                    .
                  </p>
                </div>
              </div>
            </div>
          </section>
        )}
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-slate-200 dark:border-slate-800 bg-[#091428] text-slate-300 cv-auto">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6 pb-8 border-b border-slate-800">
            <div>
              <p className="font-display text-2xl font-bold text-white">{SITE_CONFIG.brandName}</p>
              <p className="mt-1 text-xs text-slate-400">{SITE_CONFIG.tagline}</p>
            </div>

            <nav aria-label="Footer navigation" className="flex flex-wrap items-center gap-6 text-xs">
              <a
                href="#home"
                onClick={(e) => {
                  e.preventDefault();
                  navigateToPage('home');
                }}
                className="hover:text-[#D9B864] transition-colors"
              >
                Home
              </a>
              {SITE_CONFIG.navLinks.map((link) => (
                <a
                  key={link.id}
                  href={link.href}
                  onClick={(e) => {
                    e.preventDefault();
                    navigateToPage(link.id as PageId);
                  }}
                  className="hover:text-[#D9B864] transition-colors"
                >
                  {link.label}
                </a>
              ))}
              <a
                href="#testimonials"
                onClick={(e) => {
                  e.preventDefault();
                  navigateToPage('testimonials');
                }}
                className="hover:text-[#D9B864] transition-colors"
              >
                Reviews
              </a>
              {SITE_CONFIG.social.tiktokUrl ? (
                <a
                  href={SITE_CONFIG.social.tiktokUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => trackButtonClick('TikTok', 'footer')}
                  className="hover:text-[#D9B864] transition-colors"
                >
                  TikTok
                </a>
              ) : (
                <span className="text-slate-400">TikTok</span>
              )}
              {SITE_CONFIG.social.instagramUrl && (
                <a
                  href={SITE_CONFIG.social.instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => trackButtonClick('Instagram', 'footer')}
                  className="hover:text-[#D9B864] transition-colors"
                >
                  Instagram
                </a>
              )}
            </nav>
          </div>

          <div className="pt-6 pb-10 sm:pb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 text-xs text-slate-400">
            <div className="flex flex-wrap items-center gap-3">
              <span>© {new Date().getFullYear()} {SITE_CONFIG.brandName}</span>
              <span aria-hidden="true">·</span>
              <a
                href={`mailto:${SITE_CONFIG.email}`}
                className="hover:text-[#D9B864] transition-colors"
              >
                {SITE_CONFIG.email}
              </a>
            </div>

            <div className="flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => navigateToPage('analytics')}
                className="inline-flex items-center gap-1.5 hover:text-[#D9B864] transition-colors"
              >
                <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                Owner Portal
              </button>
              <button
                type="button"
                onClick={() => navigateToPage('privacy')}
                className="inline-flex items-center gap-1.5 hover:text-[#D9B864] transition-colors"
              >
                <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                Privacy &amp; Analytics
              </button>
              <button
                type="button"
                onClick={() => navigateToPage('terms')}
                className="hover:text-[#D9B864] transition-colors"
              >
                Terms
              </button>
              <ThemeToggle3D
                isDark={isDark}
                onToggle={() => setIsDark((prev) => !prev)}
                locationLabel="footer"
                labelMode="short"
              />
            </div>
          </div>
        </div>
      </footer>

      {/* Floating "Let's Talk About Your Book" Contact Trigger (hidden on #contact, #analytics, modal open, or while cookie banner is shown) */}
      {!contactModalOpen && currentPage !== 'contact' && currentPage !== 'analytics' && consent !== null && (
        <button
          type="button"
          onClick={() => {
            trackButtonClick("Let's Talk About Your Book", 'floating_button');
            setContactModalOpen(true);
          }}
          className="btn-3d fixed bottom-4 right-4 z-40 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold bg-[#091428] text-white border border-[#C8A24A] shadow-lg hover:bg-[#162b56] dark:bg-[#C8A24A] dark:text-[#091428] dark:hover:bg-[#d9b864] whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C8A24A]"
        >
          <MessageSquare className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Let&apos;s Talk About Your Book</span>
        </button>
      )}

      {/* Contact Form Pop-up Modal */}
      {contactModalOpen && (
        <Suspense fallback={null}>
          <ContactModal
            isOpen={contactModalOpen}
            initialService={selectedService}
            initialWordCount={selectedWordCount}
            pageLoadedAt={pageLoadedAtRef.current}
            onClose={() => setContactModalOpen(false)}
            onNotify={showToast}
          />
        </Suspense>
      )}

      {/* Cookie Consent Banner */}
      {consent === null && (
        <Suspense fallback={null}>
          <CookieConsentBanner
            consent={consent}
            onAccept={handleAcceptAnalytics}
            onDecline={handleDeclineAnalytics}
            onOpenPrivacy={() => navigateToPage('privacy')}
          />
        </Suspense>
      )}
    </div>
  );
}
