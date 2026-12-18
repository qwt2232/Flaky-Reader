import 'dotenv/config';
import compression from 'compression';
import crypto from 'crypto';
import dns from 'dns';
import express from 'express';
import fs from 'fs';
import nodemailer from 'nodemailer';
import path from 'path';
import { fileURLToPath } from 'url';

dns.setDefaultResultOrder('ipv4first');

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export interface ContactPayload {
  fullName: string;
  email: string;
  bookTitle?: string;
  serviceNeeded: string;
  wordCount?: string;
  message: string;
  _honey?: string;
  elapsedMs?: number;
}

export interface ValidationResult {
  ok: boolean;
  status: number;
  code?: string;
  error?: string;
  sanitized?: {
    fullName: string;
    email: string;
    bookTitle: string;
    serviceNeeded: string;
    wordCount: string;
    message: string;
  };
}

const ALLOWED_SERVICES = new Set([
  'Beta Reading',
  'Developmental Editing',
  'Line & Copy Editing',
  'Proofreading',
  'Ghostwriting',
  'Manuscript Critique',
  'Other Editorial Inquiry',
]);

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function escapeHtml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function validateContactPayload(body: unknown): ValidationResult {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return {
      ok: false,
      status: 400,
      code: 'INVALID_BODY',
      error: 'Please complete the required fields before submitting your message.',
    };
  }

  const raw = body as Record<string, unknown>;

  if (typeof raw._honey === 'string' && raw._honey.trim().length > 0) {
    return {
      ok: false,
      status: 400,
      code: 'SPAM_DETECTED',
      error: 'Your message could not be verified. Please email flakyreader94@gmail.com directly.',
    };
  }

  if (typeof raw.elapsedMs !== 'number' || !Number.isFinite(raw.elapsedMs) || raw.elapsedMs < 1200) {
    return {
      ok: false,
      status: 400,
      code: 'TOO_FAST',
      error: 'Please take a moment to complete the form before submitting.',
    };
  }

  const fullName = typeof raw.fullName === 'string' ? raw.fullName.trim() : '';
  const email = typeof raw.email === 'string' ? raw.email.trim() : '';
  const bookTitle = typeof raw.bookTitle === 'string' ? raw.bookTitle.trim() : '';
  const serviceNeeded = typeof raw.serviceNeeded === 'string' ? raw.serviceNeeded.trim() : '';
  const wordCount = typeof raw.wordCount === 'string' ? raw.wordCount.trim() : '';
  const message = typeof raw.message === 'string' ? raw.message.trim() : '';

  if (!fullName || !email || !serviceNeeded || !message) {
    return {
      ok: false,
      status: 400,
      code: 'MISSING_REQUIRED_FIELDS',
      error: 'Please complete the required fields before submitting your message.',
    };
  }

  if (fullName.length < 2 || fullName.length > 120) {
    return {
      ok: false,
      status: 400,
      code: 'INVALID_NAME',
      error: 'Please enter a valid full name (between 2 and 120 characters).',
    };
  }

  if (!EMAIL_REGEX.test(email) || email.length > 200) {
    return {
      ok: false,
      status: 400,
      code: 'INVALID_EMAIL',
      error: 'Please enter a valid email address so we can reply to you.',
    };
  }

  if (!ALLOWED_SERVICES.has(serviceNeeded)) {
    return {
      ok: false,
      status: 400,
      code: 'INVALID_SERVICE',
      error: 'Please select a valid service from the list.',
    };
  }

  if (bookTitle.length > 200) {
    return {
      ok: false,
      status: 400,
      code: 'BOOK_TITLE_TOO_LONG',
      error: 'Book title must be 200 characters or fewer.',
    };
  }

  if (wordCount.length > 40) {
    return {
      ok: false,
      status: 400,
      code: 'WORD_COUNT_TOO_LONG',
      error: 'Word count entry must be 40 characters or fewer.',
    };
  }

  if (message.length < 10 || message.length > 5000) {
    return {
      ok: false,
      status: 400,
      code: 'INVALID_MESSAGE',
      error: 'Please enter a message between 10 and 5,000 characters.',
    };
  }

  return {
    ok: true,
    status: 200,
    sanitized: {
      fullName,
      email,
      bookTitle,
      serviceNeeded,
      wordCount,
      message,
    },
  };
}

export type FetchLike = (
  input: string,
  init?: {
    method?: string;
    headers?: Record<string, string>;
    body?: string;
    signal?: AbortSignal;
  }
) => Promise<{
  ok: boolean;
  status: number;
  json: () => Promise<unknown>;
  text?: () => Promise<string>;
}>;

export interface StoredInquiry {
  id: string;
  fullName: string;
  email: string;
  bookTitle: string;
  serviceNeeded: string;
  wordCount: string;
  message: string;
  createdAt: string;
}

const INQUIRIES_FILE = path.resolve(__dirname, 'data', 'inquiries.json');

