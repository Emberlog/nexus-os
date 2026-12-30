<!-- README.md -->
# NEXUS OS

**One Dashboard. Your Entire Life.**

NEXUS OS is a 100% offline, local-first personal productivity and life management web application built with pure HTML5, CSS3, and Vanilla JavaScript. Download the repository, double-click `index.html`, and run your entire personal system privately in your browser—no build tools, no npm, no backend, and no trackers.

## Features
- **Command Center (Overview)**: Time-of-day greeting, live ticking clock, quick capture bar, live database stats, recent notes, and quick actions.
- **Quick Capture**: Dedicated scratchpad for instant notes with timestamps.
- **Task Manager**: Full CRUD, priority/due-date sorting, debounced search, priority filter, All/Pending/Completed/Kanban views, and automatic next-occurrence spawning for daily/weekly/monthly recurring tasks.
- **Habit Tracker**: Daily check-ins, consecutive streak calculation, total check-ins, and 30-day heatmap grids.
- **Goals Manager**: Target dates, statuses, checkable milestones, and real-time progress bars.
- **Calendar & Planner**: Monthly grid with navigation, "Today" jump, day event modal, and full chronological event CRUD.
- **Learning Center**: Subjects, study session logging, automatic duration totals (`Xh Ym`), and cascading delete.
- **Project Manager**: Status tracking, due dates, milestone checklists, progress bars, and clickable GitHub repository badges.
- **Finance Tracker**: Income/expense transactions, monthly summary cards, SVG category spending chart, and monthly budgets.
- **Analytics Center**: Real-data SVG bar charts for 14-day task completions, 7-day study minutes, 7-day habit consistency, plus goal and project progress bars.
- **AI Assistant (Optional, BYO Key)**: OpenAI-compatible chat with persisted history, session/total token counter, soft warning limit, and offline detection.
- **Command Palette (`Ctrl+K` / `Cmd+K`)**: Instant navigation and live search across tasks, goals, notes, projects, habits, and events.
- **Data & Backups**: Validated full-database JSON export and import-replace.

## Tech Stack
- **HTML5, CSS3, Vanilla JavaScript (ES6+)** using classic IIFE scripts (no ES modules, no frameworks, no bundlers).
- **Zero external dependencies**: System fonts, inline SVG sprite, hand-rolled SVG charts.
- **Storage**: IndexedDB (`nexus-os` v2) with automatic LocalStorage fallback, plus LocalStorage for settings.

## Usage
1. Download or clone the repository.
2. Double-click `index.html` to open it directly in any modern browser.
   - *Note on `file://` quirks*: Some browsers restrict IndexedDB under `file://` URLs. NEXUS OS automatically detects this and falls back to LocalStorage with a one-time notice.
3. For a standard local origin (recommended for full IndexedDB quota), serve the folder locally:
   ```bash
   python3 -m http.server 8000
   ```
   Then open `http://localhost:8000`.

## Deploying to GitHub Pages
1. Push this repository to GitHub.
2. Open your repository **Settings → Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**.
4. Select branch **`main`** and folder **`/ (root)`**, then click **Save**.
5. Your live site will be available at `https://<username>.github.io/<repo-name>/`.

## Data Storage & Privacy
- All personal data stays strictly inside your browser's local storage (IndexedDB or LocalStorage).
- Zero analytics, zero telemetry, zero external network requests during normal usage.
- The only outbound network requests occur if you explicitly enable and configure the optional AI Assistant, which sends requests directly from your browser to your chosen provider URL.

## Backup & Restore
- Open **Data & Backups** in the sidebar.
- Click **Export All JSON** to download a complete snapshot (`nexus-os-backup-YYYY-MM-DD.json`).
- To restore, choose a valid backup file and click **Import and Replace**. All files are validated before asking for confirmation.

## AI Assistant Setup
AI Assistant is completely optional. To enable it, open **AI Assistant → Configure** and enter an OpenAI-compatible provider:
- **Google Gemini (free tier)**: Get a key at `https://ai.google.dev` | Base URL: `https://generativelanguage.googleapis.com/v1beta/openai` | Model: `gemini-2.5-flash`
- **Groq (free tier)**: Get a key at `https://console.groq.com` | Base URL: `https://api.groq.com/openai/v1` | Model: `llama-3.3-70b-versatile`
- **OpenRouter**: `https://openrouter.ai` | Base URL: `https://openrouter.ai/api/v1`
- **Ollama (local, no key needed)**: Base URL: `http://localhost:11434/v1` | Dummy API key: `ollama`

See [`ai-setup.md`](ai-setup.md) for detailed step-by-step setup and security guidance. Note that the built-in token counter is a **soft warning** only, and Google's free tier is rate-limited (HTTP `429`) rather than token-budgeted.

## Known Limitations
- Browser storage can be cleared if you wipe site data or use private/incognito windows. Export JSON backups regularly.
- No automatic cloud sync by design (local-first privacy).
- AI Assistant requires an active internet connection (or local Ollama server) and a user-configured provider.

## Roadmap
- Drag-and-drop reordering for Kanban columns
- Optional encrypted backup export (Web Crypto API)
- Keyboard-first quick-add shortcuts inside every module

## License
MIT License — see [`LICENSE`](LICENSE).
