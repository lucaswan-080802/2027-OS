import { describe, expect, it } from 'vitest'
import { createBackup, parseBackup, restoreBackup } from '../src/data/backup'
import { MandalaDb } from '../src/data/db'
import { loadSnapshot, put } from '../src/data/repo'
import { freshDb, record } from './helpers'

describe('persistence and backup', () => {
  it('keeps records after the database is closed and reopened', async () => {
    const db = await freshDb()
    await record(db, {})
    db.close()
    const again = new MandalaDb(db.name)
    const data = await loadSnapshot(again)
    expect(data.logs).toHaveLength(1)
    expect(data.goals).toHaveLength(64) // seeding does not run twice
  })

  it('restores a backup exactly, replacing what was there', async () => {
    const source = await freshDb()
    await record(source, { notes: 'kept' })
    const text = JSON.stringify(await createBackup(source))

    const target = await freshDb()
    await record(target, { notes: 'replaced' })
    await put('contacts', { id: 'x', name: 'x', category: 'family', field: '', howMet: '', location: '', nextFollowUp: '', notes: '' }, target)
    await restoreBackup(parseBackup(text), target)

    expect(await loadSnapshot(target)).toEqual(await loadSnapshot(source))
  })

  it('rejects files that are not complete backups', async () => {
    const backup = await createBackup(await freshDb())
    expect(() => parseBackup('nope')).toThrow(/JSON/)
    expect(() => parseBackup('{"app":"other"}')).toThrow(/not a valid/)
    expect(() => parseBackup(JSON.stringify({ ...backup, schemaVersion: 99 }))).toThrow(/newer/)
    expect(() => parseBackup(JSON.stringify({ ...backup, tables: { ...backup.tables, metrics: [] } }))).toThrow(/incomplete/)
    expect(() => parseBackup(JSON.stringify({ ...backup, tables: { ...backup.tables, logs: [{ id: 'bad' }] } }))).toThrow(/logs/)
  })
})
