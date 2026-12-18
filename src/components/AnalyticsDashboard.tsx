import { FormEvent, useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  BarChart3,
  Eye,
  EyeOff,
  Globe,
  KeyRound,
  Loader2,
  Lock,
  LogOut,
  Mail,
  MailCheck,
  MousePointerClick,
  RefreshCw,
  ShieldCheck,
  Users,
} from 'lucide-react';

interface RecentActivityItem {
  id: string;
  timestamp: string;
  type: 'visit' | 'page_view' | 'button_click' | 'form_submit';
  page: string;
  source: string;
  detail?: string;
}

interface StoredInquiryItem {
  id: string;
  fullName: string;
  email: string;
  bookTitle: string;
  serviceNeeded: string;
  wordCount: string;
  message: string;
  createdAt: string;
}

interface AnalyticsSummary {
  startedAt: string;
  totalVisits: number;
  uniqueVisitors: number;
  uniqueVisitorsToday: number;
  totalPageViews: number;
  pages: Record<string, number>;
  sources: Record<string, number>;
  buttons: Record<string, number>;
  submissions: {
    submitted: number;
    validation_error: number;
    delivery_error: number;
    byService: Record<string, number>;
  };
  recentActivity: RecentActivityItem[];
  recentInquiries?: StoredInquiryItem[];
  gaConfigured: boolean;
  mailStatus?: {
    wpformsConfigured: boolean;
    gmailSmtpConfigured: boolean;
    resendConfigured: boolean;
    web3formsConfigured: boolean;
  };
}

interface AuthStatusResponse {
  ok: boolean;
  configuredByEnv: boolean;
  claimed: boolean;
  authenticated: boolean;
}

interface AnalyticsDashboardProps {
  ownerToken: string | null;
  onOwnerTokenChange: (token: string | null) => void;
  onBackHome: () => void;
  onOpenPrivacy: () => void;
}

const PAGE_LABELS: Record<string, string> = {
  home: 'Home (First Page)',
  about: 'About Us',
  services: 'Editorial Services',
  process: 'How It Works',
  portfolio: 'Genres & Focus',
  testimonials: 'Author Reviews',
  contact: 'Contact Form',
  privacy: 'Privacy Policy',
  terms: 'Terms of Service',
};

function sortEntries(record: Record<string, number>): Array<[string, number]> {
  return Object.entries(record).sort((a, b) => b[1] - a[1]);
}

