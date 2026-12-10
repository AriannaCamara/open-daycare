# open-daycare

[![CI](https://github.com/AriannaCamara/open-daycare/actions/workflows/ci.yml/badge.svg?branch=master)](https://github.com/AriannaCamara/open-daycare/actions/workflows/ci.yml)
[![Deploy](https://img.shields.io/badge/deploy-Vercel-000000?logo=vercel&logoColor=white)](https://open-daycare-three.vercel.app)
[![Next.js](https://img.shields.io/badge/Next.js-16-black?logo=next.js&logoColor=white)](https://nextjs.org)
[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-4-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com)
[![Supabase](https://img.shields.io/badge/Supabase-Auth%20%7C%20DB%20%7C%20Storage-3FCF8E?logo=supabase&logoColor=white)](https://supabase.com)
[![Lighthouse](https://img.shields.io/badge/Lighthouse-100%20a11y-4C9F38?logo=lighthouse&logoColor=white)](#-performance--accessibility)
[![License: MIT](https://img.shields.io/badge/license-MIT-yellow.svg)](LICENSE)

**Huellitas** is a daycare management app that shares each child's day with their family in real time. Staff publish moments, photos and announcements from the rooms; parents follow along from a read-only family feed — no account juggling, no group chats.

## 🎮 Live demo

**Try it here: https://open-daycare-three.vercel.app**

No signup needed — the landing page has a **"Ver demo"** button, or log in directly with the demo credentials:

| | |
| --- | --- |
| **Email** | `demo@opendaycare.dev` |
| **Password** | `DemoTest123!` |

The demo account is a **staff** login into a sandbox daycare ("Guardería Demo": 2 rooms, 5 children, seeded posts, photos, reactions and a daily summary). Writes are allowed, so explore freely — the data can be reset at any time.

## 📸 Screenshots

| Landing | Login |
| --- | --- |
| ![Landing page](docs/screenshots/landing.png) | ![Login page](docs/screenshots/login.png) |

| Staff feed | Family feed |
| --- | --- |
| ![Staff feed](docs/screenshots/staff-feed.png) | ![Family feed](docs/screenshots/family-feed.png) |

## 🎬 Demo in action

Staff publishes a moment from the modal → it shows up in the family feed, in real time. The whole product in one clip:

![Demo: staff publishes a moment and the family sees it in their feed](docs/screenshots/demo.gif)

## ✨ Features

### 👩‍🏫 Staff panel (`/staff`)

| Feature | Description |
| --- | --- |
| Feed | Timeline of every post, filtered by room, with type badges (activity, milestone, meal, nap, mood, photo, announcement) |
| Publish posts | Create posts for a whole room or a specific family, with photos, mood and audience |
| Post management | Edit or delete your own posts, like and comment |
| Kids list | Every enrolled child with room assignment and linked parents |
| Child profile | Full profile: personal data, care notes, photos and published moments |
| Announcements | General and room-scoped notices for families |
| Daily summary | End-of-day recap per room (meals, naps, mood, highlights) |
| Account | Staff profile and settings |

### 👨‍👩‍👧 Family panel (`/family`)

| Feature | Description |
| --- | --- |
| Feed | Follow your children's day: posts, photos, likes and comments |
| Child filter | Switch between children or view all of them at once |
| Daily summary | What happened today, summarized for parents |
| My children | Profiles with personal data, care notes and growth info |
| Daycare info | Center details and contact information |
| Publish | Parents can publish their own moments for their children |
| Account | Family profile and settings |

### 🔐 Auth & roles

- Email/password signup with **invitation-based activation** (staff invites parents per child)
- Password recovery by email
- Role-based routing: the proxy redirects `staff` to `/staff` and `parents` to `/family`
- **Row Level Security** on every table: daycare-scoped, plus parent-child visibility for family users

## 🛠 Tech stack

- **Next.js 16** (App Router) + **React 19**, TypeScript `strict`
- **Tailwind CSS v4** (theme in `app/globals.css`, no config file)
- **Supabase** — Auth (cookie sessions via `@supabase/ssr`), Postgres with RLS, Storage (private photo bucket)
- **Resend** for transactional emails (invitations, password recovery)
- Deployed on **Vercel** (push to `master` deploys automatically)

## ⚡ Performance & accessibility

Lighthouse 13.7 (Chrome headless, `performance` + `accessibility` categories), measured on 2026-12-09 under fixed conditions:

| Target | Performance (mobile) | Performance (desktop) | Accessibility |
| --- | --- | --- | --- |
| Production ([vercel.app](https://open-daycare-three.vercel.app)) | 85–98 (varies with network/CPU) | 100 | 95 → 100 after SPEC 43 |
| Local production build | 93–95 | 100 | **100** |

- **WCAG 2.2 AA**: `e2e/a11y.spec.ts` runs axe-core over 6 key screens and fails on any `serious`/`critical` violation.
- Scores fluctuate mainly with Total Blocking Time (network and machine load); LCP ≈ 0.8–1.2 s and CLS = 0 across runs.

## 🚀 Quickstart

```bash
# 1. Install dependencies
npm install

# 2. Create the local env file
cp .env.local.example .env.local   # or fill in the values manually

# 3. Start the dev server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

Required environment variables (`.env.local`): `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `NEXT_PUBLIC_APP_URL`, `RESEND_API_KEY`.

```bash
npm run build      # production build
npm run lint       # ESLint
npx tsc --noEmit   # typecheck
```

## 📚 Documentation

Internal documentation — Supabase MCP/CLI setup, environment variables, database migrations, folder structure, useful commands and demo reset — lives in **[docs/development.md](docs/development.md)**.

Specifications for every feature are in [`specs/`](specs/) (spec-driven workflow: `/spec` → approve → `/spec-impl` → `/spec-verify`).

## 📄 License

Licensed under the [MIT License](LICENSE) — Copyright (c) 2026 Arianna Cámara.
