<!-- docs/architecture.md -->
# NEXUS OS Architecture

## Design Principles
- **Zero-build, offline-first**: Classic IIFE scripts (`(function () { 'use strict'; ... })();`) loaded in strict dependency order so the app runs cleanly via `file://` (double-clicking `index.html`) as well as static hosts like GitHub Pages.
- **No external runtime dependencies**: System font stack, inline SVG sprite (`<symbol>` + `<use>`), and hand-rolled SVG charts keep the app self-contained with zero outbound network requests during normal usage.
- **Safe rendering**: All user-entered strings pass through `Utils.escapeHtml` before HTML interpolation. No `eval()` or dynamic script execution is used.

## Layer Overview
1. **Core (`js/utils.js`, `js/storage.js`, `js/database.js`, `js/router.js`)**
   - `Utils`: ID generation, HTML escaping, date/time formatting, debouncing, icon helper, and lightweight SVG bar chart renderer.
   - `Settings`: LocalStorage-backed configuration (`nexus-os:settings`) with safe defaults and in-memory fallback.
   - `DB`: Async IndexedDB wrapper (`nexus-os`, version 2) managing 12 object stores (`tasks`, `habits`, `habit_logs`, `goals`, `events`, `notes`, `projects`, `transactions`, `subjects`, `sessions`, `budgets`, `ai_chats`). Transparently falls back to `localStorage` (`nexus-os:store:<name>`) if IndexedDB is unavailable or blocked under `file://`.
   - `Router`: Hash-based router (`#/dashboard`, `#/tasks`, etc.) with per-route cleanup hooks and defensive error boundaries.
2. **UI Components (`js/components/`)**
   - `Notifications`: Auto-dismissing toast queue plus in-memory activity history.
   - `Modal`: Accessible dialog overlay with blur backdrop, keyboard Escape dismissal, and declarative action buttons.
   - `SearchData` & `Palette`: Cross-store search engine (`window.SearchData.run`) and `Ctrl+K` / `Cmd+K` command palette.
   - `Sidebar`: Persistent desktop collapse toggle and mobile slide-over drawer.
3. **Feature Modules (`js/modules/`)**
   - Independent IIFE modules that register themselves with `Router.register(...)` and read/write exclusively through `DB` and `Settings`.
4. **Bootstrap (`js/app.js`)**
   - Initializes the sidebar, global error/rejection handlers, keyboard shortcuts, header actions, database connection, and router.

## Script Load Order
`utils` → `storage` → `database` → `router` → `notifications` → `modal` → `search` → `palette` → `sidebar` → `dashboard` → `capture` → `tasks` → `habits` → `goals` → `calendar` → `learning` → `projects` → `finance` → `analytics` → `assistant` → `settings` → `backup` → `app`
