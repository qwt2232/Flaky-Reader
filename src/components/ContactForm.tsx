import React, { useEffect, useId, useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, ChevronDown, ExternalLink, Loader2, Mail } from 'lucide-react';
import { SITE_CONFIG } from '../config/site';
import { trackFormSubmission } from '../lib/analytics';

interface ContactFormProps {
  initialService?: string;
  initialWordCount?: string;
  pageLoadedAt: number;
  onNotify: (type: 'success' | 'warning' | 'error', text: string) => void;
  onSuccessComplete?: () => void;
  autoFocusFirst?: boolean;
}

interface FieldErrors {
  fullName?: string;
  email?: string;
  serviceNeeded?: string;
  message?: string;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function ContactForm({
  initialService,
  initialWordCount,
  pageLoadedAt,
  onNotify,
  onSuccessComplete,
  autoFocusFirst = false,
}: ContactFormProps) {
  const formId = useId();
  const mountedAtRef = useRef<number>(Date.now());
  const fullNameRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const serviceRef = useRef<HTMLSelectElement>(null);
  const messageRef = useRef<HTMLTextAreaElement>(null);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [bookTitle, setBookTitle] = useState('');
  const [serviceNeeded, setServiceNeeded] = useState(
    initialService && SITE_CONFIG.serviceOptions.includes(initialService)
      ? initialService
      : 'Beta Reading'
  );
  const [wordCount, setWordCount] = useState(initialWordCount ?? '');
  const [message, setMessage] = useState('');
  const [honeypot, setHoneypot] = useState('');

  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formBanner, setFormBanner] = useState<{
    type: 'success' | 'warning' | 'error';
    text: string;
    detail?: string;
    showDeliveryActions?: boolean;
  } | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [copiedFallback, setCopiedFallback] = useState(false);

  const buildSubjectAndBody = () => {
    const subject = `[Flaky Reads] ${serviceNeeded || 'Editorial'} Inquiry${fullName.trim() ? ` from ${fullName.trim()}` : ''}`;
    const bodyLines = [
      `Full Name: ${fullName.trim() || '(not provided)'}`,
      `Email: ${email.trim() || '(not provided)'}`,
      `Service Needed: ${serviceNeeded || '(not provided)'}`,
      `Book Title: ${bookTitle.trim() || '(not provided)'}`,
      `Word Count: ${wordCount.trim() || '(not provided)'}`,
      '',
      'Message:',
      message.trim(),
    ];
    return { subject, body: bodyLines.join('\n') };
  };

