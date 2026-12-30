import { describe, expect, it } from 'vitest'
import { deleteLog, put, saveLog } from '../src/data/repo'
import { findDuplicate, goalsForLog, sleptBefore } from '../src/domain/activity'
import { isDone, occurrences } from '../src/domain/schedule'
import { todayIn } from '../src/domain/dates'
import { freshDb, log, progressAt, record } from './helpers'

const contact = (id: string, location = 'HCMC') => ({ id, name: id, category: 'marketing' as const, field: '', howMet: '', location, nextFollowUp: '', notes: '' })

describe('seed data', () => {
  it('has 64 uniquely identified goals, eight per category, and twelve templates', async () => {
    const { data, progress } = await progressAt(await freshDb())
    expect(new Set(data.goals.map((g) => g.id)).size).toBe(64)
    for (const c of data.categories) expect(data.goals.filter((g) => g.categoryId === c.id)).toHaveLength(8)
    expect(data.templates).toHaveLength(12)
    expect(progress.size).toBe(64)
    expect(data.links.filter((l) => !data.goals.some((g) => g.id === l.goalId))).toEqual([])
    expect(data.logs).toEqual([])
    expect([...progress.values()].filter((p) => p.status === 'completed')).toEqual([])
  })
})

describe('activity logging', () => {
  it('updates several goals from one record', async () => {
    const db = await freshDb()
    await record(db, {})
    const { get } = await progressAt(db)
    for (const id of ['H01', 'B07', 'E05']) expect(get(id).current).toBe(1)
    expect(get('C03').current).toBe(0)
  })

  it('applies conditional mappings only when tags and contacts are present', async () => {
    const db = await freshDb()
    const { data } = await progressAt(db)
    expect(goalsForLog(log({ tags: ['new_contact'] }), data.links)).not.toContain('C03')
    expect(goalsForLog(log({ tags: ['new_contact'], contactIds: ['a'] }), data.links)).toEqual(['B07', 'C03', 'E05', 'H01'])
    expect(goalsForLog(log({ templateId: 'entertainment', tags: ['movie'] }), data.links)).toEqual(['B04'])
    expect(goalsForLog(log({ templateId: 'entertainment', tags: ['date', 'friends'] }), data.links)).toEqual(['R04', 'R05'])
  })

  it('does not count planned meals or preparation as achievements', async () => {
    const db = await freshDb()
    await record(db, { templateId: 'reset', subActionIds: ['plan_veg', 'medical'] }, { templateId: 'evening', subActionIds: ['prepare'] })
    const { get } = await progressAt(db)
    expect(get('H06').current).toBe(0)
    expect(get('B03').current).toBe(0)
    expect(get('C04').current).toBe(0)
  })

  it('never counts a planned or scheduled activity', async () => {
    const db = await freshDb()
    await record(db, { status: 'planned' })
    const { data, get } = await progressAt(db, '2027-02-01')
    expect(get('H01').current).toBe(0)
    const slots = occurrences(data.schedules, '2027-02-02', '2027-02-02').filter((o) => o.templateId === 'sports')
    expect(slots).toHaveLength(1)
    expect(isDone(slots[0]!, data.logs)).toBe(false)
  })

  it('saves the same form only once and spots identical records', async () => {
    const db = await freshDb()
    const entry = log()
    await Promise.all([saveLog(entry, db), saveLog(entry, db), saveLog(entry, db)])
    const { data, get } = await progressAt(db)
    expect(data.logs).toHaveLength(1)
    expect(get('H01').current).toBe(1)
    expect(findDuplicate(log(), data.logs)?.id).toBe(entry.id)
    expect(findDuplicate(entry, data.logs)).toBeUndefined()
  })

  it('recalculates after editing and deleting', async () => {
    const db = await freshDb()
    await put('contacts', contact('a'), db)
    const entry = log({ templateId: 'coffee', tags: ['meaningful'], contactIds: ['a'] })
    await saveLog(entry, db)
    expect((await progressAt(db)).get('R06').current).toBe(1)

    await saveLog({ ...entry, tags: [] }, db)
    let state = await progressAt(db)
    expect(state.get('R06').current).toBe(0)
    expect(state.data.interactions).toHaveLength(1)

    await deleteLog(entry.id, db)
    state = await progressAt(db)
    expect(state.data.logs).toHaveLength(0)
    expect(state.data.interactions).toHaveLength(0)
  })

  it('honours goals the person unticked in the preview', async () => {
    const db = await freshDb()
    await record(db, { excludedGoalIds: ['E05'] })
    const { get } = await progressAt(db)
    expect(get('E05').current).toBe(0)
    expect(get('H01').current).toBe(1)
  })
})