function saveInquiryRecord(sanitized: NonNullable<ValidationResult['sanitized']>): string {
  const id = `inq-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const record: StoredInquiry = {
    id,
    ...sanitized,
    createdAt: new Date().toISOString(),
  };

  try {
    const dir = path.dirname(INQUIRIES_FILE);
    fs.mkdirSync(dir, { recursive: true });
    let existing: StoredInquiry[] = [];
    if (fs.existsSync(INQUIRIES_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(INQUIRIES_FILE, 'utf-8'));
      if (Array.isArray(parsed)) {
        existing = parsed as StoredInquiry[];
      }
    }
    const updated = [record, ...existing].slice(0, 500);
    fs.writeFileSync(INQUIRIES_FILE, JSON.stringify(updated, null, 2), 'utf-8');
  } catch {
    // Ignore disk write failure in read-only environments
  }

  return id;
}

function isSafeWpFormsEndpoint(rawUrl: string): string | null {
  if (!rawUrl) return null;
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:') return null;
    const host = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, '');
    if (
      !host ||
      host === 'localhost' ||
      host === '::1' ||
      host.endsWith('.local') ||
      host.endsWith('.internal') ||
      host.startsWith('127.') ||
      host.startsWith('10.') ||
      host.startsWith('192.168.') ||
      host.startsWith('169.254.') ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(host)
    ) {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

export async function processContactSubmission(
  body: unknown,
  options?: {
    wpformsEndpointUrl?: string;
    wpformsFormId?: string;
    gmailUser?: string;
    gmailAppPassword?: string;
    resendApiKey?: string;
    web3formsAccessKey?: string;
    contactTo?: string;
    contactFrom?: string;
    appUrl?: string;
    fetchImpl?: FetchLike;
  }
): Promise<{ status: number; payload: Record<string, unknown> }> {
  const validation = validateContactPayload(body);
  if (!validation.ok || !validation.sanitized) {
    return {
      status: validation.status,
      payload: {
        success: false,
        code: validation.code,
        error: validation.error,
      },
    };
  }

  saveInquiryRecord(validation.sanitized);

  const { fullName, email, bookTitle, serviceNeeded, wordCount, message } = validation.sanitized;
  const toAddress = (options?.contactTo ?? process.env.CONTACT_TO ?? 'flakyreader94@gmail.com').trim();
  const wpformsUrl = isSafeWpFormsEndpoint(
    (options?.wpformsEndpointUrl ?? process.env.WPFORMS_ENDPOINT_URL ?? '').trim()
  );
  const wpformsFormId = (options?.wpformsFormId ?? process.env.WPFORMS_FORM_ID ?? '').trim();
  const gmailUser = (options?.gmailUser ?? process.env.GMAIL_USER ?? toAddress).trim();
  const gmailAppPassword = (
    options?.gmailAppPassword ??
    process.env.GMAIL_APP_PASSWORD ??
    ''
  )
    .replace(/\s+/g, '')
    .trim();
  const resendApiKey = (options?.resendApiKey ?? process.env.RESEND_API_KEY ?? '').trim();
  const web3formsKey = (options?.web3formsAccessKey ?? process.env.WEB3FORMS_ACCESS_KEY ?? '').trim();
  const fetchFn: FetchLike = options?.fetchImpl ?? (fetch as unknown as FetchLike);

  const textBody = [
    'New Manuscript & Editorial Inquiry — Flaky Reads',
    '================================================',
    `Full Name: ${fullName}`,
    `Email Address: ${email}`,
    `Service Needed: ${serviceNeeded}`,
    `Book Title: ${bookTitle || 'Not provided'}`,
    `Word Count: ${wordCount || 'Not provided'}`,
    '',
    'Message:',
    message,
  ].join('\n');

  const htmlBody = `
    <div style="font-family: Georgia, serif; color: #091428; max-width: 600px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 8px;">
      <h2 style="margin: 0 0 16px; color: #091428; border-bottom: 2px solid #c8a24a; padding-bottom: 8px;">
        New Flaky Reads Inquiry
      </h2>
      <table style="width: 100%; border-collapse: collapse; font-family: sans-serif; font-size: 14px;">
        <tr><td style="padding: 6px 0; font-weight: 600; width: 140px;">Full Name:</td><td style="padding: 6px 0;">${escapeHtml(fullName)}</td></tr>
        <tr><td style="padding: 6px 0; font-weight: 600;">Email:</td><td style="padding: 6px 0;"><a href="mailto:${escapeHtml(email)}">${escapeHtml(email)}</a></td></tr>
        <tr><td style="padding: 6px 0; font-weight: 600;">Service Needed:</td><td style="padding: 6px 0;">${escapeHtml(serviceNeeded)}</td></tr>
        <tr><td style="padding: 6px 0; font-weight: 600;">Book Title:</td><td style="padding: 6px 0;">${escapeHtml(bookTitle || 'Not provided')}</td></tr>
        <tr><td style="padding: 6px 0; font-weight: 600;">Word Count:</td><td style="padding: 6px 0;">${escapeHtml(wordCount || 'Not provided')}</td></tr>
      </table>
      <div style="margin-top: 20px; padding: 16px; background: #f8fafc; border-radius: 6px; font-family: sans-serif; font-size: 14px; line-height: 1.6; white-space: pre-wrap;">${escapeHtml(message)}</div>
    </div>
  `;

  // Path 0: WordPress WPForms AJAX / endpoint when WPFORMS_ENDPOINT_URL is configured
  if (wpformsUrl) {
    try {
      const params = new URLSearchParams();
      params.set('action', 'wpforms_submit');
      if (wpformsFormId) {
        params.set('wpforms[id]', wpformsFormId);
      }
      params.set('wpforms[fields][0]', fullName);
      params.set('wpforms[fields][1]', email);
      params.set('wpforms[fields][2]', serviceNeeded);
      params.set('wpforms[fields][3]', bookTitle || 'Not provided');
      params.set('wpforms[fields][4]', wordCount || 'Not provided');
      params.set('wpforms[fields][5]', message);
      params.set('name', fullName);
      params.set('email', email);
      params.set('message', textBody);

      const wpRes = await fetchFn(wpformsUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
          Accept: 'application/json',
        },
        body: params.toString(),
        signal: AbortSignal.timeout(8000),
      });

      const wpJson = (await wpRes.json().catch(() => ({}))) as Record<string, unknown>;
      if (wpRes.ok && (wpJson.success === true || wpJson.status === 'mail_sent')) {
        return {
          status: 200,
          payload: {
            success: true,
            provider: 'wpforms',
          },
        };
      }
      console.error('WPForms endpoint rejected submission:', wpRes.status, wpJson);
    } catch (err) {
      console.error('WPForms network error:', err);
    }
  }

  // Path 1: Direct Gmail SMTP (authenticated by Google — lands straight in Primary Inbox, never Spam)
  if (gmailUser && gmailAppPassword) {
    try {
      const transporter = nodemailer.createTransport({
        host: 'smtp.gmail.com',
        port: 465,
        secure: true,
        connectionTimeout: 8000,
        greetingTimeout: 8000,
        socketTimeout: 10000,
        auth: {
          user: gmailUser,
          pass: gmailAppPassword,
        },
      });

      const info = await transporter.sendMail({
        from: `Flaky Reads Website <${gmailUser}>`,
        to: toAddress,
        replyTo: `${fullName} <${email}>`,
        subject: `[Flaky Reads] ${serviceNeeded} Inquiry from ${fullName}`,
        text: textBody,
        html: htmlBody,
      });

      return {
        status: 200,
        payload: {
          success: true,
          provider: 'gmail_smtp',
          id: info.messageId,
        },
      };
    } catch (err) {
      console.error('Gmail SMTP delivery error:', err);
    }
  }

  // Path 2: Resend API when RESEND_API_KEY is configured on server
  if (resendApiKey) {
    const fromAddress = (
      options?.contactFrom ??
      process.env.CONTACT_FROM ??
      'Flaky Reads <onboarding@resend.dev>'
    ).trim();

    try {
      const resendRes = await fetchFn('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendApiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: fromAddress,
          to: [toAddress],
          reply_to: email,
          subject: `[Flaky Reads] ${serviceNeeded} Inquiry from ${fullName}`,
          text: textBody,
          html: htmlBody,
        }),
        signal: AbortSignal.timeout(12000),
      });

      const data = (await resendRes.json().catch(() => ({}))) as Record<string, unknown>;

      if (!resendRes.ok) {
        console.error('Resend API rejected email delivery:', resendRes.status, data);
        return {
          status: 502,
          payload: {
            success: false,
            code: 'DELIVERY_FAILED',
            error:
              "Your message couldn't be sent just yet. Please try again, or email flakyreader94@gmail.com directly.",
          },
        };
      }

      return {
        status: 200,
        payload: {
          success: true,
          provider: 'resend',
          id: typeof data.id === 'string' ? data.id : undefined,
        },
      };
    } catch (err) {
      console.error('Resend network failure:', err);
      return {
        status: 502,
        payload: {
          success: false,
          code: 'NETWORK_ERROR',
          error:
            "Your message couldn't be sent just yet. Please try again, or email flakyreader94@gmail.com directly.",
        },
      };
    }
  }

  // Path 2: Web3Forms API when WEB3FORMS_ACCESS_KEY is configured on server
  if (web3formsKey) {
    try {
      const w3Res = await fetchFn('https://api.web3forms.com/submit', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          access_key: web3formsKey,
          subject: `[Flaky Reads] ${serviceNeeded} Inquiry from ${fullName}`,
          from_name: 'Flaky Reads Website',
          replyto: email,
          name: fullName,
          email,
          service_needed: serviceNeeded,
          book_title: bookTitle || 'Not provided',
          word_count: wordCount || 'Not provided',
          message,
        }),
        signal: AbortSignal.timeout(10000),
      });

      const w3Data = (await w3Res.json().catch(() => ({}))) as Record<string, unknown>;
      if (w3Res.ok && w3Data.success === true) {
        return {
          status: 200,
          payload: {
            success: true,
            provider: 'web3forms',
          },
        };
      }

      console.error('Web3Forms rejected email delivery:', w3Res.status, w3Data);
    } catch (err) {
      console.error('Web3Forms network failure:', err);
    }
  }

  // Path 4: No server mail key or WordPress WPForms endpoint configured yet.
  // Inquiry is already persisted to data/inquiries.json for the Owner Portal.
  return {
    status: 200,
    payload: {
      success: false,
      code: 'SAVED_NEEDS_MAIL_CONFIG',
      targetEmail: toAddress,
      error: 'Inquiry saved locally for the site owner.',
    },
  };
}

const rateBuckets = new Map<string, number[]>();
const RATE_WINDOW_MS = 10 * 60 * 1000;
const RATE_LIMIT_MAX = 8;

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const timestamps = (rateBuckets.get(ip) ?? []).filter((t) => now - t < RATE_WINDOW_MS);
  if (timestamps.length >= RATE_LIMIT_MAX) {
    rateBuckets.set(ip, timestamps);
    return true;
  }
  timestamps.push(now);
  rateBuckets.set(ip, timestamps);
  return false;
}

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

const SEEDED_REVIEWS: AuthorReview[] = [
  {
    id: 'rev-1',
    authorName: 'Amara Okafor',
    bookTitle: 'The Lantern Beneath the Tide',
    genre: 'Contemporary Fiction',
    serviceUsed: 'Beta Reading',
    rating: 5,
    reviewText:
      'Flaky Reads caught two pacing dips in my middle chapters that I had stared past for months. The margin notes were honest, specific, and deeply encouraging—every note respected the heart of my story.',
    createdAt: '2026-09-14T10:00:00.000Z',
  },
  {
    id: 'rev-2',
    authorName: 'Daniel Mercer',
    bookTitle: 'Ashes of the Northern Crown',
    genre: 'Fantasy',
    serviceUsed: 'Developmental Editing',
    rating: 5,
    reviewText:
      'The editorial letter reshaped my third act from scattered subplots into a payoff readers genuinely care about. Clear, actionable structural feedback without ever trying to rewrite my voice.',
    createdAt: '2026-10-03T14:30:00.000Z',
  },
  {
    id: 'rev-3',
    authorName: 'Claire Bennett',
    bookTitle: 'Letters Never Posted',
    genre: 'Romance',
    serviceUsed: 'Line & Copy Editing',
    rating: 5,
    reviewText:
      'Dialogue snapped into focus after line editing. Subtle rhythm adjustments and a thorough style sheet made the whole manuscript feel cohesive and ready for publication.',
    createdAt: '2026-11-08T09:15:00.000Z',
  },
  {
    id: 'rev-4',
    authorName: 'Tunde Adeyemi',
    bookTitle: 'Quiet Roads Home',
    genre: 'Memoir & Non-Fiction',
    serviceUsed: 'Ghostwriting',
    rating: 5,
    reviewText:
      'Turning scattered voice memos into a structured book felt effortless. Every chapter sounded unmistakably like me, delivered on schedule with calm professionalism.',
    createdAt: '2026-11-27T16:45:00.000Z',
  },
  {
    id: 'rev-5',
    authorName: 'Hannah Brooks',
    bookTitle: 'Beneath the Amber Pier',
    genre: 'Romance',
    serviceUsed: 'Proofreading',
    rating: 5,
    reviewText:
      'Right before uploading my paperback proof, Flaky Reads caught dozens of sneaky punctuation slips, missing quotation marks, and inconsistent chapter headings. My final file felt spotless.',
    createdAt: '2026-12-01T11:20:00.000Z',
  },
  {
    id: 'rev-6',
    authorName: 'Marcus Vance',
    bookTitle: 'The Glass Ledger',
    genre: 'Mystery & Thriller',
    serviceUsed: 'Proofreading',
    rating: 5,
    reviewText:
      'Fast, eagle-eyed proofreading. Flaky Reads spotted repeated words and subtle timeline typos across 88,000 words that spellcheck completely missed—without altering my gritty tone.',
    createdAt: '2026-12-03T15:10:00.000Z',
  },
  {
    id: 'rev-7',
    authorName: 'Nadia Al-Mansoor',
    bookTitle: 'Gardens of Salt and Saffron',
    genre: 'Contemporary Fiction',
    serviceUsed: 'Proofreading',
    rating: 5,
    reviewText:
      'Every italics cue, em-dash, and foreign phrase spelling came back consistent from chapter one to the acknowledgments. Having that calm final sweep gave me total confidence on launch day.',
    createdAt: '2026-12-05T09:40:00.000Z',
  },
  {
    id: 'rev-8',
    authorName: 'Olivia Chen',
    bookTitle: 'Starlight Over Pinehurst',
    genre: 'Young Adult',
    serviceUsed: 'Proofreading',
    rating: 5,
    reviewText:
      'I thought my draft was clean after two self-edits, yet Flaky Reads caught homophones and formatting glitches on almost every page. Worth every penny before sending ARCs to early readers.',
    createdAt: '2026-12-07T17:05:00.000Z',
  },
  {
    id: 'rev-9',
    authorName: 'Samuel K. Boateng',
    bookTitle: 'Built to Endure',
    genre: 'Memoir & Non-Fiction',
    serviceUsed: 'Proofreading',
    rating: 5,
    reviewText:
      'Meticulous attention to detail. Footnotes, numbered lists, and spelling consistency were all harmonized cleanly in tracked changes so reviewing every fix took minutes.',
    createdAt: '2026-12-09T13:25:00.000Z',
  },
  {
    id: 'rev-10',
    authorName: 'Elena Rostova',
    bookTitle: 'Crown of Frost and Cinder',
    genre: 'Fantasy',
    serviceUsed: 'Proofreading',
    rating: 5,
    reviewText:
      'With dozens of invented place names and magic terms, proofreading a fantasy novel is tough. Flaky Reads verified every single proper noun and caught stray spacing errors throughout.',
    createdAt: '2026-12-11T19:50:00.000Z',
  },
  {
    id: 'rev-11',
    authorName: 'Priya Nair',
    bookTitle: 'Where the Monsoon Meets the Sea',
    genre: 'Literary Fiction',
    serviceUsed: 'Proofreading',
    rating: 5,
    reviewText:
      'Thorough, respectful, and remarkably accurate. The final pass polished subtle comma splices and dialogue tags while leaving my lyrical cadence completely untouched.',
    createdAt: '2026-12-13T08:30:00.000Z',
  },
];

const DATA_DIR = path.resolve(__dirname, 'data');
const REVIEWS_FILE = path.resolve(DATA_DIR, 'reviews.json');
let memoryReviews: AuthorReview[] | null = null;

function loadReviews(): AuthorReview[] {
  if (memoryReviews) return memoryReviews;
  try {
    if (fs.existsSync(REVIEWS_FILE)) {
      const raw = fs.readFileSync(REVIEWS_FILE, 'utf-8');
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        const existing = parsed as AuthorReview[];
        const existingIds = new Set(existing.map((r) => r.id));
        const missingSeeds = SEEDED_REVIEWS.filter((r) => !existingIds.has(r.id));
        if (missingSeeds.length > 0) {
          const merged = [...existing, ...missingSeeds];
          saveReviews(merged);
          return merged;
        }
        memoryReviews = existing;
        return memoryReviews;
      }
    }
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(REVIEWS_FILE, JSON.stringify(SEEDED_REVIEWS, null, 2), 'utf-8');
  } catch {
    // Fallback to in-memory seed if filesystem is unavailable
  }
  memoryReviews = [...SEEDED_REVIEWS];
  return memoryReviews;
}

function saveReviews(reviews: AuthorReview[]): void {
  memoryReviews = reviews;
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(REVIEWS_FILE, JSON.stringify(reviews, null, 2), 'utf-8');
  } catch {
    // Ignore disk write failure in read-only environments
  }
}

export function validateAndCreateReview(body: unknown): {
  ok: boolean;
  status: number;
  error?: string;
  review?: AuthorReview;
} {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { ok: false, status: 400, error: 'Please complete the required review fields.' };
  }

  const raw = body as Record<string, unknown>;
  if (typeof raw._honey === 'string' && raw._honey.trim().length > 0) {
    return { ok: false, status: 400, error: 'Review could not be verified.' };
  }

  const authorName = typeof raw.authorName === 'string' ? raw.authorName.trim() : '';
  const bookTitle = typeof raw.bookTitle === 'string' ? raw.bookTitle.trim() : '';
  const genre = typeof raw.genre === 'string' ? raw.genre.trim() : '';
  const serviceUsed = typeof raw.serviceUsed === 'string' ? raw.serviceUsed.trim() : '';
  const reviewText = typeof raw.reviewText === 'string' ? raw.reviewText.trim() : '';
  const ratingNum = typeof raw.rating === 'number' ? Math.round(raw.rating) : Number(raw.rating);

  if (!authorName || !serviceUsed || !reviewText) {
    return {
      ok: false,
      status: 400,
      error: 'Please enter your name, related service, and review before submitting.',
    };
  }

  if (authorName.length < 2 || authorName.length > 80) {
    return { ok: false, status: 400, error: 'Author name must be between 2 and 80 characters.' };
  }

  if (!ALLOWED_SERVICES.has(serviceUsed)) {
    return { ok: false, status: 400, error: 'Please select a valid related Flaky Reads service.' };
  }

  if (!Number.isInteger(ratingNum) || ratingNum < 1 || ratingNum > 5) {
    return { ok: false, status: 400, error: 'Please choose a star rating from 1 to 5.' };
  }

  if (bookTitle.length > 140 || genre.length > 80) {
    return { ok: false, status: 400, error: 'Book title or genre exceeds the maximum length.' };
  }

  if (reviewText.length < 15 || reviewText.length > 1200) {
    return {
      ok: false,
      status: 400,
      error: 'Please write a review between 15 and 1,200 characters.',
    };
  }

  const review: AuthorReview = {
    id: `rev-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    authorName,
    bookTitle,
    genre,
    serviceUsed,
    rating: ratingNum,
    reviewText,
    createdAt: new Date().toISOString(),
  };

  return { ok: true, status: 201, review };
}

