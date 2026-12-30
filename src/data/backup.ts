import { z } from 'zod'
import { db as defaultDb, SCHEMA_VERSION, type MandalaDb } from './db'

const str = z.string()
const num = z.number().finite()
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/)
const strs = z.array(str)
const bi = z.looseObject({ en: str, vi: str })
/** Rows must have an id and the fields calculations depend on; other fields pass through. */
const row = <S extends z.ZodRawShape>(shape: S) => z.array(z.looseObject({ id: str.min(1), ...shape }))

const tables = {
  settings: row({ language: z.enum(['en', 'vi']), planYear: num, timezone: str }),
  categories: row({ name: bi, order: num }),
  goals: row({ categoryId: str, title: bi, state: str }),
  metrics: row({ goalId: str, type: str, source: z.looseObject({ kind: str }) }),
  templates: row({ name: bi, subActions: z.array(z.looseObject({ id: str, label: bi })), tags: strs }),
  links: row({ templateId: str, goalId: str, tagsAny: strs }),
  logs: row({ date, status: z.enum(['planned', 'completed', 'skipped']), subActionIds: strs, tags: strs, contactIds: strs, goalIds: strs, excludedGoalIds: strs, fields: z.looseObject({}) }),
  schedules: row({ templateId: str, freq: z.enum(['daily', 'weekly', 'monthly']), weekdays: z.array(num), monthDays: z.array(num) }),
  events: row({ date, title: str, type: str, status: str }),
  projects: row({ title: str, status: str }),
  milestones: row({ projectId: str, title: str }),
  trips: row({ name: str, status: str, month: str, purposes: strs }),
  destinations: row({ tripId: str, key: str }),
  contacts: row({ name: str, category: str, location: str }),
  interactions: row({ contactId: str, date }),
  transactions: row({ date, type: z.enum(['income', 'expense', 'saving', 'withdrawal', 'repayment']), amount: num.nonnegative() }),
  financialGoals: row({ kind: z.enum(['fund', 'debt', 'purchase', 'budget']), name: str }),
  reviews: row({ type: z.enum(['weekly', 'monthly']), period: str, answers: z.record(str, str), scores: z.record(str, num) }),
}

const backupSchema = z.object({ app: z.literal('mandala'), schemaVersion: num.int().positive(), exportedAt: str, tables: z.object(tables) })
export type Backup = z.infer<typeof backupSchema>

export async function createBackup(db: MandalaDb = defaultDb): Promise<Backup> {
  return db.transaction('r', db.tables, async () => {
    const data = Object.fromEntries(await Promise.all(db.tables.map(async (t) => [t.name, await t.toArray()])))
    return { app: 'mandala', schemaVersion: SCHEMA_VERSION, exportedAt: new Date().toISOString(), tables: data as Backup['tables'] }
  })
}

export function parseBackup(text: string): Backup {
  let json: unknown
  try { json = JSON.parse(text) } catch { throw new Error('This file is not valid JSON.') }
  const result = backupSchema.safeParse(json)
  if (!result.success) {
    const issue = result.error.issues[0]
    throw new Error(`This is not a valid MANDALA backup (${issue?.path.join('.') || 'file'}: ${issue?.message}).`)
  }
  const b = result.data
  if (b.schemaVersion > SCHEMA_VERSION) throw new Error('This backup was made by a newer version of MANDALA.')
  const goalIds = new Set(b.tables.goals.map((g) => g.id))
  const metricGoals = new Set(b.tables.metrics.map((m) => m.goalId))
  if (!b.tables.settings.length || !goalIds.size || [...goalIds].some((id) => !metricGoals.has(id))) throw new Error('This backup is incomplete.')
  return b
}

/** Replaces every table in one transaction: it all succeeds or nothing changes. */
export async function restoreBackup(backup: Backup, db: MandalaDb = defaultDb): Promise<void> {
  await db.transaction('rw', db.tables, async () => {
    for (const table of db.tables) {
      await table.clear()
      await table.bulkAdd(backup.tables[table.name as keyof Backup['tables']])
    }
  })
}

export async function resetAll(db: MandalaDb = defaultDb): Promise<void> {
  await db.transaction('rw', db.tables, async () => {
    await Promise.all(db.tables.map((t) => t.clear()))
    await db.seed()
  })
}

export function download(name: string, content: string, type: string): void {
  const url = URL.createObjectURL(new Blob([type === 'text/csv' ? '\uFEFF' : '', content], { type: `${type};charset=utf-8` }))
  const a = Object.assign(document.createElement('a'), { href: url, download: name })
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
