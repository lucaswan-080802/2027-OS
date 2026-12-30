import { describe, expect, it } from 'vitest'
import { put, saveTrip } from '../src/data/repo'
import { summarize, habitConsistency } from '../src/domain/engine'
import { debtState, forecastSavings, monthSummary, savingsTotal } from '../src/domain/finance'
import { toCsv } from '../src/domain/csv'
import type { FinancialTransaction, TransactionType } from '../src/domain/types'
import { freshDb, progressAt, record } from './helpers'

let n = 0
const tx = (type: TransactionType, amount: number, extra: Partial<FinancialTransaction> = {}): FinancialTransaction => ({
  id: `t${n++}`, date: '2027-01-15', type, amount, category: 'Food', source: '', fundId: null, onCard: false, notes: '', ...extra,
})

describe('finance', () => {
  it('counts card spending once and keeps transfers out of expenses', () => {
    const list = [
      tx('income', 25_000_000), tx('expense', 4_000_000), tx('expense', 2_000_000, { onCard: true }),
      tx('saving', 5_000_000, { fundId: 'fund-savings' }), tx('repayment', 3_000_000),
    ]
    const s = monthSummary(list, '2027-01')
    expect(s.expense).toBe(6_000_000)
    expect(s.cashFlow).toBe(25_000_000 - 4_000_000 - 5_000_000 - 3_000_000)
    expect(debtState({ id: 'd', kind: 'debt', name: '', target: null, opening: 10_000_000, countsToSavings: false, goalId: null, purchasedDate: '' }, list)).toMatchObject({ total: 12_000_000, paid: 3_000_000, remaining: 9_000_000 })
  })

  it('tracks income, spending, savings and debt goals', async () => {
    const db = await freshDb()
    let { data, get } = await progressAt(db)
    expect(get('F05')).toMatchObject({ needs: 'needDebt', status: 'not_started' })
    const fund = data.financialGoals.find((f) => f.id === 'fund-savings')!
    const debt = data.financialGoals.find((f) => f.kind === 'debt')!
    await put('financialGoals', { ...fund, opening: 10_000_000 }, db)
    await put('financialGoals', { ...debt, opening: 5_000_000 }, db)
    for (const t of [
      tx('income', 20_000_000), tx('expense', 10_000_000), // exactly the limit is not "below"
      tx('saving', 5_000_000, { fundId: 'fund-savings' }), tx('saving', 1_000_000, { fundId: 'fund-travel' }),
      tx('repayment', 5_000_000),
      tx('income', 19_000_000, { date: '2027-02-10' }), tx('expense', 9_999_999, { date: '2027-02-10' }),
    ]) await put('transactions', t, db)
    ;({ data, get } = await progressAt(db))
    expect(savingsTotal(data.financialGoals, data.transactions)).toBe(15_000_000)
    expect(get('F03').current).toBe(15_000_000)
    expect(get('F02').current).toBe(1)
    expect(get('F08').current).toBe(1)
    expect(get('F05').status).toBe('completed')
  })

  it('does not call the card paid off before its balance is known', async () => {
    const db = await freshDb()
    await put('transactions', tx('expense', 100, { onCard: true }), db)
    await put('transactions', tx('repayment', 100), db)
    expect((await progressAt(db)).get('F05').status).not.toBe('completed')
  })

  it('forecasts without recording anything', () => {
    expect(forecastSavings(10, 20, 10, 6)).toBe(70)
    expect(forecastSavings(10, 5, 10, 6)).toBe(10)
  })
})

describe('travel goals', () => {
  async function complete(db: Awaited<ReturnType<typeof freshDb>>, tripId: string, date: string) {
    const { data } = await progressAt(db)
    const trip = data.trips.find((t) => t.id === tripId)!
    await saveTrip({ ...trip, status: 'completed', actualStart: date }, data.destinations.filter((d) => d.tripId === tripId), db)
  }

  it('satisfies Tây Nguyên with Bảo Lộc and builds the five-destination checklist', async () => {
    const db = await freshDb()
    expect((await progressAt(db, '2027-01-02')).get('T03')).toMatchObject({ status: 'planned', current: 0 })
    await complete(db, 'trip-baoloc', '2027-02-13')
    await complete(db, 'trip-highlands', '2027-08-02') // two destinations in one trip
    const { get } = await progressAt(db, '2027-08-10')
    expect(get('T03')).toMatchObject({ status: 'completed', current: 1 })
    expect(get('T05')).toMatchObject({ current: 2, target: 5 })
    expect(get('T01').current).toBe(0)
    expect(get('B08').current).toBe(2)
  })

  it('does not count an adventure record twice for a counted trip', async () => {
    const db = await freshDb()
    await complete(db, 'trip-baoloc', '2027-02-13')
    await record(db, { templateId: 'adventure', date: '2027-02-13', tripId: 'trip-baoloc' })
    expect((await progressAt(db)).get('B08').current).toBe(1)
  })
})

describe('success measures', () => {
  it('leaves optional, external and exempted goals out of the rate but keeps all 64 cells', async () => {
    const db = await freshDb()
    const before = await progressAt(db)
    const controllable = summarize(before.data.goals, before.progress).controllable
    expect(controllable).toBe(61) // F01 external, S01 optional, H04 awaiting approval
    const goal = before.data.goals.find((g) => g.id === 'H07')!
    await put('goals', { ...goal, state: 'exempt', stateReason: 'No current prescription' }, db)
    const after = await progressAt(db)
    expect(summarize(after.data.goals, after.progress).controllable).toBe(60)
    expect(after.get('H07').status).toBe('exempted')
    expect(after.data.goals).toHaveLength(64)
  })

  it('shows no consistency figure without evidence', async () => {
    const db = await freshDb()
    let s = await progressAt(db, '2027-03-01')
    expect(habitConsistency(s.data, s.progress, '2027-03-01')).toBeNull()
    await record(db, {})
    s = await progressAt(db, '2027-03-01')
    expect(habitConsistency(s.data, s.progress, '2027-03-01')).toBeGreaterThan(0)
  })

  it('neutralises spreadsheet formulas in CSV', () => {
    expect(toCsv([['=1+1', 'a,b', -5]])).toBe(`'=1+1,"a,b",-5`)
  })
})