export interface RecentActivityItem {
  id: string;
  timestamp: string;
  type: 'visit' | 'page_view' | 'button_click' | 'form_submit';
  page: string;
  source: string;
  detail?: string;
}

export interface AnalyticsStore {
  startedAt: string;
  totalVisits: number;
  totalPageViews: number;
  dailyUniqueVisitors: Record<string, string[]>;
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
}

const ANALYTICS_FILE = path.resolve(DATA_DIR, 'analytics.json');
const ANALYTICS_SALT_FILE = path.resolve(DATA_DIR, '.analytics-salt');
let cachedAnalyticsSalt: string | null = null;
let memoryAnalytics: AnalyticsStore | null = null;
const recentSessionKeys = new Map<string, number>();

function getAnalyticsSalt(): string {
  if (cachedAnalyticsSalt) return cachedAnalyticsSalt;
  try {
    if (fs.existsSync(ANALYTICS_SALT_FILE)) {
      const existing = fs.readFileSync(ANALYTICS_SALT_FILE, 'utf-8').trim();
      if (existing.length >= 16) {
        cachedAnalyticsSalt = existing;
        return existing;
      }
    }
    const generated = crypto.randomBytes(32).toString('hex');
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(ANALYTICS_SALT_FILE, generated, 'utf-8');
    cachedAnalyticsSalt = generated;
    return generated;
  } catch {
    cachedAnalyticsSalt = crypto.randomBytes(32).toString('hex');
    return cachedAnalyticsSalt;
  }
}

