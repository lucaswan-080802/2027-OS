import { MandalaDb } from '../src/data/db'
import { loadSnapshot, newId, saveLog } from '../src/data/repo'
import { computeProgress } from '../src/domain/engine'
import type { ActivityLog } from '../src/domain/types'

export async function freshDb() {
  const db = new MandalaDb(`test-${newId()}`)
  await db.open()
  return db
}
export function log(patch: Partial<ActivityLog> = {}): ActivityLog {
  return {
    id: newId(), templateId: 'sports', status: 'completed', date: '2027-02-01', durationMin: 60, notes: '', subActionIds: [], tags: [], contactIds: [],
    fields: {}, goalIds: [], excludedGoalIds: [], createdAt: '', updatedAt: '', ...patch,
  }
}
export async function record(db: MandalaDb, ...entries: Partial<ActivityLog>[]) {
  for (const e of entries) await saveLog(log(e), db)
}
export async function progressAt(db: MandalaDb, today = '2027-03-01') {
  const data = await loadSnapshot(db)
  const progress = computeProgress(data, today)
  return { data, progress, get: (id: string) => progress.get(id)! }
}
