import { lazy, Suspense, useState } from 'react'
import { useApp } from '../../app/data'
import { newId, put, remove, updateSettings } from '../../data/repo'
import { SEEDED_NAMES_VI } from '../../data/seed/other'
import { monthOf, monthsOfYear } from '../../domain/dates'
import { debtState, forecastSavings, formatVnd, fundBalance, monthSummary, savingsTotal } from '../../domain/finance'
import type { FinancialGoal, FinancialTransaction, TransactionType } from '../../domain/types'
import { Bar, Button, Card, Empty, Field, Modal, numberOrNull, PageHeader } from '../../ui'
import { useDateText } from '../shared'

const FinanceCharts = lazy(() => import('../charts').then((m) => ({ default: m.FinanceCharts })))
const TYPES: TransactionType[] = ['income', 'expense', 'saving', 'withdrawal', 'repayment']

/** A number that saves when you leave the box, so half-typed values are never stored. */
function Money({ label, value, onSave }: { label: string; value: number | null; onSave: (v: number | null) => void }) {
  return (
    <Field label={label}>
      <input key={String(value)} type="number" min={0} step={100000} className="input" defaultValue={value ?? ''} onBlur={(e) => { const v = numberOrNull(e.target.value); if (v !== value) onSave(v) }} />
    </Field>
  )
}

