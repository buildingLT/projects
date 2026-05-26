# EnKash Lite v1.0

> A mobile-first expense management web app for small Indian teams (5–50 people). Built as a working v1.0 prototype for a PM hiring submission.

---

## Features

- **AI Receipt Scanning** — Upload a photo, Claude extracts merchant/amount/date/category automatically
- **Submit Expenses** — Clean mobile-first flow with category picker and optional notes
- **Manager Approvals** — Inbox with approve/reject and comment support
- **Admin Dashboard** — Recharts spend breakdown, top spenders, month selector
- **My Expenses** — Status filters, rejection comments, one-tap PDF export
- **Role-based views** — Admin, Manager, Employee each see relevant screens
- **Seed data** — 7 team members at Acme Startups, 11 realistic expenses pre-loaded

---

## Running Locally

```bash
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173)

---

## Supabase Setup

Environment variables needed in `.env`:

```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
```

---

## AI Receipt Scanning

Uses Claude claude-sonnet-4-20250514 via direct browser API call. To enable:

1. Get an API key from [console.anthropic.com](https://console.anthropic.com)
2. In the app → Profile → AI Receipt Scanning → paste your key

The key is stored in `localStorage` only — never sent anywhere except the Anthropic API.

---

## Product Hypothesis

This prototype tests whether **the biggest friction in team expense management is the manual data entry**, not the approval workflow. By using AI to auto-extract receipt data (merchant, amount, date, category), we reduce submission time from ~3 minutes to under 30 seconds — which we expect to dramatically increase compliance rates among field employees who currently just email receipts or skip logging altogether.

Secondary hypothesis: a **mobile-first PWA** beats native apps for Indian SMB teams since ~70% of target users are Android-first and won't install dedicated apps for infrequent expense submissions.

---

## Tech Stack

- **Frontend**: React 18 + Tailwind CSS 3 + Vite
- **Backend / DB**: Supabase (PostgreSQL + Row Level Security)
- **AI**: Anthropic Claude API (claude-sonnet-4-20250514) with vision
- **Charts**: Recharts
- **Routing**: React Router v6 (HashRouter for static hosting)

---

*EnKash Lite v1.0 · PM hiring submission · May 2026*
