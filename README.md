# HeavyMach Dealers — Dealership & Installment CRM

A bilingual (**English LTR** + **Urdu RTL**), mobile-first web application for a heavy-machinery dealership in Pakistan, including a **public marketing landing page**, **staff login**, a **component showcase** (`/design`), and a full **installment & customer management CRM** (`/app/*`).

Built so shop staff and dealership owners—regardless of software familiarity—can understand every screen in seconds on both mobile phones and desktop monitors.

---

## Visual Previews

| Desktop Dashboard (EN Light) | Desktop Dashboard (UR RTL Light) |
|---|---|
| ![Desktop Dashboard English Light](screenshots/app_dashboard__en_light_1280.png) | ![Desktop Dashboard Urdu RTL Light](screenshots/app_dashboard__ur_light_1280.png) |

| Desktop Dashboard (EN Dark) | Public Landing Page (EN Light) | Mobile Customers Card View (360px) |
|---|---|---|
| ![Desktop Dashboard Dark](screenshots/app_dashboard__en_dark_1280.png) | ![Public Landing Page](screenshots/landing__en_light_1280.png) | ![Mobile Customers](screenshots/app_customers__en_light_360.png) |

---

## Key Highlights

- **Accessible, Plain-Language UI**: High-contrast WCAG AA light, dark, and `--night` summary panels; minimum `14px` body/caption sizing (`>= 13px` tab labels); >= `44px` desktop / `48px` mobile touch targets; status chips always pair **color + icon + text** (`Paid`, `Due soon`, `Late`).
- **True English & Urdu RTL Support**: Powered by `react-i18next` with automatic `<html lang>` and `dir="rtl"` mirroring via CSS logical properties (`ps-*`, `pe-*`, `text-start`, `border-e`), self-hosted `Hanken Grotesk` + `Noto Naskh Arabic` fonts, `dir="auto"` on user names/search, and Western digits (`0–9`) with rupee Lakh/Crore formatting.
- **Unified Layout Primitive System**: Every screen composes shared primitives in [`src/design/layout/`](src/design/layout/index.ts) (`Page`, `PageHeader`, `Section`, `Card`, `Stack`, `Row`, `Button`, `StatusChip`, `Money`, `SegmentedControl`, `DataRow`) and `@container` responsive grids.
- **Single Global Search & Clean Shell**: Sticky `72px` top bar with `/` keyboard shortcut on desktop, full-screen search sheet on mobile, `264px` desktop sidebar, and safe-area-padded `72px` bottom tab bar + context-aware extended FAB on mobile.
- **Customer-Grouped Dashboard & 5-Step Sale Wizard**: Groups overdue/due-today/due-soon installments per customer (expanding on tap), surfaces missing stamp paper/ID/photo paperwork, tracks WhatsApp reminders (`wa.me` links) and reversible append-only payments, and calculates equal installment schedules live in the `New Sale` wizard.

---

## Quick Start

```bash
npm install
npm run dev
```

Open **`http://localhost:5173`** in your browser.

### Demo Credentials (`/login`)

| Admin | Email | Password |
|---|---|---|
| Tariq Mahmood | `tariq@heavymach.pk` | `admin123` |
| Bilal Ahmed | `bilal@heavymach.pk` | `admin123` |
| Sanaullah Khan | `sana@heavymach.pk` | `admin123` |

> **Before deploying publicly:** Update [`src/config/business.ts`](src/config/business.ts) with the real dealership name, phone number, WhatsApp number, physical address, opening hours, and yard photos. While `PLACEHOLDER` values remain in place, development builds log a single console reminder.

---

## Route Map

| Route | Access | Purpose |
|---|---|---|
| `/` | Public | Dealership landing page (hero actions, machinery chips, installment walkthrough + live example calculator, location/hours) |
| `/login` | Public | Staff sign-in page with password visibility toggle & language switcher |
| `/design` | Public | Design system showcase across Light/Dark and English/Urdu |
| `/app/dashboard` | Staff | Monthly `--night` overview, grouped late/due-today/due-soon payments, missing documents & recent payments |
| `/app/customers` | Staff | Customer directory with status filters, global search, add modal, and mobile call/view cards |
| `/app/customers/:id` | Staff | Customer profile, masked CNIC with reveal audit logging, active plans, documents, and voice notes |
| `/app/machines` | Staff | Inventory by status/category (`Available`, `On Installment`, `Sold`), machine details & add form |
| `/app/installments` | Staff | Upcoming/overdue installment schedule with one-tap WhatsApp reminder & payment collection sheet |
| `/app/payments` | Staff | Append-only payment ledger with reversal support & collector attribution |
| `/app/documents` | Staff | Stamp paper, CNIC copies & handover photo checklist across sales |
| `/app/reminders` | Staff | Reminder log and WhatsApp follow-up triggers |
| `/app/sales/new` | Staff | 5-step New Sale wizard (buyer, machine, payment plan slider calculator, stamp paper, confirm) |
| `/app/settings` | Staff | Theme (`System` / `Light` / `Dark`), language (`English` / `اردو`), shop name, WhatsApp & reminder cadence |