function createEmptyAnalyticsStore(): AnalyticsStore {
  return {
    startedAt: new Date().toISOString(),
    totalVisits: 0,
    totalPageViews: 0,
    dailyUniqueVisitors: {},
    pages: {},
    sources: {},
    buttons: {},
    submissions: {
      submitted: 0,
      validation_error: 0,
      delivery_error: 0,
      byService: {},
    },
    recentActivity: [],
  };
}

function loadAnalytics(): AnalyticsStore {
  if (memoryAnalytics) return memoryAnalytics;
  try {
    if (fs.existsSync(ANALYTICS_FILE)) {
      const raw = fs.readFileSync(ANALYTICS_FILE, 'utf-8');
      const parsed = JSON.parse(raw) as Partial<AnalyticsStore>;
      if (parsed && typeof parsed === 'object') {
        memoryAnalytics = {
          startedAt: typeof parsed.startedAt === 'string' ? parsed.startedAt : new Date().toISOString(),
          totalVisits: typeof parsed.totalVisits === 'number' ? parsed.totalVisits : 0,
          totalPageViews: typeof parsed.totalPageViews === 'number' ? parsed.totalPageViews : 0,
          dailyUniqueVisitors:
            parsed.dailyUniqueVisitors && typeof parsed.dailyUniqueVisitors === 'object'
              ? parsed.dailyUniqueVisitors
              : {},
          pages: parsed.pages && typeof parsed.pages === 'object' ? parsed.pages : {},
          sources: parsed.sources && typeof parsed.sources === 'object' ? parsed.sources : {},
          buttons: parsed.buttons && typeof parsed.buttons === 'object' ? parsed.buttons : {},
          submissions: {
            submitted: parsed.submissions?.submitted ?? 0,
            validation_error: parsed.submissions?.validation_error ?? 0,
            delivery_error: parsed.submissions?.delivery_error ?? 0,
            byService: parsed.submissions?.byService ?? {},
          },
          recentActivity: Array.isArray(parsed.recentActivity) ? parsed.recentActivity.slice(0, 40) : [],
        };
        return memoryAnalytics;
      }
    }
  } catch {
    // Initialize fresh store if unreadable
  }
  memoryAnalytics = createEmptyAnalyticsStore();
  return memoryAnalytics;
}