describe('targets over time', () => {
  it('keeps missed weeks missed even after a busy week', async () => {
    const db = await freshDb()
    // Week of 4 January: five sessions. The next two weeks: none.
    await record(db, ...[4, 5, 6, 7, 8].map((d) => ({ date: `2027-01-0${d}` })))
    const h01 = (await progressAt(db, '2027-01-25')).get('H01')
    expect(h01.current).toBe(5)
    expect(h01.period).toMatchObject({ kind: 'week', met: 1, elapsed: 3, current: 0, target: 2 })
    expect(h01.target).toBe(96)
  })

  it('counts days, not repeat records, for day-based habits, with weeks starting Monday', async () => {
    const db = await freshDb()
    const meditate = (date: string) => ({ templateId: 'morning', date, subActionIds: ['meditation'] })
    await record(db, meditate('2027-01-10'), meditate('2027-01-11'), meditate('2027-01-11'))
    const s04 = (await progressAt(db, '2027-01-12')).get('S04')
    expect(s04.current).toBe(2)
    expect(s04.period?.current).toBe(1) // Sunday the 10th belongs to the previous week
  })

  it('calculates monthly targets per month', async () => {
    const db = await freshDb()
    await record(db, ...['2027-01-05', '2027-01-19', '2027-02-02'].map((date) => ({ date, tags: ['networking'] })))
    const e02 = (await progressAt(db, '2027-03-01')).get('E02')
    expect(e02.period).toMatchObject({ kind: 'month', met: 1, elapsed: 2 })
  })

  it('judges bedtime by the night, on recorded days only', async () => {
    expect(sleptBefore('23:45', '00:00')).toBe(true)
    expect(sleptBefore('00:15', '00:00')).toBe(false)
    const db = await freshDb()
    const night = (date: string, sleepTime: string) => ({ templateId: 'evening', date, subActionIds: ['sleep'], fields: { sleepTime } })
    await record(db, night('2027-01-01', '23:00'), night('2027-01-02', '01:00'))
    expect((await progressAt(db)).get('H03')).toMatchObject({ current: 50, unit: 'percent', status: 'behind' })
  })

  it('treats lateness as a maximum', async () => {
    const db = await freshDb()
    await record(db, ...Array.from({ length: 12 }, (_, i) => ({ templateId: null, goalIds: ['C04'], date: `2027-01-${10 + i}` })))
    expect((await progressAt(db)).get('C04')).toMatchObject({ current: 12, status: 'behind' })
  })

  it('ignores records outside the plan year', async () => {
    const db = await freshDb()
    await record(db, { date: '2026-12-30' })
    expect((await progressAt(db, '2026-12-30')).get('H01')).toMatchObject({ current: 0, status: 'not_started' })
  })

  it('takes today from the configured timezone', () => {
    expect(todayIn('Asia/Ho_Chi_Minh', new Date('2026-12-31T18:00:00Z'))).toBe('2027-01-01')
  })
})

describe('relationships and appointments', () => {
  it('counts each person once', async () => {
    const db = await freshDb()
    await put('contacts', contact('a', 'Singapore'), db)
    await put('contacts', contact('b'), db)
    const chat = (date: string, contactIds: string[]) => ({ templateId: 'coffee', date, tags: ['meaningful'], contactIds })
    await record(db, chat('2027-01-05', ['a']), chat('2027-01-20', ['a']), chat('2027-02-01', ['a', 'b']))
    await put('interactions', { id: 'm', contactId: 'b', date: '2027-02-02', logId: null, meaningful: true, notes: '' }, db)
    const { get } = await progressAt(db)
    expect(get('R06').current).toBe(2)
    expect(get('R03').current).toBe(1)
  })

  it('counts attended appointments only', async () => {
    const db = await freshDb()
    const event = (id: string, status: 'scheduled' | 'attended' | 'missed') => ({ id, title: 'Eye', type: 'medical' as const, medicalKind: 'eye' as const, date: '2027-02-01', time: '', repeatWeekly: false, until: '', status, notes: '' })
    await put('events', event('1', 'scheduled'), db)
    expect((await progressAt(db)).get('H05')).toMatchObject({ current: 0, status: 'planned' })
    await put('events', event('2', 'attended'), db)
    await put('events', event('3', 'missed'), db)
    const { get } = await progressAt(db)
    expect(get('H05').current).toBe(1)
    expect(get('B03')).toMatchObject({ current: 50, status: 'behind' })
  })
})
