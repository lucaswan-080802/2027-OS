# MANDALA — implementation plan

## Repository inspection (2026-12-30)
One commit, only `.gitattributes`. Greenfield. No Node.js on the machine; installed LTS into `~/.local/node`.

## Architecture
```
src/domain    pure TypeScript: types, dates, activity mapping, progress engine, finance, schedules, CSV
src/data      Dexie schema + migrations, seed data, repository (writes), backup
src/i18n      one dictionary, English + Vietnamese
src/app       shell, routing, data context
src/ui        accessible primitives
src/features  one folder per screen
tests         Vitest + fake-indexeddb + React Testing Library
```
Rules:
- Progress is **derived** from source records (logs, events, trips, transactions, interactions, projects). No stored counters.
- Activity → goal mapping is data (`links` table): sub-action, tags and contact conditions.
- Calendar dates are `yyyy-MM-dd` strings in Asia/Ho_Chi_Minh; weeks start Monday.
- Scheduled or planned items never count.
- All writes go through `src/data/repo.ts`, the seam where Supabase sync can be added.

## Decisions where the brief left room
| Topic | Decision |
|---|---|
| Metric targets | One editable metric per goal; finance targets live there too (single source of truth). |
| Medical goals without a schedule | No invented target; the user enters it. Supplements are paused until marked doctor-approved. |
| Card spending | Counted as an expense once and added to debt; repayments are transfers, not expenses. |
| Funds toward the 100M target | Savings and emergency count; travel and education do not (editable). |
| Tây Nguyên | Bảo Lộc, Đà Lạt or Măng Đen. |
| Full-moon and medical dates | Never seeded; the user enters them. |
| Before 1 Jan 2027 | Records are kept but do not count toward the plan year. |

## Phases
1. Data model, seeds, design system, navigation, Mandala board.
2. Templates, logging, measurement engine, calendar, recurring schedules.
3. Travel, finance, CRM, projects.
4. Dashboard, reviews, backup/CSV, PWA, tests, README.
