# Prompt to paste into Google AI (Gemini / AI Studio)
Attach the whole unzipped project (index.html, assets/, netlify/functions/contact.js, netlify.toml) or paste index.html and contact.js below this prompt.

---

You are a senior front-end and Netlify developer. I am attaching my finished website "Flaky Reads" (author services: beta reading, ghostwriting, editing). It is one static index.html with hash pages (#home, #about, #services, #process, #portfolio, #testimonials, #contact, #privacy, #terms), plus a Netlify Function at netlify/functions/contact.js. I am moving it to a NEW Netlify site. Make the changes below. Do NOT redesign or rebuild the site. Keep the deep-blue/champagne-gold branding, fonts, animations, portfolio, testimonials, services and light/dark toggle exactly as they are. Return full, copy-paste-ready files and tell me which files changed.

## 1. Social links: only TikTok
- In CONFIG.social keep ONLY TikTok. Remove Instagram, X, Facebook, LinkedIn everywhere (footer, contact page, any other mention).
- Use my real TikTok address in `url` (I will give it as: [PASTE YOUR TIKTOK URL HERE]). If it is empty, leave the label as plain text. Do not invent a URL.

## 2. Fix the contact form (it is not submitting)
Form fields stay exactly: Full name, Email address, Book title (optional), Service needed, Message.
Find why it does not submit and fix it. Likely causes to check and explain to me:
 a) The form posts to `/.netlify/functions/contact`, but the function was not deployed (check netlify.toml, folder path netlify/functions/contact.js, and that the site was deployed with functions, not just dragged as a static folder).
 b) Environment variable RESEND_API_KEY is missing in the new Netlify site (the function returns "not configured yet").
 c) Resend only sends to the account owner until a domain is verified, so the Resend account must be created with flakyreader94@gmail.com.
Requirements:
- Every inquiry is emailed to flakyreader94@gmail.com via the Resend API from the Netlify Function (server side). Reply-To = the visitor's email.
- Success message only after the function returns `{ "success": true }` (which it does only after Resend accepts the email). On failure show a clear error plus a `mailto:flakyreader94@gmail.com` fallback.
- Button shows "SENDING…" and is disabled while sending; no double submits.
- Spam protection: hidden honeypot field `_honey`, minimum 4 seconds on the page, server-side validation and length limits.
- No API keys in front-end code. Keys live in Netlify environment variables: RESEND_API_KEY (required), CONTACT_TO, CONTACT_FROM (optional).
- Keep flakyreader94@gmail.com visible and clickable (`mailto:`) on the contact page. No WhatsApp anywhere.
- Also, as a backup so nothing is lost: save every submission to Firestore (see section 3) when the user is signed in, but never block the email if that fails.

## 3. User accounts and dashboard
Add sign-in using **Firebase Authentication** (free, works on static sites, supports Google). Do not use Netlify Identity (deprecated).
- A "Sign in" button in the header (and mobile menu) opens a clean sign-in page/panel (new hash route `#login`) with the text: **"Sign in with email or continue with Google"**.
  - Button 1: "Continue with Google" (`signInWithPopup` with `GoogleAuthProvider`).
  - Below it, an email + password form with tabs "Sign in" and "Create account", plus "Forgot password?" (`sendPasswordResetEmail`).
  - Friendly error messages (wrong password, email already used, popup closed, weak password).
- After sign-in, the header shows the user's name/initial with a menu: Dashboard, Sign out.
- New route `#dashboard` (only for signed-in users; otherwise redirect to `#login`):
  - Welcome message with the user's name or email.
  - "My inquiries": a list of the inquiries this user submitted from the contact form (date, service, book title, message, status "Received"), read from Firestore collection `inquiries` filtered by `uid`.
  - A "Send a new inquiry" button that goes to `#contact`. When signed in, pre-fill name and email in the contact form.
  - "Sign out" button.
  - Empty state when there are no inquiries yet. Do NOT invent sample inquiries, reviews, names or numbers.
- Use the Firebase modular web SDK from `https://www.gstatic.com/firebasejs/10.12.2/` via `<script type="module">`. The Firebase web config object (apiKey, authDomain, projectId, appId) is public by design, so it may sit in the page. Put it in one `FIREBASE_CONFIG` constant with placeholders and clearly tell me where to paste my values. Never use any admin/private key in the browser.
- Firestore security rules to include in your answer:
```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /inquiries/{id} {
      allow create: if request.auth != null && request.resource.data.uid == request.auth.uid;
      allow read: if request.auth != null && resource.data.uid == request.auth.uid;
      allow update, delete: if false;
    }
  }
}
```
- Contact form stays usable WITHOUT an account (visitors can still send an inquiry). Signing in is optional and only adds the dashboard history.
- Routing note: this site uses plain hash routes (`#name`). Keep that. Add `login` and `dashboard` to the page list and TITLES, and keep the existing mobile menu, dropdown and animations working.

## 4. Setup instructions for me (step by step, beginner friendly)
Give me exact clicks for:
1. Creating the Firebase project, enabling Email/Password and Google sign-in, adding my new Netlify domain under Authentication > Settings > Authorized domains, creating Firestore, pasting the rules above, and copying the web config.
2. Creating the Resend account with flakyreader94@gmail.com and the API key.
3. Deploying to the new Netlify site with functions (`npx netlify deploy --prod` or Git), and adding the environment variables.
4. Sending one real test inquiry and checking it arrives in flakyreader94@gmail.com (and spam), and that Reply goes to the sender.

## 5. Rules
- Do not invent testimonials, client names, prices, qualifications or results.
- Never expose secrets in front-end code.
- Do not say the form or login works until you have explained how I test it and I have confirmed it.
- Test the logic you can (validation, honeypot, function responses with a mocked email API) and show me the results.
