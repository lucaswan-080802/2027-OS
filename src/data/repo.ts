import type { Table } from 'dexie'
import type { ActivityLog, AppSettings, Snapshot, Trip, TripDestination } from '../domain/types'
import { db as defaultDb, type MandalaDb } from './db'
import { defaultSettings } from './seed/other'

export const newId = () => crypto.randomUUID()

export async function loadSnapshot(db: MandalaDb = defaultDb): Promise<Snapshot> {
  return db.transaction('r', db.tables, async () => {
    const names = db.tables.map((t) => t.name)
    const rows = await Promise.all(db.tables.map((t) => t.toArray()))
    const all = Object.fromEntries(names.map((n, i) => [n, rows[i]])) as unknown as Omit<Snapshot, 'settings'> & { settings: AppSettings[] }
    all.categories.sort((a, b) => a.order - b.order)
    all.templates.sort((a, b) => a.order - b.order)
    all.goals.sort((a, b) => a.id.localeCompare(b.id))
    return { ...all, settings: { ...defaultSettings, ...all.settings[0] } }
  })
}

/**
 * Insert or replace one activity record. The caller creates the id once per form,
 * so repeated clicks and later edits can never add a second record.
 */
export async function saveLog(log: ActivityLog, db: MandalaDb = defaultDb): Promise<void> {
  await db.transaction('rw', db.logs, db.interactions, async () => {
    await db.logs.put({ ...log, contactIds: [...new Set(log.contactIds)], updatedAt: new Date().toISOString() })
    await db.interactions.where('logId').equals(log.id).delete()
    if (log.status !== 'completed') return
    await db.interactions.bulkPut(
      [...new Set(log.contactIds)].map((contactId) => ({ id: `${log.id}:${contactId}`, contactId, date: log.date, logId: log.id, meaningful: log.tags.includes('meaningful'), notes: log.notes })),
    )
  })
}

export async function deleteLog(id: string, db: MandalaDb = defaultDb): Promise<void> {
  await db.transaction('rw', db.logs, db.interactions, async () => {
    await db.logs.delete(id)
    await db.interactions.where('logId').equals(id).delete()
  })
}

export async function saveTrip(trip: Trip, stops: TripDestination[], db: MandalaDb = defaultDb): Promise<void> {
  await db.transaction('rw', db.trips, db.destinations, async () => {
    await db.trips.put(trip)
    await db.destinations.where('tripId').equals(trip.id).delete()
    await db.destinations.bulkPut(stops)
  })
}

export async function deleteTrip(id: string, db: MandalaDb = defaultDb): Promise<void> {
  await db.transaction('rw', db.trips, db.destinations, async () => {
    await db.trips.delete(id)
    await db.destinations.where('tripId').equals(id).delete()
  })
}

export async function deleteContact(id: string, db: MandalaDb = defaultDb): Promise<void> {
  await db.transaction('rw', db.contacts, db.interactions, db.logs, async () => {
    await db.contacts.delete(id)
    await db.interactions.where('contactId').equals(id).delete()
    await db.logs.toCollection().modify((l) => { l.contactIds = l.contactIds.filter((c) => c !== id) })
  })
}

export async function deleteProject(id: string, db: MandalaDb = defaultDb): Promise<void> {
  await db.transaction('rw', db.projects, db.milestones, async () => {
    await db.projects.delete(id)
    await db.milestones.where('projectId').equals(id).delete()
  })
}

type RowOf<K extends keyof MandalaDb> = MandalaDb[K] extends Table<infer R, string> ? R : never
type TableName = Exclude<keyof Snapshot, 'settings'>

export const put = <K extends TableName>(table: K, row: RowOf<K>, db: MandalaDb = defaultDb) => (db[table] as unknown as Table<RowOf<K>, string>).put(row)
export const remove = (table: TableName, id: string, db: MandalaDb = defaultDb) => (db[table] as unknown as Table<unknown, string>).delete(id)
export const updateSettings = async (patch: Partial<AppSettings>, db: MandalaDb = defaultDb) => {
  const current = await db.settings.get('app')
  await db.settings.put({ ...defaultSettings, ...current, ...patch, id: 'app' })
}