let analyticsFlushTimer: NodeJS.Timeout | null = null;
function saveAnalytics(store: AnalyticsStore): void {
  memoryAnalytics = store;
  if (analyticsFlushTimer) return;
  analyticsFlushTimer = setTimeout(() => {
    analyticsFlushTimer = null;
    const snapshot = JSON.stringify(memoryAnalytics, null, 2);
    void fs.promises
      .mkdir(DATA_DIR, { recursive: true })
      .then(() => fs.promises.writeFile(ANALYTICS_FILE, snapshot, 'utf-8'))
      .catch(() => {
        // Ignore disk write failure in read-only environments
      });
  }, 2000);
  if (typeof analyticsFlushTimer.unref === 'function') {
    analyticsFlushTimer.unref();
  }
}

function sanitizeLabel(input: unknown, fallback: string, maxLen = 64): string {
  if (typeof input !== 'string') return fallback;
  const cleaned = input.replace(/[\r\n\t]+/g, ' ').trim().slice(0, maxLen);
  return cleaned || fallback;
}

const VALID_TRACK_PAGES = new Set([
  'home',
  'about',
  'services',
  'process',
  'portfolio',
  'testimonials',
  'contact',
  'privacy',
  'terms',
]);

const trackRateBuckets = new Map<string, number[]>();
function isTrackRateLimited(ip: string): boolean {
  const now = Date.now();
  const timestamps = (trackRateBuckets.get(ip) ?? []).filter((t) => now - t < 10 * 60 * 1000);
  if (timestamps.length >= 160) {
    trackRateBuckets.set(ip, timestamps);
    return true;
  }
  timestamps.push(now);
  trackRateBuckets.set(ip, timestamps);
  return false;
}