export function FinancePage() {
  const { data, progress, today, t, lang } = useApp()
  const fmt = useDateText()
  const year = data.settings.planYear
  const months = monthsOfYear(year)
  const current = monthOf(today)
  const [month, setMonth] = useState(months.includes(current) ? current : months[0]!)
  const [editing, setEditing] = useState<FinancialTransaction | null>(null)
  const [useScenario, setUseScenario] = useState(false)
  const [category, setCategory] = useState('')
  const [purchase, setPurchase] = useState('')

  const s = monthSummary(data.transactions, month)
  const metric = (id: string) => data.metrics.find((m) => m.goalId === id)!
  const incomeTarget = metric('F02').target ?? 0
  const savingsTarget = metric('F03').target ?? 0
  const limit = metric('F08').target ?? 0
  const label = (name: string) => (lang === 'vi' ? (SEEDED_NAMES_VI[name] ?? name) : name)
  const funds = data.financialGoals.filter((f) => f.kind === 'fund').sort((a, b) => Number(b.id === 'fund-savings') - Number(a.id === 'fund-savings'))
  const debtRow = data.financialGoals.find((f) => f.kind === 'debt')
  const debt = debtState(debtRow, data.transactions)
  const saved = savingsTotal(data.financialGoals, data.transactions)
  const vnd = (n: number) => formatVnd(n, lang)
  const tx = data.transactions.filter((x) => monthOf(x.date) === month).sort((a, b) => b.date.localeCompare(a.date))

  // Forecast covers the months after this one; the current month is already partly recorded.
  const rest = months.filter((m) => m > current)
  const projected = rest.reduce((sum, m) => forecastSavings(sum, useScenario && m.slice(5) >= '07' ? data.settings.incomeScenario : incomeTarget, limit, 1), saved)

  const yearly = months.map((m) => monthSummary(data.transactions, m))
  const yearTotal = (k: 'income' | 'expense' | 'repayment') => yearly.reduce((sum, v) => sum + v[k], 0)
  const blank = (): FinancialTransaction => ({ id: newId(), date: monthOf(today) === month ? today : `${month}-01`, type: 'expense', amount: 0, category: 'Food', source: '', fundId: null, onCard: false, notes: '' })
  const saveFin = (row: FinancialGoal, patch: Partial<FinancialGoal>) => void put('financialGoals', { ...row, ...patch })
  const stat = (label: string, value: number, note?: string, bad?: boolean) => (
    <div className="rounded-2xl border border-line bg-surface p-4">
      <p className="text-xs text-muted">{label}</p>
      <p className={`text-xl font-semibold ${bad ? 'text-coral' : ''}`}>{vnd(value)}</p>
      {note && <p className="text-xs text-muted">{note}</p>}
    </div>
  )

  return (
    <>
      <PageHeader title={t('finance')}>
        <select aria-label={t('month')} className="input !w-40" value={month} onChange={(e) => setMonth(e.target.value)}>
          {[...new Set([...data.transactions.map((x) => monthOf(x.date)), ...months])].sort().map((m) => <option key={m} value={m}>{fmt(m, { month: 'long', year: 'numeric' })}</option>)}
        </select>
        <Button variant="primary" onClick={() => setEditing(blank())}>{t('addTx')}</Button>
      </PageHeader>

      <h2 className="mb-2 text-sm font-semibold">{t('actual')}</h2>
      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stat(t('income'), s.income, `${t('target')}: ≥ ${vnd(incomeTarget)}`)}
        {stat(t('expense'), s.expense, `${t('target')}: < ${vnd(limit)}`, limit > 0 && s.expense >= limit)}
        {stat(t('cashFlow'), s.cashFlow, undefined, s.cashFlow < 0)}
        {stat(t('savedSoFar'), saved, `${t('target')}: ${vnd(savingsTarget)}`)}
      </div>

      <div className="grid items-start gap-4 lg:grid-cols-2">
        <Card title={t('transactions')} className="lg:col-span-2">
          {!tx.length && <Empty>{t('noRecords')}</Empty>}
          <ul className="divide-y divide-line">
            {tx.map((x) => (
              <li key={x.id} className="flex items-center gap-3 py-2 text-sm">
                <span className="w-16 text-muted">{fmt(x.date)}</span>
                <span className="min-w-0 flex-1 truncate">{t(x.type)} · {x.type === 'expense' ? label(x.category) : x.type === 'income' ? x.source : label(funds.find((f) => f.id === x.fundId)?.name ?? '')} <span className="text-muted">{x.notes}</span></span>
                <span className="font-medium whitespace-nowrap">{vnd(x.amount)}</span>
                <Button size="sm" variant="ghost" onClick={() => setEditing(x)}>{t('edit')}</Button>
              </li>
            ))}
          </ul>
        </Card>

        <Card title={t('annualView')} className="lg:col-span-2">
          <p className="mb-1 text-sm">{t('savedSoFar')}: <strong>{vnd(saved)}</strong> / {vnd(savingsTarget)}</p>
          <Bar value={savingsTarget ? saved / savingsTarget : 0} label={t('savingsTarget')} tone="gold" />
          <div className="mt-3 grid gap-2 text-sm sm:grid-cols-3">
            <p>{t('income')}: {vnd(yearTotal('income'))}<span className="block text-xs text-muted">{progress.get('F02')?.current ?? 0} / 12 {t('monthsMet')}</span></p>
            <p>{t('expense')}: {vnd(yearTotal('expense'))}<span className="block text-xs text-muted">{progress.get('F08')?.current ?? 0} / 12 {t('monthsMet')}</span></p>
            <p>{t('repayment')}: {vnd(yearTotal('repayment'))}</p>
          </div>
        </Card>

        <Card title={t('funds')}>
          <ul className="space-y-4">
            {funds.map((f) => (
              <li key={f.id}>
                <div className="mb-1 flex justify-between text-sm"><span className="font-medium">{label(f.name)}</span><span>{vnd(fundBalance(f, data.transactions))}{f.opening === null && <span className="ml-1 text-xs text-muted">({t('openingBalance')}: {t('notEntered')})</span>}</span></div>
                <div className="grid grid-cols-2 gap-2">
                  <Money label={`${label(f.name)} · ${t('openingBalance')}`} value={f.opening} onSave={(opening) => saveFin(f, { opening })} />
                  <Money label={`${label(f.name)} · ${t('target')}`} value={f.target} onSave={(target) => saveFin(f, { target })} />
                </div>
                {f.target ? <div className="mt-2"><Bar value={fundBalance(f, data.transactions) / f.target} label={label(f.name)} tone="gold" /></div> : null}
                <label className="mt-1 flex items-center gap-2 text-xs text-muted"><input type="checkbox" checked={f.countsToSavings} onChange={(e) => saveFin(f, { countsToSavings: e.target.checked })} />{t('countsSavings')}</label>
              </li>
            ))}
          </ul>
        </Card>

        <div className="space-y-4">
          <Card title={t('debt')}>
            {debtRow && <Money label={t('openingDebt')} value={debtRow.opening} onSave={(opening) => saveFin(debtRow, { opening })} />}
            {debt.known || debt.total ? (
              <>
                <p className="mt-3 text-sm">{t('remaining')}: <strong>{vnd(debt.remaining)}</strong> · {t('paid')}: {vnd(debt.paid)}</p>
                {debt.total > 0 && <div className="mt-2"><Bar value={debt.paid / debt.total} label={t('debt')} /></div>}
              </>
            ) : <Empty>{t('notEntered')}</Empty>}
          </Card>
          <Card title={t('target')}>
            <div className="grid grid-cols-2 gap-2">
              <Money label={t('incomeTarget')} value={incomeTarget} onSave={(v) => void put('metrics', { ...metric('F02'), target: v })} />
              <Money label={t('spendLimit')} value={limit} onSave={(v) => void put('metrics', { ...metric('F08'), target: v })} />
              <Money label={t('savingsTarget')} value={savingsTarget} onSave={(v) => void put('metrics', { ...metric('F03'), target: v })} />
              <Money label={t('scenario')} value={data.settings.incomeScenario} onSave={(v) => void updateSettings({ incomeScenario: v ?? 0 })} />
            </div>
          </Card>
          <Card title={t('forecast')} className="border-dashed">
            <p className="text-xl font-semibold text-muted">≈ {vnd(projected)}</p>
            <p className="mt-1 text-xs text-muted">{t('forecastNote')}</p>
            <label className="mt-2 flex items-center gap-2 text-sm"><input type="checkbox" checked={useScenario} onChange={(e) => setUseScenario(e.target.checked)} />{t('useScenario')}</label>
          </Card>
        </div>

        <Card title={t('budgets')}>
          <ul className="space-y-2">
            {data.financialGoals.filter((f) => f.kind === 'budget').map((f) => {
              const used = s.byCategory[f.name] ?? 0
              return (
                <li key={f.id}>
                  <div className="flex items-center gap-2 text-sm">
                    <span className="flex-1">{label(f.name)}</span>
                    <span className={f.target !== null && used > f.target ? 'text-coral' : ''}>{vnd(used)}</span>
                    <input key={String(f.target)} type="number" min={0} aria-label={`${label(f.name)} ${t('limit')}`} placeholder={t('limit')} className="input !w-32" defaultValue={f.target ?? ''} onBlur={(e) => saveFin(f, { target: numberOrNull(e.target.value) })} />
                    <button type="button" className="px-1 text-muted" aria-label={`${t('delete')} ${label(f.name)}`} onClick={() => window.confirm(t('confirmDelete')) && void remove('financialGoals', f.id)}>×</button>
                  </div>
                  {f.target ? <Bar value={used / f.target} label={label(f.name)} tone={used > f.target ? 'coral' : 'primary'} /> : null}
                </li>
              )
            })}
          </ul>
          <div className="mt-3 flex gap-2">
            <input className="input" aria-label={t('addCategory')} placeholder={t('addCategory')} value={category} onChange={(e) => setCategory(e.target.value)} />
            <Button onClick={() => { const name = category.trim(); if (name && !data.financialGoals.some((f) => f.kind === 'budget' && f.name === name)) void put('financialGoals', { id: newId(), kind: 'budget', name, target: null, opening: null, countsToSavings: false, goalId: null, purchasedDate: '' }); setCategory('') }}>{t('add')}</Button>
          </div>
        </Card>

        <Card title={t('purchases')}>
          {data.financialGoals.filter((f) => f.kind === 'purchase').map((f) => (
            <div key={f.id} className="mb-4">
              <p className="mb-1 text-sm font-medium">{label(f.name)}</p>
              <div className="grid grid-cols-2 gap-2">
                <Money label={`${label(f.name)} · ${t('price')}`} value={f.target} onSave={(target) => saveFin(f, { target })} />
                <Field label={`${label(f.name)} · ${t('bought')}`}><input type="date" max={today} className="input" value={f.purchasedDate} onChange={(e) => saveFin(f, { purchasedDate: e.target.value })} /></Field>
              </div>
            </div>
          ))}
          <div className="flex gap-2">
            <input className="input" aria-label={t('purchases')} placeholder={t('purchases')} value={purchase} onChange={(e) => setPurchase(e.target.value)} />
            <Button onClick={() => { if (purchase.trim()) void put('financialGoals', { id: newId(), kind: 'purchase', name: purchase.trim(), target: null, opening: null, countsToSavings: false, goalId: null, purchasedDate: '' }); setPurchase('') }}>{t('add')}</Button>
          </div>
        </Card>
      </div>

      <div className="mt-4"><Suspense fallback={<Empty>{t('loading')}</Empty>}><FinanceCharts /></Suspense></div>

      {editing && <TxDialog key={editing.id} tx={editing} exists={data.transactions.some((x) => x.id === editing.id)} onClose={() => setEditing(null)} />}
    </>
  )
}

