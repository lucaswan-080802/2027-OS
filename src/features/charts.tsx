import type { ReactNode } from 'react'
import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, PolarAngleAxis, PolarGrid, PolarRadiusAxis, Radar, RadarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useApp } from '../app/data'
import { completedWeeks, monthEnd, monthOf, monthsOfYear } from '../domain/dates'
import { summarize, weeklyScores } from '../domain/engine'
import { debtState, monthSummary, savingsTotal, shortVnd } from '../domain/finance'
import { Card, Empty } from '../ui'
import { useDateText } from './shared'

const axis = { stroke: 'var(--muted)', fontSize: 11, tickLine: false }
const grid = <CartesianGrid stroke="var(--line)" vertical={false} />
/** Legend and table text stay in text colours; only the mark beside them carries the series colour. */
const legend = <Legend formatter={(v) => <span style={{ color: 'var(--ink)' }}>{v}</span>} />

function ChartCard({ title, empty, columns, rows, children }: { title: string; empty: boolean; columns: string[]; rows: (string | number)[][]; children: ReactNode }) {
  const { t } = useApp()
  return (
    <Card title={title}>
      {empty ? <Empty>{t('noChart')}</Empty> : (
        <>
          <div className="h-60" role="img" aria-label={title}>{children}</div>
          <details className="mt-2 text-xs">
            <summary className="cursor-pointer text-muted">{t('table')}</summary>
            <table className="mt-2 w-full text-left">
              <thead><tr>{columns.map((c) => <th key={c} className="py-1 font-medium">{c}</th>)}</tr></thead>
              <tbody>{rows.map((r) => <tr key={r[0]} className="border-t border-line">{r.map((v, i) => <td key={i} className="py-1">{v}</td>)}</tr>)}</tbody>
            </table>
          </details>
        </>
      )}
    </Card>
  )
}

export function FinanceCharts() {
  const { data, today, t } = useApp()
  const fmt = useDateText()
  const year = data.settings.planYear
  const months = monthsOfYear(year).filter((m) => m <= monthOf(today))
  const label = (m: string) => fmt(m, { month: 'short' })
  const cash = months.map((m) => { const s = monthSummary(data.transactions, m); return { m: label(m), income: s.income, expense: s.expense } })
  const debtRow = data.financialGoals.find((f) => f.kind === 'debt')
  const hasDebt = debtState(debtRow, data.transactions).total > 0
  const balance = months.map((m) => ({ m: label(m), savings: savingsTotal(data.financialGoals, data.transactions, monthEnd(m)), ...(hasDebt ? { debt: debtState(debtRow, data.transactions, monthEnd(m)).remaining } : {}) }))
  const money = (v: unknown) => shortVnd(Number(v))
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <ChartCard title={t('chartCash')} empty={!cash.some((r) => r.income || r.expense)} columns={[t('month'), t('income'), t('expense')]} rows={cash.map((r) => [r.m, shortVnd(r.income), shortVnd(r.expense)])}>
        <ResponsiveContainer>
          <BarChart data={cash} barGap={2}>{grid}<XAxis dataKey="m" {...axis} /><YAxis {...axis} tickFormatter={money} width={40} /><Tooltip formatter={money} />{legend}
            <Bar dataKey="income" name={t('income')} fill="var(--chart-1)" radius={[4, 4, 0, 0]} maxBarSize={22} />
            <Bar dataKey="expense" name={t('expense')} fill="var(--chart-2)" radius={[4, 4, 0, 0]} maxBarSize={22} />
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>
      <ChartCard title={t('chartSavings')} empty={!balance.some((r) => r.savings || r.debt)} columns={[t('month'), t('savedSoFar'), t('debt')]} rows={balance.map((r) => [r.m, shortVnd(r.savings), r.debt === undefined ? '—' : shortVnd(r.debt)])}>
        <ResponsiveContainer>
          <LineChart data={balance}>{grid}<XAxis dataKey="m" {...axis} /><YAxis {...axis} tickFormatter={money} width={40} /><Tooltip formatter={money} />{legend}
            <Line dataKey="savings" name={t('savedSoFar')} stroke="var(--chart-1)" strokeWidth={2} dot={{ r: 4 }} />
            {hasDebt && <Line dataKey="debt" name={t('debt')} stroke="var(--chart-2)" strokeWidth={2} strokeDasharray="6 4" dot={{ r: 4 }} />}
          </LineChart>
        </ResponsiveContainer>
      </ChartCard>
    </div>
  )
}

