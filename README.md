# MANDALA — Life OS 2027

A local-first Progressive Web App for one person's 2027: 64 Mandala goals in eight life areas, updated from a handful of recurring activity logs. English and Vietnamese, light and dark, VND, Asia/Ho_Chi_Minh, weeks starting Monday.

No account, no server, no API keys, no analytics.

## Install and run

Needs Node.js 22.22.2 or newer (22.x), 24.15+, or 26+. If Node is only unpacked in `~/.local/node`, add it to your PATH first:

```bash
export PATH="$HOME/.local/node/bin:$PATH"
```

```bash
npm install
```

```bash
npm run dev
```

Open the address Vite prints (usually http://localhost:5173).

| Command | What it does |
|---|---|
| `npm run dev` | Development server |
| `npm test` | Vitest + React Testing Library |
| `npm run typecheck` | Strict TypeScript check |
| `npm run build` | Type check and production build into `dist/` |
| `npm run preview` | Serve the production build (use this to try offline mode) |

## Deploy

Every push to `main` tests, builds and publishes to GitHub Pages ([workflow](.github/workflows/deploy.yml)) at https://lucaswan-080802.github.io/2027-OS/. One-time setup: repository **Settings → Pages → Source: GitHub Actions**.

`dist/` is a static site. Upload it to any HTTPS static host (Netlify, Vercel, Cloudflare Pages, GitHub Pages). Routing is hash-based and asset paths are relative, so no rewrite rules are needed and a sub-folder works.

Install it on a phone from the browser menu (**Add to Home Screen**). After the first load it works offline, and a new version applies the next time the app is opened.

## Daily use

- **Log:** the + button, choose an activity, tick what you actually did, save. The preview shows which goals will change; untick any that should not.
- **Weekly review:** Reviews → Weekly. Routine counts are filled in for you.
- **Monthly:** Reviews → Monthly (Wheel of Life), Finance for income and spending, and a backup.

## How progress is counted

Progress is calculated from records every time; no counters are stored, so editing or deleting corrects it.

- Only **completed** records dated inside 2027 and not in the future count. Planned and scheduled items never do.
- Weekly and monthly goals track the annual total and the number of periods met separately; a busy week does not erase a missed one.
- A record counts once per goal. Day-based habits (meditation, journal) count days.
- Connection goals count unique people.
- Sleep goals are the share of *recorded* nights asleep before the cutoff.
- Appointments count when marked **Attended** in Calendar. Targets for eye visits and checkups are yours to enter.
- Card spending is an expense once and adds to Visa debt; repayments and fund transfers are not expenses.
- Spending under the limit is judged only after a month ends.
- External outcomes, optional goals and exempted goals are left out of success rates.
- Travel goals complete when a trip with that destination is marked completed. Tây Nguyên accepts Bảo Lộc, Đà Lạt or Măng Đen.

Every goal's title, status, targets and notes can be edited from its tile.

## Data storage

Everything is in **IndexedDB** (`mandala-life-os`) in the browser you use, for that exact web address. Phone and laptop do not share data, and `localhost` and a deployed URL are separate stores. Clearing site data deletes it. The app asks the browser for persistent storage, but the browser decides.

## Backup, restore and export

Settings → Backup and export.

- **JSON backup** holds every table. Restoring validates the file, shows what it contains, asks for confirmation, then replaces all records in one transaction.
- **CSV** exports for habits, activities and finance (UTF-8, formula-safe).
- Backup files contain health, money and relationship notes **in plain text**. Store them somewhere private and keep them out of git.

To move to another device: export there, import here.

## Code layout

```
src/domain    types, dates, activity mapping, progress engine, finance, schedules, CSV (no UI, no database)
src/data      Dexie schema, seed data, repository, backup
src/app       shell, routes, data context
src/features  one folder per screen, plus charts
src/i18n      all interface labels, [English, Vietnamese]
tests         behaviour tests
```

- **Schema changes:** add a new `this.version(n)` in [src/data/db.ts](src/data/db.ts) with an `upgrade`; never edit a shipped version. Bump `SCHEMA_VERSION` and teach `parseBackup` to accept the old shape.
- **Sync later:** writes go through [src/data/repo.ts](src/data/repo.ts) and rows have stable string ids, which is where Supabase auth and sync would attach. Deletes would need tombstones.
- **Icons:** `python3 scripts/make-icons.py`.

## Known limits

- No sync between devices.
- Which goals each activity template feeds is defined in [src/data/seed/templates.ts](src/data/seed/templates.ts); there is no screen to edit it. You can untick goals on individual records.
- Seeded project steps and trip names are in English; they are your data and can be edited or replaced.
- Records before 1 January 2027 are stored but not counted.
- `npm audit` reports moderate advisories in `glob`/`minimatch`, pulled in by the PWA build tool. They run at build time only and are not shipped to the browser.