function TxDialog({ tx, exists, onClose }: { tx: FinancialTransaction; exists: boolean; onClose: () => void }) {
  const { data, t, lang } = useApp()
  const [x, setX] = useState(tx)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const set = (patch: Partial<FinancialTransaction>) => { setX({ ...x, ...patch }); setError('') }
  const funds = data.financialGoals.filter((f) => f.kind === 'fund')
  const needsFund = x.type === 'saving' || x.type === 'withdrawal'

  async function save() {
    if (!(x.amount > 0)) return setError(t('amountRequired'))
    if (!x.date) return setError(t('date'))
    setSaving(true)
    await put('transactions', { ...x, fundId: needsFund ? (x.fundId ?? funds[0]?.id ?? null) : null, onCard: x.type === 'expense' && x.onCard })
    onClose()
  }
  return (
    <Modal title={t('addTx')} onClose={onClose} closeLabel={t('close')}>
      <form className="grid grid-cols-2 gap-3" onSubmit={(e) => { e.preventDefault(); void save() }}>
        <Field label={t('type')}><select className="input" value={x.type} onChange={(e) => set({ type: e.target.value as TransactionType })}>{TYPES.map((v) => <option key={v} value={v}>{t(v)}</option>)}</select></Field>
        <Field label={t('amount')}><input autoFocus type="number" min={0} className="input" value={x.amount || ''} onChange={(e) => set({ amount: Number(e.target.value) })} /></Field>
        <Field label={t('date')}><input type="date" className="input" value={x.date} onChange={(e) => set({ date: e.target.value })} /></Field>
        {x.type === 'expense' && <Field label={t('category')}><select className="input" value={x.category} onChange={(e) => set({ category: e.target.value })}>{data.financialGoals.filter((f) => f.kind === 'budget').map((f) => <option key={f.id} value={f.name}>{lang === 'vi' ? (SEEDED_NAMES_VI[f.name] ?? f.name) : f.name}</option>)}</select></Field>}
        {x.type === 'income' && (
          <Field label={t('source')}>
            <input className="input" list="sources" value={x.source} onChange={(e) => set({ source: e.target.value })} />
            <datalist id="sources">{[...new Set(data.transactions.map((v) => v.source).filter(Boolean))].map((v) => <option key={v} value={v} />)}</datalist>
          </Field>
        )}
        {needsFund && <Field label={t('fund')}><select className="input" value={x.fundId ?? funds[0]?.id ?? ''} onChange={(e) => set({ fundId: e.target.value })}>{funds.map((f) => <option key={f.id} value={f.id}>{lang === 'vi' ? (SEEDED_NAMES_VI[f.name] ?? f.name) : f.name}</option>)}</select></Field>}
        {x.type === 'expense' && <label className="col-span-2 flex items-center gap-2 text-sm"><input type="checkbox" checked={x.onCard} onChange={(e) => set({ onCard: e.target.checked })} />{t('onCard')}</label>}
        <Field label={t('notes')} className="col-span-2"><input className="input" value={x.notes} onChange={(e) => set({ notes: e.target.value })} /></Field>
        {error && <p role="alert" className="col-span-2 text-sm text-coral">{error}</p>}
        <div className="col-span-2 flex justify-end gap-2">
          {exists && <Button variant="danger" className="mr-auto" onClick={() => window.confirm(t('confirmDelete')) && void remove('transactions', x.id).then(onClose)}>{t('delete')}</Button>}
          <button type="submit" className="min-h-10 rounded-lg bg-primary px-4 text-sm font-medium text-on-primary disabled:opacity-50" disabled={saving}>{t('save')}</button>
        </div>
      </form>
    </Modal>
  )
}