  const buildMailtoHref = () => {
    const { subject, body } = buildSubjectAndBody();
    return `mailto:${SITE_CONFIG.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  };

  const buildGmailHref = () => {
    const { subject, body } = buildSubjectAndBody();
    return `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(SITE_CONFIG.email)}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  };

  const handleCopyFallback = async () => {
    const { subject, body } = buildSubjectAndBody();
    const summary = `To: ${SITE_CONFIG.email}\nSubject: ${subject}\n\n${body}`;
    try {
      await navigator.clipboard.writeText(summary);
      setCopiedFallback(true);
      window.setTimeout(() => setCopiedFallback(false), 3000);
    } catch {
      // Clipboard unavailable
    }
  };

  useEffect(() => {
    if (initialService && SITE_CONFIG.serviceOptions.includes(initialService)) {
      setServiceNeeded(initialService);
    }
  }, [initialService]);

  useEffect(() => {
    if (initialWordCount !== undefined && initialWordCount !== '') {
      setWordCount(initialWordCount);
    }
  }, [initialWordCount]);

  useEffect(() => {
    if (autoFocusFirst) {
      const timer = window.setTimeout(() => {
        fullNameRef.current?.focus();
      }, 60);
      return () => window.clearTimeout(timer);
    }
  }, [autoFocusFirst]);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (isSubmitting) return;

    setFormBanner(null);
    const errors: FieldErrors = {};

    const trimmedName = fullName.trim();
    const trimmedEmail = email.trim();
    const trimmedService = serviceNeeded.trim();
    const trimmedMessage = message.trim();

    if (!trimmedName) {
      errors.fullName = 'Full name is required.';
    } else if (trimmedName.length < 2) {
      errors.fullName = 'Please enter at least 2 characters.';
    }

    if (!trimmedEmail) {
      errors.email = 'Email address is required.';
    } else if (!EMAIL_PATTERN.test(trimmedEmail)) {
      errors.email = 'Please enter a valid email address.';
    }

    if (!trimmedService) {
      errors.serviceNeeded = 'Please choose a service.';
    }

    if (!trimmedMessage) {
      errors.message = 'Please share a brief overview of your manuscript or goals.';
    } else if (trimmedMessage.length < 10) {
      errors.message = 'Please enter at least 10 characters in your message.';
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      const missingRequired = !trimmedName || !trimmedEmail || !trimmedService || !trimmedMessage;
      const alertText = missingRequired
        ? 'Please complete the required fields before submitting your message.'
        : 'Please review the highlighted fields before submitting your message.';

      setFormBanner({ type: 'error', text: alertText });
      onNotify('warning', alertText);
      trackFormSubmission('validation_error', trimmedService);

      if (errors.fullName) fullNameRef.current?.focus();
      else if (errors.email) emailRef.current?.focus();
      else if (errors.serviceNeeded) serviceRef.current?.focus();
      else if (errors.message) messageRef.current?.focus();
      return;
    }

    setFieldErrors({});
    setIsSubmitting(true);

    try {
      const elapsedMs = Math.max(
        Date.now() - pageLoadedAt,
        Date.now() - mountedAtRef.current
      );
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          fullName: trimmedName,
          email: trimmedEmail,
          bookTitle: bookTitle.trim(),
          serviceNeeded: trimmedService,
          wordCount: wordCount.trim(),
          message: trimmedMessage,
          _honey: honeypot,
          elapsedMs,
        }),
      });

      const data = (await response.json().catch(() => ({}))) as {
        success?: boolean;
        code?: string;
        targetEmail?: string;
        error?: string;
      };

      if (data.code === 'SAVED_NEEDS_MAIL_CONFIG' || data.code === 'USE_BROWSER_FORMSUBMIT') {
        const bannerText = `Inquiry logged — click "Send via Gmail" below to send directly to ${SITE_CONFIG.email}.`;
        setFormBanner({
          type: 'warning',
          text: bannerText,
          detail:
            'Your manuscript details are saved below. Click "Send via Gmail" to send your pre-filled message directly from your inbox.',
          showDeliveryActions: true,
        });
        onNotify('warning', `Inquiry logged! Click "Send via Gmail" to email ${SITE_CONFIG.email}.`);
        trackFormSubmission('delivery_error', trimmedService);
        return;
      }

      if (!response.ok || data.success !== true) {
        const failureMsg =
          data.error ||
          `Use "Send via Gmail" below to message ${SITE_CONFIG.email} directly.`;

        setFormBanner({
          type: 'warning',
          text: failureMsg,
          detail: 'Your manuscript details are preserved below and backed up in the Owner Portal.',
          showDeliveryActions: true,
        });
        onNotify('warning', failureMsg);
        trackFormSubmission('delivery_error', trimmedService);
        return;
      }

      const inlineConfirmation =
        `Thank you for contacting Flaky Reads! Your inquiry has been delivered to ${SITE_CONFIG.email} and will land right in the inbox.`;
      const toastConfirmation =
        'Inquiry sent successfully! Thank you for reaching out to Flaky Reads.';

      setFormBanner({
        type: 'success',
        text: inlineConfirmation,
      });
      onNotify('success', toastConfirmation);
      trackFormSubmission('submitted', trimmedService);

      setFullName('');
      setEmail('');
      setBookTitle('');
      setWordCount('');
      setMessage('');
      onSuccessComplete?.();
    } catch {
      const failureMsg = `Click "Send via Gmail" below to send your filled message directly to ${SITE_CONFIG.email}.`;
      setFormBanner({
        type: 'warning',
        text: failureMsg,
        detail: 'Your message details are preserved below so nothing is lost.',
        showDeliveryActions: true,
      });
      onNotify('warning', failureMsg);
      trackFormSubmission('delivery_error', trimmedService);
    } finally {
      setIsSubmitting(false);
    }
  }

  const inputBase =
    'w-full rounded-lg border px-3.5 py-2.5 text-sm transition-colors bg-white dark:bg-[#091428] text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#1D4ED8] dark:focus-visible:outline-[#D9B864]';

  const normalBorder =
    'border-slate-300 dark:border-slate-700 hover:border-slate-400 dark:hover:border-slate-500';
  const errorBorder = 'border-rose-500 dark:border-rose-400';

  const directRelayFormId = `${formId}-direct-relay`;

  const safeWpFormsEmbedUrl = (() => {
    const raw = SITE_CONFIG.wpFormsEmbedUrl;
    if (!raw) return '';
    try {
      const parsed = new URL(raw);
      return parsed.protocol === 'https:' ? parsed.toString() : '';
    } catch {
      return '';
    }
  })();

  if (safeWpFormsEmbedUrl) {
    return (
      <div className="space-y-3">
        <iframe
          src={safeWpFormsEmbedUrl}
          title="Flaky Reads WPForms Contact Form"
          loading="lazy"
          sandbox="allow-forms allow-scripts allow-same-origin"
          className="w-full min-h-[540px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white"
        />
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Direct email:{' '}
          <a
            href={`mailto:${SITE_CONFIG.email}`}
            className="underline hover:text-[#1D4ED8] dark:hover:text-[#D9B864]"
          >
            {SITE_CONFIG.email}
          </a>
        </p>
      </div>
    );
  }

  return (
    <>
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      {/* Hidden honeypot field for spam protection */}
      <div className="sr-only" aria-hidden="true">
        <label htmlFor={`${formId}-honey`}>Leave this field empty</label>
        <input
          id={`${formId}-honey`}
          name="_honey"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={honeypot}
          onChange={(e) => setHoneypot(e.target.value)}
        />
      </div>

      {formBanner && (
        <div
          role={formBanner.type === 'error' ? 'alert' : 'status'}
          aria-live="polite"
          className={`rounded-xl border p-4 text-sm animate-fade-slide-up ${
            formBanner.type === 'success'
              ? 'border-[#C8A24A] bg-[#091428] text-white dark:bg-[#0F1E3D]'
              : formBanner.type === 'warning'
                ? 'border-amber-400 bg-amber-50 text-amber-950 dark:border-amber-600 dark:bg-amber-950/60 dark:text-amber-100'
                : 'border-rose-300 bg-rose-50 text-rose-900 dark:border-rose-700 dark:bg-rose-950/60 dark:text-rose-100'
          }`}
        >
          <div className="flex items-start gap-3">
            {formBanner.type === 'success' ? (
              <CheckCircle2 className="w-5 h-5 text-[#D9B864] shrink-0 mt-0.5" aria-hidden="true" />
            ) : (
              <AlertCircle
                className={`w-5 h-5 shrink-0 mt-0.5 ${
                  formBanner.type === 'warning'
                    ? 'text-amber-600 dark:text-amber-400'
                    : 'text-rose-600 dark:text-rose-400'
                }`}
                aria-hidden="true"
              />
            )}
            <div className="space-y-2">
              <p className="font-medium leading-relaxed">{formBanner.text}</p>
              {formBanner.detail && (
                <p className="text-xs opacity-90 leading-relaxed">{formBanner.detail}</p>
              )}
              {formBanner.showDeliveryActions && (
                <div className="pt-1.5 flex flex-wrap items-center gap-2">
                  <a
                    href={buildGmailHref()}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-3d inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-[#1D4ED8] text-white hover:bg-[#1e40af] dark:bg-[#C8A24A] dark:text-[#091428] dark:hover:bg-[#d9b864] transition-colors"
                  >
                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                    Send via Gmail
                  </a>
                  <button
                    type="submit"
                    form={directRelayFormId}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#091428] text-white hover:bg-[#162b56] dark:bg-[#0F1E3D] dark:border dark:border-slate-600 transition-colors"
                  >
                    <Mail className="w-3.5 h-3.5" aria-hidden="true" />
                    Direct Form Relay
                  </button>
                  <a
                    href={buildMailtoHref()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-current/25 hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
                  >
                    Email App
                  </a>
                  <button
                    type="button"
                    onClick={handleCopyFallback}
                    className="inline-flex items-center px-3 py-1.5 rounded-lg text-xs font-medium border border-current/25 hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
                  >
                    {copiedFallback ? 'Copied Details!' : 'Copy Details'}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label
            htmlFor={`${formId}-fullName`}
            className="block text-sm font-medium text-slate-800 dark:text-slate-200 mb-1.5"
          >
            Full name <span className="text-rose-600 dark:text-rose-400" aria-hidden="true">*</span>
          </label>
          <input
            ref={fullNameRef}
            id={`${formId}-fullName`}
            name="fullName"
            type="text"
            required
            autoComplete="name"
            placeholder="Your full name"
            value={fullName}
            onChange={(e) => {
              setFullName(e.target.value);
              if (formBanner?.type !== 'success') setFormBanner(null);
              if (fieldErrors.fullName) {
                setFieldErrors((prev) => ({ ...prev, fullName: undefined }));
              }
            }}
            aria-invalid={Boolean(fieldErrors.fullName)}
            aria-describedby={fieldErrors.fullName ? `${formId}-fullName-err` : undefined}
            className={`${inputBase} ${fieldErrors.fullName ? errorBorder : normalBorder}`}
          />
          {fieldErrors.fullName && (
            <p id={`${formId}-fullName-err`} className="mt-1 text-xs text-rose-600 dark:text-rose-400">
              {fieldErrors.fullName}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor={`${formId}-email`}
            className="block text-sm font-medium text-slate-800 dark:text-slate-200 mb-1.5"
          >
            Email address <span className="text-rose-600 dark:text-rose-400" aria-hidden="true">*</span>
          </label>
          <input
            ref={emailRef}
            id={`${formId}-email`}
            name="email"
            type="email"
            required
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (formBanner?.type !== 'success') setFormBanner(null);
              if (fieldErrors.email) {
                setFieldErrors((prev) => ({ ...prev, email: undefined }));
              }
            }}
            aria-invalid={Boolean(fieldErrors.email)}
            aria-describedby={fieldErrors.email ? `${formId}-email-err` : undefined}
            className={`${inputBase} ${fieldErrors.email ? errorBorder : normalBorder}`}
          />
          {fieldErrors.email && (
            <p id={`${formId}-email-err`} className="mt-1 text-xs text-rose-600 dark:text-rose-400">
              {fieldErrors.email}
            </p>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label
            htmlFor={`${formId}-bookTitle`}
            className="block text-sm font-medium text-slate-800 dark:text-slate-200 mb-1.5"
          >
            Book title <span className="text-xs font-normal text-slate-500 dark:text-slate-400">(optional)</span>
          </label>
          <input
            id={`${formId}-bookTitle`}
            name="bookTitle"
            type="text"
            placeholder="Working title of your manuscript"
            value={bookTitle}
            onChange={(e) => setBookTitle(e.target.value)}
            className={`${inputBase} ${normalBorder}`}
          />
        </div>

        <div>
          <label
            htmlFor={`${formId}-wordCount`}
            className="block text-sm font-medium text-slate-800 dark:text-slate-200 mb-1.5"
          >
            Word count <span className="text-xs font-normal text-slate-500 dark:text-slate-400">(optional)</span>
          </label>
          <input
            id={`${formId}-wordCount`}
            name="wordCount"
            type="text"
            inputMode="numeric"
            placeholder="e.g., 75,000 words"
            value={wordCount}
            onChange={(e) => setWordCount(e.target.value)}
            className={`${inputBase} ${normalBorder}`}
          />
        </div>
      </div>

      <div>
        <label
          htmlFor={`${formId}-serviceNeeded`}
          className="block text-sm font-medium text-slate-800 dark:text-slate-200 mb-1.5"
        >
          Service needed <span className="text-rose-600 dark:text-rose-400" aria-hidden="true">*</span>
        </label>
        <div className="relative">
          <select
            ref={serviceRef}
            id={`${formId}-serviceNeeded`}
            name="serviceNeeded"
            required
            value={serviceNeeded}
            onChange={(e) => {
              setServiceNeeded(e.target.value);
              if (formBanner?.type !== 'success') setFormBanner(null);
              if (fieldErrors.serviceNeeded) {
                setFieldErrors((prev) => ({ ...prev, serviceNeeded: undefined }));
              }
            }}
            aria-invalid={Boolean(fieldErrors.serviceNeeded)}
            className={`${inputBase} appearance-none pr-10 ${fieldErrors.serviceNeeded ? errorBorder : normalBorder}`}
          >
            {SITE_CONFIG.serviceOptions.map((option) => (
              <option key={option} value={option} className="bg-white dark:bg-[#091428] text-slate-900 dark:text-slate-100">
                {option}
              </option>
            ))}
          </select>
          <ChevronDown
            className="w-4 h-4 text-slate-500 dark:text-slate-400 pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
        </div>
        {fieldErrors.serviceNeeded && (
          <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">{fieldErrors.serviceNeeded}</p>
        )}
      </div>

      <div>
        <label
          htmlFor={`${formId}-message`}
          className="block text-sm font-medium text-slate-800 dark:text-slate-200 mb-1.5"
        >
          Message <span className="text-rose-600 dark:text-rose-400" aria-hidden="true">*</span>
        </label>
        <textarea
          ref={messageRef}
          id={`${formId}-message`}
          name="message"
          rows={4}
          required
          placeholder="Tell me about your genre, story stage, timeline, or any specific feedback you're looking for..."
          value={message}
          onChange={(e) => {
            setMessage(e.target.value);
            if (formBanner?.type !== 'success') setFormBanner(null);
            if (fieldErrors.message) {
              setFieldErrors((prev) => ({ ...prev, message: undefined }));
            }
          }}
          aria-invalid={Boolean(fieldErrors.message)}
          aria-describedby={fieldErrors.message ? `${formId}-message-err` : undefined}
          className={`${inputBase} resize-y min-h-[112px] ${fieldErrors.message ? errorBorder : normalBorder}`}
        />
        {fieldErrors.message && (
          <p id={`${formId}-message-err`} className="mt-1 text-xs text-rose-600 dark:text-rose-400">
            {fieldErrors.message}
          </p>
        )}
      </div>

      <div className="pt-1 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <button
          type="submit"
          disabled={isSubmitting}
          className="btn-3d inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg text-sm font-semibold tracking-wide bg-[#1D4ED8] hover:bg-[#1e40af] text-white dark:bg-[#C8A24A] dark:text-[#091428] dark:hover:bg-[#d9b864] disabled:opacity-65 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C8A24A]"
        >
          {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
          {isSubmitting ? 'Sending to Gmail…' : 'Send Inquiry'}
        </button>

        <p className="text-xs text-slate-500 dark:text-slate-400">
          Messages go directly to{' '}
          <a
            href={`mailto:${SITE_CONFIG.email}`}
            className="underline hover:text-[#1D4ED8] dark:hover:text-[#D9B864]"
          >
            {SITE_CONFIG.email}
          </a>
        </p>
      </div>
    </form>

    {/* Sibling non-nested form for zero-CORS FormSubmit direct POST fallback */}
    <form
      id={directRelayFormId}
      action={`https://formsubmit.co/${encodeURIComponent(SITE_CONFIG.email)}`}
      method="POST"
      target="_blank"
      className="hidden"
      aria-hidden="true"
    >
      <input type="hidden" name="name" value={fullName.trim()} />
      <input type="hidden" name="email" value={email.trim()} />
      <input type="hidden" name="_replyto" value={email.trim()} />
      <input
        type="hidden"
        name="_subject"
        value={`[Flaky Reads] ${serviceNeeded || 'Editorial'} Inquiry${fullName.trim() ? ` from ${fullName.trim()}` : ''}`}
      />
      <input type="hidden" name="_template" value="table" />
      <input type="hidden" name="Full Name" value={fullName.trim()} />
      <input type="hidden" name="Email Address" value={email.trim()} />
      <input type="hidden" name="Service Needed" value={serviceNeeded} />
      <input type="hidden" name="Book Title" value={bookTitle.trim() || 'Not provided'} />
      <input type="hidden" name="Word Count" value={wordCount.trim() || 'Not provided'} />
      <input type="hidden" name="message" value={message.trim()} />
    </form>
    </>
  );
}