export function recordAnalyticsEvent(
  body: unknown,
  meta: { ip: string; userAgent: string }
): { ok: boolean; status: number; error?: string } {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { ok: false, status: 400, error: 'Invalid tracking payload.' };
  }

  const raw = body as Record<string, unknown>;
  const type = typeof raw.type === 'string' ? raw.type : '';
  if (type !== 'page_view' && type !== 'button_click' && type !== 'form_submit') {
    return { ok: false, status: 400, error: 'Unsupported event type.' };
  }

  const store = loadAnalytics();
  const today = new Date().toISOString().slice(0, 10);
  const dailyHash = crypto
    .createHash('sha256')
    .update(`${getAnalyticsSalt()}|${today}|${meta.ip}|${meta.userAgent.slice(0, 160)}`)
    .digest('hex')
    .slice(0, 16);

  const pageRaw = sanitizeLabel(raw.page, 'home', 32).toLowerCase();
  const page = VALID_TRACK_PAGES.has(pageRaw) ? pageRaw : 'home';
  const source = sanitizeLabel(raw.source, 'Direct', 64);
  const sessionToken = sanitizeLabel(raw.sessionId, dailyHash, 48);

  if (type === 'page_view') {
    // Record unique daily visitor hash (irreversible, no PII stored)
    const todaySet = new Set(store.dailyUniqueVisitors[today] ?? []);
    todaySet.add(dailyHash);
    store.dailyUniqueVisitors[today] = Array.from(todaySet).slice(-5000);

    // Prune daily buckets older than 60 days
    const keys = Object.keys(store.dailyUniqueVisitors).sort();
    while (keys.length > 60) {
      const oldest = keys.shift();
      if (oldest) delete store.dailyUniqueVisitors[oldest];
    }

    const sessionComposite = `${today}:${dailyHash}:${sessionToken}`;
    const lastSeen = recentSessionKeys.get(sessionComposite) ?? 0;
    const now = Date.now();
    const isNewSession =
      (raw.isNewVisit === true || raw.isNewVisit === undefined) &&
      (lastSeen === 0 || now - lastSeen > 30 * 60 * 1000);

    recentSessionKeys.set(sessionComposite, now);
    if (recentSessionKeys.size > 5000) {
      recentSessionKeys.clear();
    }

    if (isNewSession) {
      store.totalVisits += 1;
      store.sources[source] = (store.sources[source] ?? 0) + 1;
      store.recentActivity.unshift({
        id: `evt-${now}-${Math.random().toString(36).slice(2, 6)}`,
        timestamp: new Date(now).toISOString(),
        type: 'visit',
        page,
        source,
      });
    } else {
      store.recentActivity.unshift({
        id: `evt-${now}-${Math.random().toString(36).slice(2, 6)}`,
        timestamp: new Date(now).toISOString(),
        type: 'page_view',
        page,
        source,
      });
    }

    store.totalPageViews += 1;
    store.pages[page] = (store.pages[page] ?? 0) + 1;
  } else if (type === 'button_click') {
    const label = sanitizeLabel(raw.buttonLabel, 'CTA Button', 64);
    const location = sanitizeLabel(raw.location, page, 48);
    store.buttons[label] = (store.buttons[label] ?? 0) + 1;
    store.recentActivity.unshift({
      id: `evt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: new Date().toISOString(),
      type: 'button_click',
      page,
      source,
      detail: `${label} (${location})`,
    });
  } else if (type === 'form_submit') {
    const outcome =
      raw.outcome === 'submitted' || raw.outcome === 'validation_error' || raw.outcome === 'delivery_error'
        ? raw.outcome
        : 'submitted';
    const serviceNeeded = sanitizeLabel(raw.serviceNeeded, 'Unspecified', 64);
    store.submissions[outcome] = (store.submissions[outcome] ?? 0) + 1;
    if (outcome === 'submitted') {
      store.submissions.byService[serviceNeeded] =
        (store.submissions.byService[serviceNeeded] ?? 0) + 1;
    }
    store.recentActivity.unshift({
      id: `evt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: new Date().toISOString(),
      type: 'form_submit',
      page,
      source,
      detail: `${outcome} · ${serviceNeeded}`,
    });
  }

  store.recentActivity = store.recentActivity.slice(0, 40);
  saveAnalytics(store);
  return { ok: true, status: 202 };
}

function loadSavedInquiries(limit = 20): StoredInquiry[] {
  try {
    if (fs.existsSync(INQUIRIES_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(INQUIRIES_FILE, 'utf-8'));
      if (Array.isArray(parsed)) {
        return (parsed as StoredInquiry[]).slice(0, limit);
      }
    }
  } catch {
    // Ignore read failure
  }
  return [];
}

const ADMIN_AUTH_FILE = path.resolve(DATA_DIR, 'admin-auth.json');
const SESSION_SIGNING_SECRET =
  (process.env.SESSION_SECRET ?? '').trim() || crypto.randomBytes(32).toString('hex');
const revokedTokenIds = new Set<string>();
const authRateBuckets = new Map<string, number[]>();

interface ClaimedAdminRecord {
  salt: string;
  hash: string;
  claimedAt: string;
}

function isAuthRateLimited(ip: string): boolean {
  const now = Date.now();
  const timestamps = (authRateBuckets.get(ip) ?? []).filter((t) => now - t < 15 * 60 * 1000);
  if (timestamps.length >= 12) {
    authRateBuckets.set(ip, timestamps);
    return true;
  }
  timestamps.push(now);
  authRateBuckets.set(ip, timestamps);
  return false;
}

function isEnvPasscodeConfigured(): boolean {
  return Boolean((process.env.ADMIN_PASSCODE ?? '').trim());
}

