# First Fly International — visa agency app (v2)

A complete, working **visa agency workspace**: real Node API, real accounts, real-time sync across
devices, role-based admin, and a native-iOS interface — shipped as an installable PWA.

This is no longer a localStorage demo. Everything you tap hits a server, every write is audited, and
every connected device updates live.

| | |
|---|---|
| **Frontend** | React 18 + TypeScript + Vite, native-iOS design system, motion |
| **Backend** | Node 20 + Express, scrypt passwords, HMAC session tokens, WebSocket fan-out |
| **Storage** | JSON document store on disk (`server/data/db.json`), atomic writes |
| **Roles** | `admin` · `agent` · `viewer` (read-only) |
| **Demo video** | [`demo.webm`](demo.webm) — 66 s walkthrough |
| **বাংলা ডকুমেন্টেশন** | [`README.bn.md`](README.bn.md) |

![Studio](preview-dashboard.png)

---

## Run it

```bash
npm install
npm run api        # API + realtime on :4000
npm run dev        # app on :5173 (proxies /api and /ws)
```

Or in one shot:

```bash
bash start.sh     # dev: API on :4000 + Vite hot-reload on :5173
bash serve.sh     # production: builds dist/ and serves everything on :4000
```

> **After a sandbox restart** the source and `server/data/db.json` survive, but `node_modules/`
> and `dist/` do not. `bash serve.sh` restores everything on port 4000 in one command.

**First open:** animated intro → splash → sign in / sign up.

- The **first account on a fresh server becomes the admin.**
- Fastest path: tap **“Explore with the demo agency”** → `nasim@firstfly.int` / `firstfly2026`.

Production:

```bash
npm run build            # -> dist/
node server/index.mjs    # serves dist/ AND the API on :4000
```

Env: `PORT` (default 4000), `SESSION_SECRET` (defaults to a generated secret persisted in the DB),
`DB_PATH` (default `server/data/db.json`).

---

## What's new in v2

- **Real authentication** — sign up / sign in, scrypt+salt hashing, 14-day HMAC-signed tokens, session restore on reload.
- **Real-time everything** — WebSocket broadcasts every mutation; a second phone/browser updates without refreshing. Optimistic writes with a replay queue when offline and rollback on failure.
- **Admin console** — live presence, member list, role changes (admin/agent/viewer), disable access, remove member, full server-side audit trail, workspace reset.
- **Role enforcement on the server** — a `viewer` gets 403 on any write; admins can't demote or delete themselves and at least one active admin is always enforced.
- **Cinematic cold start** — animated intro on first open, fast splash afterwards.
- **Responsive by design** — full-bleed phone, centered tablet column, and a desktop “studio” with device frame; verified at 390 / 412 / 820 / 1440 / 1920 px with zero horizontal overflow.

---

## The screens

| # | Screen | What actually works |
|---|---|---|
| 1 | **Intro / splash** | Branded animated cold start, then session restore |
| 2 | **Auth** | Sign in / sign up, validation, error states, demo account |
| 3 | **Dashboard** | Live date + greeting, swipeable hero, quick actions, computed metrics, pipeline, activity, next consultation |
| 4 | **Inbox** | Search, channel filters with counts, unread-first, mark-all-read, swipe Read/Archive, long-press menu, pull-to-refresh |
| 5 | **Live chat** | Per-client threads, quick replies, attachments, typing indicator, persisted history |
| 6 | **Visa CRM** | Clients / Applications / Leads, search, status filter, progress rings, create client |
| 7 | **Client profile** | Case ring + approve/needs-action, document vault with paper preview/approve/download, consultation booking, invoice & payment, notes, timeline |
| 8 | **Automations** | Persisted workflow switches, run counts, create workflow |
| 9 | **Reports** | 7D/30D/3M/1Y animated chart, revenue collected vs outstanding, destination share, CSV export |
| 10 | **Settings** | Agency profile, countries, notifications, billing, security, install, data, appearance, account & sign out |
| 11 | **Team & access** (admin) | Presence, members, roles, disable/remove, audit log, refresh |

---

## API surface

```
POST /api/auth/register      POST /api/auth/login       GET  /api/auth/me
GET  /api/bootstrap          PATCH /api/state/:key      WS   /ws?token=…
GET  /api/admin/users        PATCH/DELETE /api/admin/users/:id
GET  /api/admin/audit        POST /api/admin/reset      GET  /api/health
```

`/api/state/:key` is the single write path for the eleven synced collections
(`roster, threads, docs, notes, invoices, appts, automations, activities, agency, archived, meta`):
validate key → check role → persist → audit → broadcast.

---

## Structure

```
server/index.mjs     Express + ws: auth, state API, admin, audit, realtime, static dist/
server/seed.json     Seeded workspace (10 clients, threads, docs, invoices, automations, countries)
server/data/db.json  Runtime database (git-ignored, atomic writes)
src/live.ts          API client, session, optimistic writes, WS sync, offline queue
src/gate.tsx         Intro, splash and the sign in / sign up gate
src/App.tsx          All screens, navigation, sheets, gestures, admin console
src/ui.tsx           Native kit: Sheet, ActionSheet, ContextMenu, SwipeRow, Switch, Ring, Flag
src/data.ts          Types + helpers + seed fallbacks
src/styles.css       The iOS design system (light + dark)
public/              manifest, service worker, icons
```

---

## Security notes

- Passwords: `scrypt(password, salt, 64)` — never stored in plain text.
- Sessions: HMAC-SHA256 signed payload with expiry; verified on every request and on WS connect.
- Writes require `admin` or `agent`; admin endpoints require `admin`.
- Every mutation is appended to the audit log with actor, time and a before/after summary.
- This is a single-workspace deployment by design: one agency, many members.

## Honestly simulated

Visa rules, fees and processing times are placeholders — verify with official government sources.
There is no payment processor, email/SMS provider or WhatsApp/Messenger integration yet: invoices
are *recorded*, messages are internal to the app, and the CSV export/document download are real files.
For Play Store / App Store you'd wrap this PWA (TWA, Capacitor or WebView); the manifest, icons,
offline caching and responsive layout are already in place.
