export type ConsentStatus = 'accepted' | 'declined' | null;

const CONSENT_STORAGE_KEY = 'flaky_reads_cookie_consent';
const SESSION_ID_KEY = 'flaky_reads_session_id';
const SESSION_VISIT_KEY = 'flaky_reads_visit_recorded';
const ENTRY_SOURCE_KEY = 'flaky_reads_entry_source';

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
    [key: `ga-disable-${string}`]: boolean | undefined;
  }
}

let gaScriptLoaded = false;
let lastTrackedPageKey = '';
let lastTrackedAt = 0;

export function getMeasurementId(): string {
  return (import.meta.env.VITE_GA_MEASUREMENT_ID ?? '').trim();
}

export function isAnalyticsConfigured(): boolean {
  return getMeasurementId().length > 0;
}

export function getConsentStatus(): ConsentStatus {
  if (typeof window === 'undefined') return null;
  try {
    const val = window.localStorage.getItem(CONSENT_STORAGE_KEY);
    if (val === 'accepted' || val === 'declined') return val;
    return null;
  } catch {
    return null;
  }
}

/**
 * First-party cookieless visitor tracking is active unless a visitor opts out ("declined").
 * Google Analytics 4 cookies remain strictly opt-in ("accepted" + VITE_GA_MEASUREMENT_ID).
 */
export function isFirstPartyTrackingActive(): boolean {
  if (typeof window === 'undefined') return false;
  if (getConsentStatus() === 'declined') return false;
  return true;
}

export function isTrackingActive(): boolean {
  return isFirstPartyTrackingActive();
}

export function isGaTrackingActive(): boolean {
  return isAnalyticsConfigured() && getConsentStatus() === 'accepted';
}

function getOrCreateSessionId(): string {
  if (typeof window === 'undefined') return 'ssr';
  try {
    const existing = window.sessionStorage.getItem(SESSION_ID_KEY);
    if (existing) return existing;
    const created = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
    window.sessionStorage.setItem(SESSION_ID_KEY, created);
    return created;
  } catch {
    return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
  }
}

function mapSourceName(rawSource: string): string {
  const s = rawSource.trim().toLowerCase();
  if (!s || s === 'direct' || s === '(direct)') return 'Direct';
  if (s.includes('google')) return 'Google';
  if (s.includes('tiktok')) return 'TikTok';
  if (s.includes('instagram')) return 'Instagram';
  if (s.includes('facebook') || s === 'fb' || s.includes('fb.com')) return 'Facebook';
  if (s.includes('twitter') || s === 't.co' || s === 'x.com' || s === 'x') return 'X / Twitter';
  if (s.includes('bing')) return 'Bing';
  if (s.includes('youtube') || s.includes('youtu.be')) return 'YouTube';
  return rawSource.trim().slice(0, 48);
}

export function detectTrafficSource(): string {
  if (typeof window === 'undefined') return 'Direct';
  try {
    const params = new URLSearchParams(window.location.search);
    const utmSource = params.get('utm_source') || params.get('ref') || params.get('source');
    if (utmSource && utmSource.trim()) {
      const mapped = mapSourceName(utmSource);
      window.sessionStorage.setItem(ENTRY_SOURCE_KEY, mapped);
      return mapped;
    }

    const ref = document.referrer;
    if (ref) {
      const refHost = new URL(ref).hostname.toLowerCase();
      const ownHost = window.location.hostname.toLowerCase();
      if (refHost && refHost !== ownHost) {
        const mapped = mapSourceName(refHost);
        window.sessionStorage.setItem(ENTRY_SOURCE_KEY, mapped);
        return mapped;
      }
    }

    const stored = window.sessionStorage.getItem(ENTRY_SOURCE_KEY);
    if (stored) return stored;

    window.sessionStorage.setItem(ENTRY_SOURCE_KEY, 'Direct');
    return 'Direct';
  } catch {
    return 'Direct';
  }
}

function sendFirstPartyEvent(payload: Record<string, unknown>): void {
  if (!isFirstPartyTrackingActive()) return;
  try {
    const body = JSON.stringify({
      ...payload,
      sessionId: getOrCreateSessionId(),
      source: detectTrafficSource(),
    });
    if (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
      const blob = new Blob([body], { type: 'application/json' });
      const sent = navigator.sendBeacon('/api/track', blob);
      if (sent) return;
    }
    void fetch('/api/track', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body,
      keepalive: true,
    }).catch(() => {
      // Never disrupt user interaction if tracking request fails
    });
  } catch {
    // Ignore tracking error
  }
}