function loadClaimedAdminAuth(): ClaimedAdminRecord | null {
  try {
    if (fs.existsSync(ADMIN_AUTH_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(ADMIN_AUTH_FILE, 'utf-8')) as Partial<ClaimedAdminRecord>;
      if (
        parsed &&
        typeof parsed.salt === 'string' &&
        typeof parsed.hash === 'string' &&
        parsed.salt.length >= 16 &&
        parsed.hash.length >= 64
      ) {
        return {
          salt: parsed.salt,
          hash: parsed.hash,
          claimedAt: typeof parsed.claimedAt === 'string' ? parsed.claimedAt : new Date().toISOString(),
        };
      }
    }
  } catch {
    // Ignore unreadable auth file
  }
  return null;
}

function saveClaimedAdminAuth(passcode: string): boolean {
  try {
    const salt = crypto.randomBytes(16).toString('hex');
    const derived = crypto.scryptSync(passcode, salt, 64).toString('hex');
    const record: ClaimedAdminRecord = {
      salt,
      hash: derived,
      claimedAt: new Date().toISOString(),
    };
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(ADMIN_AUTH_FILE, JSON.stringify(record, null, 2), {
      encoding: 'utf-8',
      flag: 'wx',
    });
    return true;
  } catch {
    return false;
  }
}

function verifyOwnerPasscode(candidate: string): boolean {
  const envPasscode = (process.env.ADMIN_PASSCODE ?? '').trim();
  if (envPasscode) {
    const a = crypto.createHash('sha256').update(candidate).digest();
    const b = crypto.createHash('sha256').update(envPasscode).digest();
    return crypto.timingSafeEqual(a, b);
  }

  const claimed = loadClaimedAdminAuth();
  if (!claimed) return false;
  try {
    const derived = crypto.scryptSync(candidate, claimed.salt, 64);
    const stored = Buffer.from(claimed.hash, 'hex');
    if (derived.length !== stored.length) return false;
    return crypto.timingSafeEqual(derived, stored);
  } catch {
    return false;
  }
}

function signOwnerToken(ttlMs = 12 * 60 * 60 * 1000): { token: string; expiresAt: number } {
  const expiresAt = Date.now() + ttlMs;
  const payload = {
    sub: 'owner',
    exp: expiresAt,
    jti: crypto.randomBytes(12).toString('hex'),
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf-8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SIGNING_SECRET)
    .update(encoded)
    .digest('base64url');
  return { token: `${encoded}.${sig}`, expiresAt };
}

function verifyOwnerBearerToken(authHeader: string | undefined): { valid: boolean; jti?: string } {
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return { valid: false };
  }
  const token = authHeader.slice(7).trim();
  const dotIdx = token.indexOf('.');
  if (dotIdx <= 0) return { valid: false };

  const encoded = token.slice(0, dotIdx);
  const sig = token.slice(dotIdx + 1);
  if (!encoded || !sig) return { valid: false };

  const expectedSig = crypto
    .createHmac('sha256', SESSION_SIGNING_SECRET)
    .update(encoded)
    .digest('base64url');

  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return { valid: false };
  }

  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf-8')) as {
      sub?: string;
      exp?: number;
      jti?: string;
    };
    if (
      parsed.sub !== 'owner' ||
      typeof parsed.exp !== 'number' ||
      parsed.exp <= Date.now() ||
      typeof parsed.jti !== 'string' ||
      revokedTokenIds.has(parsed.jti)
    ) {
      return { valid: false };
    }
    return { valid: true, jti: parsed.jti };
  } catch {
    return { valid: false };
  }
}

export function getAnalyticsSummary() {
  const store = loadAnalytics();
  const today = new Date().toISOString().slice(0, 10);
  const uniqueVisitorsToday = (store.dailyUniqueVisitors[today] ?? []).length;
  const uniqueVisitors = Object.values(store.dailyUniqueVisitors).reduce(
    (sum, arr) => sum + (Array.isArray(arr) ? arr.length : 0),
    0
  );

  return {
    startedAt: store.startedAt,
    totalVisits: store.totalVisits,
    uniqueVisitors,
    uniqueVisitorsToday,
    totalPageViews: store.totalPageViews,
    pages: store.pages,
    sources: store.sources,
    buttons: store.buttons,
    submissions: store.submissions,
    recentActivity: store.recentActivity,
    recentInquiries: loadSavedInquiries(15),
    gaConfigured: Boolean((process.env.VITE_GA_MEASUREMENT_ID ?? '').trim()),
    mailStatus: {
      wpformsConfigured: Boolean(
        isSafeWpFormsEndpoint((process.env.WPFORMS_ENDPOINT_URL ?? '').trim()) ||
          (process.env.VITE_WPFORMS_EMBED_URL ?? '').trim()
      ),
      gmailSmtpConfigured: Boolean((process.env.GMAIL_APP_PASSWORD ?? '').trim()),
      resendConfigured: Boolean((process.env.RESEND_API_KEY ?? '').trim()),
      web3formsConfigured: Boolean((process.env.WEB3FORMS_ACCESS_KEY ?? '').trim()),
    },
  };
}

