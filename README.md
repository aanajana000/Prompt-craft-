# PromptCraft — Professional AI Prompt Studio

**Create Better Prompts. Get Better Results.**  
Free, full-stack, template-based AI Prompt Studio built with React, TypeScript, Tailwind CSS, Express, Firebase Authentication (Google Sign-In only), and Cloud Firestore.

## Key Capabilities

- **Deterministic Prompt Generation Engine** across 10 categories (Image, Video, Coding, Writing, Business, Game Dev, Audio, Education, AI Agents, Custom) and 75+ subcategories.
- **Guest Mode + Safe Cloud Migration**: Use public generators, templates, quality checklists, variations, and TXT/Markdown/JSON export without an account. Sign in with Google anytime to validate and import local drafts into Firestore without duplicates.
- **Google-Only Authentication**: Powered by Firebase Authentication (`signInWithPopup`) with automatic user profile creation and server-side ID token verification (`/api/auth/verify`).
- **Cloud Workspace**: Saved prompts, color-coded folders, prompt history, favorites, personal JSON export, and full account data deletion.
- **RBAC Admin Panel**: Manage users, categories, subcategories, templates (with version rollback), dynamic form fields (with conditional visibility), analytics, admin roles, site settings, and immutable audit logs.

## Local Development

```bash
npm install
cp .env.example .env
npm run dev
```

The server listens on `http://localhost:3000` (Express API under `/api/*` + Vite dev middleware).

## Verification & Testing

```bash
npm run lint          # TypeScript type checking
npx eslint firestore.rules  # Firestore security rules audit
npm run build         # Production Vite bundle
```

For Firestore rules unit testing against the Firebase Emulator Suite, refer to `security_spec.md` and `firestore.rules.test.ts`.

## Deployment Guide

### 1. GitHub
Commit all source files excluding `.env` and `dist/`. Never commit private service account keys or credentials.

### 2. Firebase Configuration
1. Enable **Authentication → Sign-in method → Google** and add your production domain to **Authorized domains**.
2. Deploy `firestore.rules` and `firestore.indexes.json` via Firebase CLI (`firebase deploy --only firestore:rules,firestore:indexes`).
3. Optional: Enable **Firebase App Check** (reCAPTCHA v3) and set `VITE_FIREBASE_APP_CHECK_SITE_KEY`.
4. First-run catalog seeding: Sign in as the bootstrapped admin account, visit `/admin`, and click **Seed / Sync Starter Catalog**.

### 3. Vercel / Node Hosting
1. Connect your GitHub repository.
2. Build Command: `npm run build`.
3. Configure environment variables matching `.env.example` (`PORT`, `APP_URL`, `ADMIN_BOOTSTRAP_EMAIL`, optional `VITE_FIREBASE_APP_CHECK_SITE_KEY`).
4. For Node hosting (Cloud Run / Railway / Render), run `NODE_ENV=production npm run start` (or `npx tsx server.ts`).