export function initializeAnalyticsIfConsented(): void {
  if (typeof window === 'undefined') return;
  const measurementId = getMeasurementId();
  if (!measurementId) return;

  const consent = getConsentStatus();
  if (consent !== 'accepted') {
    window[`ga-disable-${measurementId}`] = true;
    return;
  }

  window[`ga-disable-${measurementId}`] = false;

  if (!window.dataLayer) {
    window.dataLayer = [];
  }
  if (!window.gtag) {
    window.gtag = function gtag(...args: unknown[]) {
      window.dataLayer?.push(args);
    };
  }

  if (!gaScriptLoaded) {
    gaScriptLoaded = true;
    const script = document.createElement('script');
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(measurementId)}`;
    document.head.appendChild(script);

    window.gtag('js', new Date());
    window.gtag('config', measurementId, {
      send_page_view: false,
      anonymize_ip: true,
    });
  }
}

export function setConsentStatus(status: Exclude<ConsentStatus, null>): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(CONSENT_STORAGE_KEY, status);
  } catch {
    // Ignore storage unavailability
  }

  const measurementId = getMeasurementId();
  if (status === 'accepted') {
    initializeAnalyticsIfConsented();
    if (measurementId && window.gtag) {
      const currentHash = window.location.hash.replace(/^#/, '') || 'home';
      if (currentHash !== 'analytics') {
        window.gtag('event', 'page_view', {
          page_title: document.title,
          page_path: `/#${currentHash}`,
          page_location: window.location.href,
          traffic_source: detectTrafficSource(),
          referrer: document.referrer || '(direct)',
        });
      }
    }
  } else if (measurementId) {
    window[`ga-disable-${measurementId}`] = true;
  }
}

export function trackPageView(pageId: string, pageTitle?: string): void {
  const normalized = (pageId.replace(/^#/, '') || 'home').toLowerCase();
  // Do not count owner visits to the internal analytics dashboard as public visitor traffic
  if (normalized === 'analytics') return;

  const now = Date.now();
  if (lastTrackedPageKey === normalized && now - lastTrackedAt < 1500) {
    return;
  }
  lastTrackedPageKey = normalized;
  lastTrackedAt = now;

  let isNewVisit = false;
  try {
    if (!window.sessionStorage.getItem(SESSION_VISIT_KEY)) {
      isNewVisit = true;
      window.sessionStorage.setItem(SESSION_VISIT_KEY, '1');
    }
  } catch {
    isNewVisit = true;
  }

  sendFirstPartyEvent({
    type: 'page_view',
    page: normalized,
    isNewVisit,
  });

  if (isGaTrackingActive() && window.gtag) {
    window.gtag('event', 'page_view', {
      page_title: pageTitle || `Flaky Reads — ${normalized}`,
      page_path: `/#${normalized}`,
      page_location: window.location.href,
      traffic_source: detectTrafficSource(),
      referrer: document.referrer || '(direct)',
    });
  }
}

export function trackButtonClick(buttonLabel: string, location: string): void {
  const currentPage = (
    typeof window !== 'undefined' ? window.location.hash.replace(/^#/, '') || 'home' : 'home'
  ).toLowerCase();

  sendFirstPartyEvent({
    type: 'button_click',
    page: currentPage === 'analytics' ? 'home' : currentPage,
    buttonLabel,
    location,
  });

  if (isGaTrackingActive() && window.gtag) {
    window.gtag('event', 'cta_click', {
      button_label: buttonLabel,
      location,
      traffic_source: detectTrafficSource(),
    });
  }
}

export function trackFormSubmission(
  outcome: 'submitted' | 'validation_error' | 'delivery_error',
  serviceNeeded: string
): void {
  const currentPage = (
    typeof window !== 'undefined' ? window.location.hash.replace(/^#/, '') || 'home' : 'home'
  ).toLowerCase();

  sendFirstPartyEvent({
    type: 'form_submit',
    page: currentPage === 'analytics' ? 'contact' : currentPage,
    outcome,
    serviceNeeded: serviceNeeded || 'Unspecified',
  });

  if (isGaTrackingActive() && window.gtag) {
    window.gtag('event', 'contact_form_submit', {
      outcome,
      service_needed: serviceNeeded || 'Unspecified',
      traffic_source: detectTrafficSource(),
    });
  }
}
