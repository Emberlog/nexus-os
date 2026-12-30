# NEXUS OS

**One Dashboard. Your Entire Life.**

A local-first personal productivity and life management dashboard. Runs
entirely in your browser. No backend, no build step, no npm, no tracking.

## Features

- **Command Center** — greeting, live clock, stats, quick capture
- **Tasks** — CRUD, priority, tags, due dates, recurring, kanban view
- **Habits** — daily check-ins, streaks, 30-day calendar grid
- **Goals** — milestones, progress %, status, target dates
- **Calendar** — month view, day detail, events
- **Learning** — subjects, study sessions, duration tracking
- **Projects** — milestones, progress, GitHub repo links
- **Finance** — income/expense, categories, budgets, SVG charts
- **Analytics** — real-data charts, honest empty states
- **AI Assistant** — optional, online-only, bring your own key
- **Global search + command palette** (Ctrl+K)
- **Backup / restore** — JSON export & import with validation
- **Settings** — appearance, date/time format, storage info

Full step-by-step guide: [`ai-setup.md`](ai-setup.md).

## Tech stack

- HTML5, CSS3, vanilla JavaScript (ES6+, classic scripts — no bundler)
- IndexedDB for data, LocalStorage for settings
- Inline SVG icons (no CDN)
- Hand-rolled SVG charts (no Chart.js)
- Zero external dependencies

## Usage

1. Clone or download this repository.
2. Open `index.html` in a modern browser (Chrome, Edge, Firefox, Safari).

**Note on `file://`:** the app is written as classic scripts specifically so it
works by double-clicking `index.html`. If your browser blocks IndexedDB under
`file://`, the app automatically falls back to LocalStorage and shows a
notice. For the most reliable experience, serve the folder over HTTP:

```bash
# Any of these work:
python3 -m http.server 8000
# or
npx serve