Legacy top-level routes (`/dashboard`, `/customers`, `/machines`, `/installments`, `/payments`, `/documents`, `/reminders`, `/settings`, `/sales/*`) automatically redirect to their `/app/...` equivalents.

---

## Tech Stack

| Layer | Technology |
|---|---|
| UI Framework | React 19 + TypeScript |
| Build & Dev Server | Vite 8 |
| Styling | Tailwind CSS v4 + CSS logical properties + `@container` queries |
| Self-Hosted Fonts | `@fontsource/hanken-grotesk` & `@fontsource/noto-naskh-arabic` |
| i18n & RTL | `i18next` + `react-i18next` + `i18next-browser-languagedetector` |
| Routing | React Router v7 (`BrowserRouter`) |
| Server/Async Cache | TanStack Query v5 (`localStorage`-backed mock repository `hm_seed_version = 'v2'`) |
| Forms & Validation | React Hook Form + Zod |
| Accessible Primitives | Radix UI (`Dialog`, `Tabs`, `Select`, `Switch`, `Slider`, `Progress`, etc.) |
| Icons & Motion | Lucide React + Framer Motion |
| Unit Tests | Vitest + Testing Library (`jsdom`) |
| Visual / A11y Gates | Playwright + `@axe-core/playwright` |

---

## Scripts & Verification

```bash
# Start Vite dev server
npm run dev

# Typecheck + production bundle
npm run build

# Run unit tests (installments, money formatting, search, dashboard grouping)
npx vitest run

# Run full Playwright layout, overflow, touch-target, overlap, axe-core & WCAG AA contrast gates
# Audits EN/UR x Light/Dark across widths: 320, 360, 390, 768, 1024, 1280, 1920
npx playwright test --reporter=list

# Run ESLint
npm run lint
```

### Latest Verification Status

- **`npm run build` (`tsc -b; vite build`)**: Passes with 0 TypeScript errors.
- **`npx vitest run`**: `41 passed` in [`src/lib/installments.test.ts`](src/lib/installments.test.ts).
- **`npx playwright test --reporter=list`**: `4 passed` (`en/light`, `ur/light`, `en/dark`, `ur/dark`) across all 16 routes and 7 viewport widths (`0` horizontal scroll, `0` clipped text, `0` interactive targets `< 44px`, `0` overlapping controls, `0` AA contrast failures, `0` serious/critical `axe-core` violations, `0` console errors/warnings). Captures screenshots at `360px`, `768px`, and `1280px` into [`screenshots/`](screenshots/).
- **Lighthouse Mobile (`/`)**: Performance `95`, Accessibility `100`, Best Practices `100`, SEO `91`.
- **`npm run lint`**: Currently reports `20 errors, 6 warnings` (strict React 19 `react-hooks/set-state-in-effect`, `react-refresh/only-export-components`, and pre-existing unused symbols).

---

## Project Structure

```text
src/
  app/              DesktopShell, MobileShell, TopBar, SearchContext, AppModalsContext, AppRouter, providers
  config/           business.ts (placeholder dealership info + dev console warning)
  data/             types.ts, seed.ts (v2 realistic spread), repositories/ (index.ts, mock.ts)
  design/
    layout/         Page, PageHeader, Section, Card, Stack, Row, Button, StatusChip, Money, SegmentedControl, DataRow
    primitives.tsx  Input, Textarea, Select, Avatar, ResponsiveModal, Tabs, Progress, Switch, Slider, EmptyState, ToastContainer
    LanguageSwitch.tsx
    theme.ts
  features/         landing, auth, design, dashboard, customers, machines, installments, payments, documents, reminders, sales, settings
  i18n/             i18next setup & <html lang/dir> sync
  lib/              installments.ts, dashboard.ts, money.ts, dates.ts, search.ts, media.ts, whatsapp.ts
  locales/          en.json, ur.json
tests/
  visual.spec.ts    Automated multi-viewport, EN/UR, Light/Dark layout, axe-core & contrast audit
screenshots/        Generated visual snapshots at 360px, 768px, and 1280px
```

---

## Companion Docs

- [**`OPEN_QUESTIONS.md`**](OPEN_QUESTIONS.md) — Documented assumptions, responsive breakpoint notes, and product questions requiring client confirmation before backend integration.
- [**`URDU_REVIEW.md`**](URDU_REVIEW.md) — Side-by-side table of all English and AI-drafted Urdu strings (plus placeholder business strings) awaiting native Urdu speaker review.