function formatTimestamp(iso: string): string {
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    return d.toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

function formatActivityType(type: RecentActivityItem['type']): string {
  switch (type) {
    case 'visit':
      return 'New Visitor Entered';
    case 'page_view':
      return 'Page Viewed';
    case 'button_click':
      return 'Button Clicked';
    case 'form_submit':
      return 'Contact Form';
  }
}

export function AnalyticsDashboard({
  ownerToken,
  onOwnerTokenChange,
  onBackHome,
  onOpenPrivacy,
}: AnalyticsDashboardProps) {
  const [authChecking, setAuthChecking] = useState(true);
  const [needsFirstSetup, setNeedsFirstSetup] = useState(false);
  const [configuredByEnv, setConfiguredByEnv] = useState(false);
  const [passcodeInput, setPasscodeInput] = useState('');
  const [confirmPasscodeInput, setConfirmPasscodeInput] = useState('');
  const [showPasscode, setShowPasscode] = useState(false);
  const [authSubmitting, setAuthSubmitting] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [data, setData] = useState<AnalyticsSummary | null>(null);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const checkAuthStatus = useCallback(async () => {
    setAuthChecking(true);
    try {
      const headers: Record<string, string> = {};
      if (ownerToken) {
        headers.Authorization = `Bearer ${ownerToken}`;
      }
      const res = await fetch('/api/analytics/auth-status', {
        cache: 'no-store',
        headers,
      });
      const status = (await res.json()) as AuthStatusResponse;
      if (res.ok && status.ok) {
        setConfiguredByEnv(status.configuredByEnv);
        setNeedsFirstSetup(!status.configuredByEnv && !status.claimed);
        if (ownerToken && !status.authenticated) {
          onOwnerTokenChange(null);
        }
      }
    } catch {
      setError('Could not verify owner portal status.');
    } finally {
      setAuthChecking(false);
    }
  }, [ownerToken, onOwnerTokenChange]);

  const loadAnalytics = useCallback(
    async (token: string, isManual = false) => {
      if (isManual) setRefreshing(true);
      else setLoading(true);
      try {
        const res = await fetch('/api/analytics', {
          cache: 'no-store',
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });
        if (res.status === 401) {
          onOwnerTokenChange(null);
          setData(null);
          setAuthError('Your owner session expired. Please enter your passcode again.');
          return;
        }
        const json = (await res.json()) as {
          ok?: boolean;
          analytics?: AnalyticsSummary;
          error?: string;
        };
        if (!res.ok || !json.ok || !json.analytics) {
          setError(json.error || 'Unable to load visitor analytics right now.');
        } else {
          setData(json.analytics);
          setError(null);
        }
      } catch {
        setError('Could not connect to the analytics endpoint.');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [onOwnerTokenChange]
  );

  useEffect(() => {
    void checkAuthStatus();
  }, [checkAuthStatus]);

  useEffect(() => {
    if (!ownerToken) return;
    void loadAnalytics(ownerToken, false);
    const interval = window.setInterval(() => {
      void loadAnalytics(ownerToken, false);
    }, 15000);
    return () => window.clearInterval(interval);
  }, [ownerToken, loadAnalytics]);

  async function handleClaimSubmit(e: FormEvent) {
    e.preventDefault();
    setAuthError(null);

    if (passcodeInput.trim().length < 6) {
      setAuthError('Please choose a passcode of at least 6 characters.');
      return;
    }
    if (passcodeInput.trim() !== confirmPasscodeInput.trim()) {
      setAuthError('Passcodes do not match. Please enter the same passcode twice.');
      return;
    }

    setAuthSubmitting(true);
    try {
      const res = await fetch('/api/analytics/claim', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode: passcodeInput.trim() }),
      });
      const json = (await res.json()) as { ok?: boolean; token?: string; error?: string };
      if (!res.ok || !json.ok || !json.token) {
        setAuthError(json.error || 'Could not save owner passcode.');
        if (res.status === 409) {
          setNeedsFirstSetup(false);
        }
        return;
      }

      setPasscodeInput('');
      setConfirmPasscodeInput('');
      setNeedsFirstSetup(false);
      onOwnerTokenChange(json.token);
    } catch {
      setAuthError('Could not connect to set up your owner passcode.');
    } finally {
      setAuthSubmitting(false);
    }
  }

  async function handleLoginSubmit(e: FormEvent) {
    e.preventDefault();
    setAuthError(null);
    if (!passcodeInput.trim()) {
      setAuthError('Please enter your owner passcode.');
      return;
    }

    setAuthSubmitting(true);
    try {
      const res = await fetch('/api/analytics/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode: passcodeInput.trim() }),
      });
      const json = (await res.json()) as { ok?: boolean; token?: string; error?: string };
      if (!res.ok || !json.ok || !json.token) {
        setAuthError(json.error || 'Incorrect owner passcode.');
        return;
      }

      setPasscodeInput('');
      onOwnerTokenChange(json.token);
    } catch {
      setAuthError('Could not verify your passcode. Please try again.');
    } finally {
      setAuthSubmitting(false);
    }
  }

  async function handleLockDashboard() {
    const tokenToRevoke = ownerToken;
    onOwnerTokenChange(null);
    setData(null);
    setAuthError(null);
    if (tokenToRevoke) {
      try {
        await fetch('/api/analytics/logout', {
          method: 'POST',
          headers: { Authorization: `Bearer ${tokenToRevoke}` },
        });
      } catch {
        // Ignore network error during client sign-out
      }
    }
  }

  const sortedPages = data ? sortEntries(data.pages) : [];
  const sortedSources = data ? sortEntries(data.sources) : [];
  const sortedButtons = data ? sortEntries(data.buttons) : [];
  const sortedServices = data ? sortEntries(data.submissions.byService) : [];
  const recentInquiries = data?.recentInquiries ?? [];

  const maxPage = sortedPages[0]?.[1] || 1;
  const maxSource = sortedSources[0]?.[1] || 1;
  const maxButton = sortedButtons[0]?.[1] || 1;

  return (
    <section className="py-12 sm:py-16 bg-slate-50 dark:bg-[#091428] min-h-[75vh]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
          <div className="space-y-2">
            <button
              type="button"
              onClick={onBackHome}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1D4ED8] dark:text-[#D9B864] hover:underline"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              Back to Home
            </button>
            <div className="flex items-center gap-2.5">
              <Lock className="w-6 h-6 text-[#1D4ED8] dark:text-[#D9B864]" aria-hidden="true" />
              <h1 className="text-3xl font-semibold text-[#091428] dark:text-white">
                Owner Visitor Analytics
              </h1>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-300 max-w-2xl">
              Private owner-only view of visitor traffic, referral sources, button clicks, and
              saved inquiry backups. Public website visitors cannot access this page without your
              passcode.
            </p>
          </div>

          {ownerToken && (
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={onOpenPrivacy}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F1E3D] text-slate-700 dark:text-slate-200 hover:border-[#C8A24A] transition-colors"
              >
                <ShieldCheck className="w-3.5 h-3.5 text-[#1D4ED8] dark:text-[#D9B864]" aria-hidden="true" />
                Privacy Page
              </button>
              <button
                type="button"
                onClick={() => void loadAnalytics(ownerToken, true)}
                disabled={refreshing}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-[#091428] text-white hover:bg-[#162b56] dark:bg-[#C8A24A] dark:text-[#091428] dark:hover:bg-[#d9b864] transition-colors disabled:opacity-60"
              >
                {refreshing ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                Refresh Stats
              </button>
              <button
                type="button"
                onClick={() => void handleLockDashboard()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F1E3D] text-slate-700 dark:text-slate-200 hover:border-rose-400 transition-colors"
              >
                <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                Lock Dashboard
              </button>
            </div>
          )}
        </div>

        {/* Auth Gate when Not Signed In */}
        {!ownerToken ? (
          authChecking ? (
            <div className="max-w-lg rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1E3D] p-8 flex items-center gap-3 text-sm text-slate-600 dark:text-slate-300">
              <Loader2 className="w-5 h-5 animate-spin text-[#C8A24A]" aria-hidden="true" />
              Checking owner access status…
            </div>
          ) : needsFirstSetup ? (
            <form
              onSubmit={handleClaimSubmit}
              className="max-w-lg rounded-2xl border border-[#C8A24A]/50 bg-white dark:bg-[#0F1E3D] p-6 sm:p-8 space-y-5 shadow-sm"
            >
              <div className="space-y-1.5">
                <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#1D4ED8] dark:text-[#D9B864]">
                  <KeyRound className="w-4 h-4" aria-hidden="true" />
                  First-Time Owner Setup
                </div>
                <h2 className="text-xl font-semibold text-[#091428] dark:text-white">
                  Create your private analytics passcode
                </h2>
                <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  Only you will be able to unlock visitor counts and inquiry logs using this
                  passcode. Choose at least 6 characters and keep it private.
                </p>
              </div>

              {authError && (
                <div
                  role="alert"
                  className="rounded-lg border border-rose-300 dark:border-rose-700 bg-rose-50 dark:bg-rose-950/60 px-4 py-3 text-xs text-rose-900 dark:text-rose-100"
                >
                  {authError}
                </div>
              )}

              <div className="space-y-4">
                <div>
                  <label
                    htmlFor="owner-setup-passcode"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5"
                  >
                    New Owner Passcode *
                  </label>
                  <div className="relative">
                    <input
                      id="owner-setup-passcode"
                      type={showPasscode ? 'text' : 'password'}
                      required
                      minLength={6}
                      value={passcodeInput}
                      onChange={(e) => setPasscodeInput(e.target.value)}
                      placeholder="At least 6 characters"
                      autoComplete="new-password"
                      className="w-full px-3.5 py-2.5 pr-10 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#091428] text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-[#1D4ED8] dark:focus:ring-[#C8A24A]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPasscode((prev) => !prev)}
                      aria-label={showPasscode ? 'Hide passcode' : 'Show passcode'}
                      className="absolute inset-y-0 right-2.5 flex items-center text-slate-500 hover:text-slate-800 dark:hover:text-white"
                    >
                      {showPasscode ? (
                        <EyeOff className="w-4 h-4" aria-hidden="true" />
                      ) : (
                        <Eye className="w-4 h-4" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="owner-setup-confirm"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5"
                  >
                    Confirm Passcode *
                  </label>
                  <input
                    id="owner-setup-confirm"
                    type={showPasscode ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={confirmPasscodeInput}
                    onChange={(e) => setConfirmPasscodeInput(e.target.value)}
                    placeholder="Re-enter your passcode"
                    autoComplete="new-password"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#091428] text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-[#1D4ED8] dark:focus:ring-[#C8A24A]"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={authSubmitting}
                className="btn-3d w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg text-sm font-semibold bg-[#1D4ED8] hover:bg-[#1e40af] text-white dark:bg-[#C8A24A] dark:text-[#091428] dark:hover:bg-[#d9b864] transition-colors disabled:opacity-60"
              >
                {authSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                    Saving Passcode…
                  </>
                ) : (
                  <>
                    <Lock className="w-4 h-4" aria-hidden="true" />
                    Set Private Passcode &amp; Open Analytics
                  </>
                )}
              </button>
            </form>
          ) : (
            <form
              onSubmit={handleLoginSubmit}
              className="max-w-lg rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1E3D] p-6 sm:p-8 space-y-5 shadow-sm"
            >
              <div className="space-y-1.5">
                <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#1D4ED8] dark:text-[#D9B864]">
                  <Lock className="w-4 h-4" aria-hidden="true" />
                  Protected Owner Access
                </div>
                <h2 className="text-xl font-semibold text-[#091428] dark:text-white">
                  Sign in to view your visitor stats
                </h2>
                <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  {configuredByEnv
                    ? 'Enter your configured owner passcode (ADMIN_PASSCODE) to unlock Flaky Reads visitor analysis.'
                    : 'Enter the private owner passcode you created to unlock Flaky Reads visitor analysis.'}
                </p>
              </div>

              {authError && (
                <div
                  role="alert"
                  className="rounded-lg border border-rose-300 dark:border-rose-700 bg-rose-50 dark:bg-rose-950/60 px-4 py-3 text-xs text-rose-900 dark:text-rose-100"
                >
                  {authError}
                </div>
              )}

              <div>
                <label
                  htmlFor="owner-login-passcode"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5"
                >
                  Owner Passcode *
                </label>
                <div className="relative">
                  <input
                    id="owner-login-passcode"
                    type={showPasscode ? 'text' : 'password'}
                    required
                    value={passcodeInput}
                    onChange={(e) => setPasscodeInput(e.target.value)}
                    placeholder="Enter owner passcode"
                    autoComplete="current-password"
                    className="w-full px-3.5 py-2.5 pr-10 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#091428] text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-[#1D4ED8] dark:focus:ring-[#C8A24A]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPasscode((prev) => !prev)}
                    aria-label={showPasscode ? 'Hide passcode' : 'Show passcode'}
                    className="absolute inset-y-0 right-2.5 flex items-center text-slate-500 hover:text-slate-800 dark:hover:text-white"
                  >
                    {showPasscode ? (
                      <EyeOff className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <Eye className="w-4 h-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={authSubmitting}
                className="btn-3d w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg text-sm font-semibold bg-[#1D4ED8] hover:bg-[#1e40af] text-white dark:bg-[#C8A24A] dark:text-[#091428] dark:hover:bg-[#d9b864] transition-colors disabled:opacity-60"
              >
                {authSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                    Verifying…
                  </>
                ) : (
                  <>
                    <BarChart3 className="w-4 h-4" aria-hidden="true" />
                    Unlock Visitor Analytics
                  </>
                )}
              </button>
            </form>
          )
        ) : loading ? (
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1E3D] p-12 flex items-center justify-center gap-3 text-sm text-slate-500 dark:text-slate-300">
            <Loader2 className="w-5 h-5 animate-spin text-[#C8A24A]" aria-hidden="true" />
            Loading live visitor metrics…
          </div>
        ) : error ? (
          <div className="rounded-2xl border border-rose-300 dark:border-rose-700 bg-rose-50 dark:bg-rose-950/50 p-6 text-sm text-rose-900 dark:text-rose-100">
            {error}
          </div>
        ) : data ? (
          <>
            {/* Key Metric Summary Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1E3D] p-5 space-y-1.5">
                <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
                  <span>Total Website Visits</span>
                  <Globe className="w-4 h-4 text-[#1D4ED8] dark:text-[#D9B864]" aria-hidden="true" />
                </div>
                <p className="font-display text-3xl font-semibold text-[#091428] dark:text-white tabular-nums">
                  {data.totalVisits}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Sessions recorded since {formatTimestamp(data.startedAt)}
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1E3D] p-5 space-y-1.5">
                <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
                  <span>Unique Visitors</span>
                  <Users className="w-4 h-4 text-[#1D4ED8] dark:text-[#D9B864]" aria-hidden="true" />
                </div>
                <p className="font-display text-3xl font-semibold text-[#091428] dark:text-white tabular-nums">
                  {data.uniqueVisitors}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  {data.uniqueVisitorsToday} unique today
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1E3D] p-5 space-y-1.5">
                <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
                  <span>Total Page Views</span>
                  <Eye className="w-4 h-4 text-[#1D4ED8] dark:text-[#D9B864]" aria-hidden="true" />
                </div>
                <p className="font-display text-3xl font-semibold text-[#091428] dark:text-white tabular-nums">
                  {data.totalPageViews}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Across {sortedPages.length} tracked {sortedPages.length === 1 ? 'page' : 'pages'}
                </p>
              </div>

              <div className="rounded-2xl border border-[#C8A24A]/50 bg-white dark:bg-[#0F1E3D] p-5 space-y-1.5">
                <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
                  <span>Contact Submissions</span>
                  <MailCheck className="w-4 h-4 text-[#C8A24A]" aria-hidden="true" />
                </div>
                <p className="font-display text-3xl font-semibold text-[#091428] dark:text-white tabular-nums">
                  {data.submissions.submitted}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  {data.submissions.validation_error} validation · {data.submissions.delivery_error} failed
                </p>
              </div>
            </div>

            {/* Breakdown Panels */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Traffic Sources */}
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1E3D] p-6 space-y-4">
                <h2 className="text-base font-semibold text-[#091428] dark:text-white">
                  Where Visitors Come From
                </h2>
                {sortedSources.length === 0 ? (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    No visitor entries recorded yet.
                  </p>
                ) : (
                  <ul className="space-y-3">
                    {sortedSources.map(([source, count]) => (
                      <li key={source} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-medium text-slate-800 dark:text-slate-200">
                            {source}
                          </span>
                          <span className="font-semibold text-[#091428] dark:text-white tabular-nums">
                            {count}
                          </span>
                        </div>
                        <div className="h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-[#1D4ED8] dark:bg-[#C8A24A]"
                            style={{ width: `${Math.max(8, Math.round((count / maxSource) * 100))}%` }}
                          />
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {/* Pages Visited */}
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1E3D] p-6 space-y-4">
                <h2 className="text-base font-semibold text-[#091428] dark:text-white">
                  Pages People Visit
                </h2>
                {sortedPages.length === 0 ? (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    No page views recorded yet.
                  </p>
                ) : (
                  <ul className="space-y-3">
                    {sortedPages.map(([page, count]) => (
                      <li key={page} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-medium text-slate-800 dark:text-slate-200">
                            {PAGE_LABELS[page] || page}
                          </span>
                          <span className="font-semibold text-[#091428] dark:text-white tabular-nums">
                            {count}
                          </span>
                        </div>
                        <div className="h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-[#091428] dark:bg-[#D9B864]"
                            style={{ width: `${Math.max(8, Math.round((count / maxPage) * 100))}%` }}
                          />
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {/* Button Clicks */}
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1E3D] p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-semibold text-[#091428] dark:text-white">
                    Buttons Visitors Click
                  </h2>
                  <MousePointerClick
                    className="w-4 h-4 text-[#1D4ED8] dark:text-[#D9B864]"
                    aria-hidden="true"
                  />
                </div>
                {sortedButtons.length === 0 ? (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    No button clicks recorded yet.
                  </p>
                ) : (
                  <ul className="space-y-3">
                    {sortedButtons.map(([label, count]) => (
                      <li key={label} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-medium text-slate-800 dark:text-slate-200">
                            {label}
                          </span>
                          <span className="font-semibold text-[#091428] dark:text-white tabular-nums">
                            {count}
                          </span>
                        </div>
                        <div className="h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-[#C8A24A]"
                            style={{ width: `${Math.max(8, Math.round((count / maxButton) * 100))}%` }}
                          />
                        </div>
                      </li>
                    ))}
                  </ul>
                )}

                {sortedServices.length > 0 && (
                  <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Submitted Inquiries by Service
                    </p>
                    <ul className="space-y-1 text-xs text-slate-600 dark:text-slate-300">
                      {sortedServices.map(([srv, count]) => (
                        <li key={srv} className="flex items-center justify-between">
                          <span>{srv}</span>
                          <span className="font-semibold tabular-nums">{count}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>

            {/* Owner-Only Mail & WPForms Delivery Setup Status */}
            {data.mailStatus && (
              <div className="rounded-2xl border border-[#C8A24A]/50 bg-white dark:bg-[#0F1E3D] p-6 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <MailCheck className="w-4 h-4 text-[#C8A24A]" aria-hidden="true" />
                    <h2 className="text-base font-semibold text-[#091428] dark:text-white">
                      Email &amp; WordPress WPForms Connection
                    </h2>
                  </div>
                  <span className="text-xs font-semibold text-[#1D4ED8] dark:text-[#D9B864]">
                    {data.mailStatus.gmailSmtpConfigured ||
                    data.mailStatus.wpformsConfigured ||
                    data.mailStatus.resendConfigured ||
                    data.mailStatus.web3formsConfigured
                      ? 'Automatic Inbox Delivery Active'
                      : 'Backup Log Only — Add Secret to Auto-Email'}
                  </span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  For inquiries to pop straight into <strong>flakyreader94@gmail.com</strong>{' '}
                  without ever landing in Spam, add either <strong>GMAIL_APP_PASSWORD</strong>{' '}
                  (a 16-character Google App Password for direct zero-spam Gmail delivery) or your
                  WordPress <strong>VITE_WPFORMS_EMBED_URL</strong> /{' '}
                  <strong>WPFORMS_ENDPOINT_URL</strong> inside <strong>Settings -&gt; Secrets</strong>.
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1 text-xs">
                  <div className="rounded-lg border border-slate-200 dark:border-slate-700 p-3">
                    <p className="text-slate-500 dark:text-slate-400">Gmail Primary SMTP</p>
                    <p className="mt-1 font-semibold text-[#091428] dark:text-white">
                      {data.mailStatus.gmailSmtpConfigured ? 'Connected' : 'Not set'}
                    </p>
                  </div>
                  <div className="rounded-lg border border-slate-200 dark:border-slate-700 p-3">
                    <p className="text-slate-500 dark:text-slate-400">WordPress WPForms</p>
                    <p className="mt-1 font-semibold text-[#091428] dark:text-white">
                      {data.mailStatus.wpformsConfigured ? 'Connected' : 'Not set'}
                    </p>
                  </div>
                  <div className="rounded-lg border border-slate-200 dark:border-slate-700 p-3">
                    <p className="text-slate-500 dark:text-slate-400">Resend Mailer</p>
                    <p className="mt-1 font-semibold text-[#091428] dark:text-white">
                      {data.mailStatus.resendConfigured ? 'Connected' : 'Not set'}
                    </p>
                  </div>
                  <div className="rounded-lg border border-slate-200 dark:border-slate-700 p-3">
                    <p className="text-slate-500 dark:text-slate-400">Web3Forms</p>
                    <p className="mt-1 font-semibold text-[#091428] dark:text-white">
                      {data.mailStatus.web3formsConfigured ? 'Connected' : 'Not set'}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Saved Contact Inquiries (Private Owner Backup Log) */}
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1E3D] p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Mail className="w-4 h-4 text-[#C8A24A]" aria-hidden="true" />
                  <h2 className="text-base font-semibold text-[#091428] dark:text-white">
                    Recent Form Inquiries (Owner Backup)
                  </h2>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Every message submitted through your form is safely logged here for you
                </p>
              </div>

              {recentInquiries.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  No inquiries saved yet.
                </p>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {recentInquiries.map((inq) => (
                    <div key={inq.id} className="py-3 space-y-1 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-semibold text-[#091428] dark:text-white">
                          {inq.fullName} ·{' '}
                          <a
                            href={`mailto:${inq.email}`}
                            className="text-[#1D4ED8] dark:text-[#D9B864] hover:underline"
                          >
                            {inq.email}
                          </a>
                        </span>
                        <span className="text-slate-500 dark:text-slate-400 tabular-nums">
                          {formatTimestamp(inq.createdAt)}
                        </span>
                      </div>
                      <p className="text-slate-500 dark:text-slate-400">
                        {inq.serviceNeeded}
                        {inq.bookTitle ? ` · ${inq.bookTitle}` : ''}
                        {inq.wordCount ? ` · ${inq.wordCount}` : ''}
                      </p>
                      <p className="text-slate-700 dark:text-slate-200 leading-relaxed whitespace-pre-wrap">
                        {inq.message}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Recent Visitor Activity Feed */}
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1E3D] p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <h2 className="text-base font-semibold text-[#091428] dark:text-white">
                  Recent Visitor Activity
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Anonymous event log (auto-updates every 15 seconds · no personal IP addresses stored)
                </p>
              </div>

              {data.recentActivity.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Activity will appear here as visitors browse pages, click buttons, or submit
                  inquiries.
                </p>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {data.recentActivity.slice(0, 15).map((item) => (
                    <div
                      key={item.id}
                      className="py-2.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 text-xs"
                    >
                      <div className="flex flex-wrap items-center gap-2 text-slate-700 dark:text-slate-200">
                        <span className="font-semibold text-[#091428] dark:text-white">
                          {formatActivityType(item.type)}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{PAGE_LABELS[item.page] || item.page}</span>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#1D4ED8] dark:text-[#D9B864] font-medium">
                          Source: {item.source}
                        </span>
                        {item.detail && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-slate-500 dark:text-slate-400">{item.detail}</span>
                          </>
                        )}
                      </div>
                      <span className="text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
                        {formatTimestamp(item.timestamp)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        ) : null}
      </div>
    </section>
  );
}