export function GoalCharts() {
  const { data, progress, today, t, L } = useApp()
  const fmt = useDateText()
  const hasRecords = data.logs.some((l) => l.status === 'completed' && l.date >= `${data.settings.planYear}-01-01`)
  const weeks = weeklyScores(data, progress, completedWeeks(today, data.settings.planYear).slice(-12)).map((w) => ({ w: fmt(w.week), v: Math.round(w.score * 100) }))
  const summary = summarize(data.goals, progress)
  const cats = data.categories.map((c) => ({ name: L(c.name), v: summary.byCategory[c.id]?.completed ?? 0, of: summary.byCategory[c.id]?.controllable ?? 0 }))
  const places = data.metrics.filter((m) => m.source.kind === 'destinations').map((m) => ({ name: m.goalId, v: progress.get(m.goalId)?.current ?? 0, of: progress.get(m.goalId)?.target ?? 1 }))
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <ChartCard title={t('chartWeekly')} empty={!hasRecords || !weeks.length} columns={[t('week'), '%']} rows={weeks.map((w) => [w.w, w.v])}>
        <ResponsiveContainer>
          <BarChart data={weeks}>{grid}<XAxis dataKey="w" {...axis} /><YAxis {...axis} domain={[0, 100]} unit="%" width={40} /><Tooltip formatter={(v) => `${v}%`} />
            <Bar dataKey="v" name={t('consistency')} fill="var(--chart-1)" radius={[4, 4, 0, 0]} maxBarSize={28} />
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>
      <ChartCard title={t('chartCategory')} empty={!cats.some((c) => c.v)} columns={[t('category'), t('completed'), t('target')]} rows={cats.map((c) => [c.name, c.v, c.of])}>
        <ResponsiveContainer>
          <BarChart data={cats} layout="vertical"><CartesianGrid stroke="var(--line)" horizontal={false} /><XAxis type="number" domain={[0, 8]} allowDecimals={false} {...axis} /><YAxis type="category" dataKey="name" {...axis} width={100} /><Tooltip />
            <Bar dataKey="v" name={t('completed')} fill="var(--chart-1)" radius={[0, 4, 4, 0]} maxBarSize={16} />
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>
      <ChartCard title={t('chartTravel')} empty={!places.some((p) => p.v)} columns={[t('linkedGoal'), t('completed'), t('target')]} rows={places.map((p) => [p.name, p.v, p.of])}>
        <ResponsiveContainer>
          <BarChart data={places}>{grid}<XAxis dataKey="name" {...axis} /><YAxis allowDecimals={false} {...axis} width={28} /><Tooltip />
            <Bar dataKey="v" name={t('completed')} fill="var(--chart-1)" radius={[4, 4, 0, 0]} maxBarSize={28} />
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>
    </div>
  )
}

export function Wheel({ series }: { series: { name: string; scores: Record<string, number | undefined> }[] }) {
  const { data, t, L } = useApp()
  const points = data.categories.map((c) => ({ area: L(c.name), ...Object.fromEntries(series.map((s, i) => [`s${i}`, s.scores[c.id]])) }))
  return (
    <ChartCard title={t('wheel')} empty={!series.some((s) => Object.keys(s.scores).length)} columns={[t('category'), ...series.map((s) => s.name)]}
      rows={data.categories.map((c) => [L(c.name), ...series.map((s) => s.scores[c.id] ?? '—')])}>
      <ResponsiveContainer>
        <RadarChart data={points} outerRadius="70%">
          <PolarGrid stroke="var(--line)" /><PolarAngleAxis dataKey="area" tick={{ fill: 'var(--muted)', fontSize: 11 }} /><PolarRadiusAxis domain={[0, 10]} tick={false} axisLine={false} />
          {series.map((s, i) => <Radar key={i} dataKey={`s${i}`} name={s.name} stroke={`var(--chart-${i + 1})`} fill={`var(--chart-${i + 1})`} fillOpacity={i ? 0.05 : 0.25} strokeWidth={2} strokeDasharray={i ? '6 4' : undefined} />)}
          <Tooltip />{series.length > 1 && legend}
        </RadarChart>
      </ResponsiveContainer>
    </ChartCard>
  )
}