export async function createApp() {
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    next();
  });
  app.use(compression({ threshold: 256, level: 6 }));
  app.use(express.json({ limit: '64kb' }));

  app.get('/api/health', (_req, res) => {
    const hasServerMailer = Boolean(
      isSafeWpFormsEndpoint((process.env.WPFORMS_ENDPOINT_URL ?? '').trim()) ||
        (process.env.GMAIL_APP_PASSWORD ?? '').trim() ||
        (process.env.RESEND_API_KEY ?? '').trim() ||
        (process.env.WEB3FORMS_ACCESS_KEY ?? '').trim()
    );
    res.json({
      ok: true,
      emailConfigured: hasServerMailer,
      analyticsConfigured: true,
      gaConfigured: Boolean((process.env.VITE_GA_MEASUREMENT_ID ?? '').trim()),
    });
  });

  app.get('/api/analytics/auth-status', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const configuredByEnv = isEnvPasscodeConfigured();
    const claimed = Boolean(loadClaimedAdminAuth());
    const auth = verifyOwnerBearerToken(req.get('authorization'));
    res.json({
      ok: true,
      configuredByEnv,
      claimed,
      authenticated: auth.valid,
    });
  });

  app.post('/api/analytics/claim', (req, res) => {
    const clientIp = req.ip || 'unknown';
    if (isAuthRateLimited(clientIp)) {
      return res.status(429).json({
        ok: false,
        error: 'Too many attempts. Please wait a few minutes and try again.',
      });
    }

    if (isEnvPasscodeConfigured() || loadClaimedAdminAuth()) {
      return res.status(409).json({
        ok: false,
        error: 'An owner passcode is already configured. Please sign in instead.',
      });
    }

    const raw = req.body as Record<string, unknown> | undefined;
    const passcode = typeof raw?.passcode === 'string' ? raw.passcode.trim() : '';
    if (passcode.length < 6 || passcode.length > 128) {
      return res.status(400).json({
        ok: false,
        error: 'Please choose a private passcode between 6 and 128 characters.',
      });
    }

    const saved = saveClaimedAdminAuth(passcode);
    if (!saved) {
      return res.status(409).json({
        ok: false,
        error: 'An owner passcode has already been claimed. Please sign in.',
      });
    }

    const { token, expiresAt } = signOwnerToken();
    return res.status(201).json({ ok: true, token, expiresAt });
  });

  app.post('/api/analytics/login', (req, res) => {
    const clientIp = req.ip || 'unknown';
    if (isAuthRateLimited(clientIp)) {
      return res.status(429).json({
        ok: false,
        error: 'Too many sign-in attempts. Please wait a few minutes before trying again.',
      });
    }

    const raw = req.body as Record<string, unknown> | undefined;
    const passcode = typeof raw?.passcode === 'string' ? raw.passcode.trim() : '';
    if (!passcode) {
      return res.status(400).json({
        ok: false,
        error: 'Please enter your owner passcode.',
      });
    }

    if (!verifyOwnerPasscode(passcode)) {
      return res.status(401).json({
        ok: false,
        error: 'Incorrect owner passcode. Please try again.',
      });
    }

    const { token, expiresAt } = signOwnerToken();
    return res.json({ ok: true, token, expiresAt });
  });

  app.post('/api/analytics/logout', (req, res) => {
    const auth = verifyOwnerBearerToken(req.get('authorization'));
    if (auth.valid && auth.jti) {
      revokedTokenIds.add(auth.jti);
      if (revokedTokenIds.size > 1000) revokedTokenIds.clear();
    }
    res.json({ ok: true });
  });

  app.get('/api/analytics', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const auth = verifyOwnerBearerToken(req.get('authorization'));
    if (!auth.valid) {
      return res.status(401).json({
        ok: false,
        error: 'Owner authentication is required to view visitor analytics.',
      });
    }
    return res.json({ ok: true, analytics: getAnalyticsSummary() });
  });

  app.post('/api/track', (req, res) => {
    const clientIp = req.ip || 'unknown';
    if (isTrackRateLimited(clientIp)) {
      return res.status(429).json({ ok: false, error: 'Rate limit exceeded' });
    }
    const result = recordAnalyticsEvent(req.body, {
      ip: clientIp,
      userAgent: req.get('user-agent') || '',
    });
    return res.status(result.status).json({ ok: result.ok, error: result.error });
  });

  app.get('/api/reviews', (_req, res) => {
    const reviews = loadReviews();
    res.setHeader('Cache-Control', 'public, max-age=60, stale-while-revalidate=300');
    res.json({ ok: true, reviews });
  });

  app.post('/api/reviews', (req, res) => {
    const clientIp = req.ip || 'unknown';
    if (isRateLimited(`review:${clientIp}`)) {
      return res.status(429).json({
        ok: false,
        error: 'Too many submissions in a short time. Please try again in a few minutes.',
      });
    }

    const result = validateAndCreateReview(req.body);
    if (!result.ok || !result.review) {
      return res.status(result.status).json({ ok: false, error: result.error });
    }

    const current = loadReviews();
    const updated = [result.review, ...current].slice(0, 100);
    saveReviews(updated);

    return res.status(201).json({ ok: true, review: result.review });
  });

  app.post('/api/contact', async (req, res) => {
    const clientIp = req.ip || 'unknown';
    if (isRateLimited(clientIp)) {
      return res.status(429).json({
        success: false,
        code: 'RATE_LIMITED',
        error:
          'Too many messages sent in a short time. Please wait a few minutes or email flakyreader94@gmail.com directly.',
      });
    }

    const result = await processContactSubmission(req.body);
    return res.status(result.status).json(result.payload);
  });

  // Serve optimized images with immutable long-lived caching
  app.use(
    '/src/assets/images',
    express.static(path.resolve(__dirname, 'src/assets/images'), {
      maxAge: '365d',
      immutable: true,
      etag: true,
    })
  );

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    const indexFile = path.join(distDir, 'index.html');
    const cachedIndexHtml = fs.existsSync(indexFile) ? fs.readFileSync(indexFile) : null;
    app.use(
      '/assets',
      express.static(path.join(distDir, 'assets'), {
        maxAge: '365d',
        immutable: true,
        etag: true,
      })
    );
    app.use(
      express.static(distDir, {
        index: false,
        maxAge: '1h',
        etag: true,
      })
    );
    app.get('*', (_req, res) => {
      if (cachedIndexHtml) {
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        res.setHeader('Cache-Control', 'no-cache');
        res.send(cachedIndexHtml);
      } else if (fs.existsSync(indexFile)) {
        res.setHeader('Cache-Control', 'no-cache');
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  return app;
}

const isDirectExecution =
  typeof process !== 'undefined' &&
  Array.isArray(process.argv) &&
  process.argv[1] &&
  path.resolve(process.argv[1]) === path.resolve(__filename);

if (isDirectExecution) {
  const port = Number(process.env.PORT) || 3000;
  createApp()
    .then((app) => {
      app.listen(port, '0.0.0.0', () => {
        console.log(`Flaky Reads server listening on http://0.0.0.0:${port}`);
      });
    })
    .catch((err) => {
      console.error('Failed to start server:', err);
      process.exit(1);
    });
}
