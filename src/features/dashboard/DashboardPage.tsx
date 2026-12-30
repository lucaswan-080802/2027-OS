import { lazy, Suspense } from 'react'
import { Link } from 'react-router-dom'
import { useApp } from '../../app/data'
import { addDaysIso, dateRange, monthOf, weekStart } from '../../domain/dates'
import { habitConsistency, summarize } from '../../domain/engine'
import { debtState, monthSummary, savingsTotal, shortVnd } from '../../domain/finance'
import { eventsOn, isDone, occurrences } from '../../domain/schedule'
import { Bar, Button, Card, Empty, PageHeader } from '../../ui'
import { TemplateIcon, useDateText } from '../shared'

const GoalCharts = lazy(() => import('../charts').then((m) => ({ default: m.GoalCharts })))
const FinanceCharts = lazy(() => import('../charts').then((m) => ({ default: m.FinanceCharts })))

export function DashboardPage() {
  const { data, progress, today, t, L, openLog } = useApp()
  const fmt = useDateText()
  const year = data.settings.planYear

  const todays = occurrences(data.schedules, today, today).map((o) => ({ o, x: data.templates.find((v) => v.id === o.templateId)!, done: isDone(o, data.logs) }))
  const plannedToday = data.logs.filter((l) => l.status === 'planned' && l.date <= today).sort((a, b) => a.date.localeCompare(b.date))
  const next = todays.find((v) => !v.done)
  const events = eventsOn(data.events, today)
  const logTemplate = (id: string) => openLog({ templateId: id, durationMin: data.templates.find((x) => x.id === id)?.defaultDuration })

  const remaining = data.goals
    .map((g) => ({ g, p: progress.get(g.id)! }))
    .filter(({ p }) => today >= `${year}-01-01` && !p.excluded && p.period?.kind === 'week' && p.period.current < p.period.target)
    // Some goals appear twice on the board (yoga, journal); one line each is enough here.
    .filter((v, i, all) => all.findIndex((x) => x.g.title.en === v.g.title.en) === i)

  const summary = summarize(data.goals, progress)
  const consistency = habitConsistency(data, progress, today)

  const upcoming = [
    ...dateRange(today, addDaysIso(today, 30)).flatMap((d) => eventsOn(data.events, d).filter((e) => !e.repeatWeekly && e.status === 'scheduled').map((e) => ({ key: `${e.id}${d}`, date: d, label: e.title || t(`ev_${e.type}`), sub: fmt(d) }))),
    ...data.trips
      .filter((x) => !['completed', 'cancelled'].includes(x.status) && (x.plannedStart ? x.plannedStart >= today : x.month >= monthOf(today)))
      .map((x) => ({ key: x.id, date: x.plannedStart || `${x.month}-31`, label: x.name, sub: x.plannedStart ? fmt(x.plannedStart) : `${fmt(x.month, { month: 'long' })} · ${t('datesTbd')}` })),
  ].sort((a, b) => a.date.localeCompare(b.date)).slice(0, 5)

  const milestones = data.milestones
    .filter((m) => !m.done && data.projects.find((p) => p.id === m.projectId)?.status === 'active')
    .map((m) => ({ ...m, project: data.projects.find((p) => p.id === m.projectId)! }))
    .sort((a, b) => (a.dueDate || a.project.targetDate || '9999').localeCompare(b.dueDate || b.project.targetDate || '9999'))
    .filter((m, i, all) => all.findIndex((x) => x.projectId === m.projectId) === i)
    .slice(0, 4)

  // One column per week of the plan year, Monday at the top.
  const counts = new Map<string, number>()
  for (const l of data.logs) if (l.status === 'completed') counts.set(l.date, (counts.get(l.date) ?? 0) + 1)
  const days = dateRange(weekStart(`${year}-01-01`), addDaysIso(weekStart(`${year}-12-31`), 6))
  const shade = (n: number) => (n === 0 ? 'var(--sage)' : `color-mix(in oklab, var(--primary) ${Math.min(100, 30 + n * 23)}%, var(--sage))`)

  const thisMonth = monthSummary(data.transactions, monthOf(today))
  const savingsTarget = data.metrics.find((m) => m.goalId === 'F03')?.target ?? 0
  const saved = savingsTotal(data.financialGoals, data.transactions)
  const debt = debtState(data.financialGoals.find((f) => f.kind === 'debt'), data.transactions)

  return (
    <>
      <PageHeader title={t('overview')}><p className="text-sm text-muted">{fmt(today, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p></PageHeader>
      {today < `${year}-01-01` && <p className="mb-4 rounded-xl bg-gold-fill px-4 py-3 text-sm">{t('planStarts')}</p>}

      <div className="grid items-start gap-4 lg:grid-cols-3">
        <Card title={t('todayActivities')} className="lg:col-span-2">
          <div className="mb-4 rounded-xl bg-sage p-4">
            <p className="text-xs font-medium text-muted">{t('nextAction')}</p>
            {next ? (
              <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
                <p className="flex items-center gap-2 text-lg font-semibold"><TemplateIcon name={next.x.icon} size={20} />{L(next.x.name)}</p>
                <Button variant="primary" onClick={() => logTemplate(next.x.id)}>{t('log')}</Button>
              </div>
            ) : <p className="mt-1 text-lg font-semibold">{t('allClear')}</p>}
          </div>
          <ul className="divide-y divide-line">
            {events.map((e) => <li key={e.id} className="py-2 text-sm"><span className="text-muted">{e.time}</span> {e.title || t(`ev_${e.type}`)}</li>)}
            {todays.map(({ x, done }) => (
              <li key={x.id} className="flex items-center justify-between gap-2 py-2 text-sm">
                <span className={`flex items-center gap-2 ${done ? 'text-muted line-through' : ''}`}><TemplateIcon name={x.icon} />{L(x.name)}</span>
                {done ? <span className="text-xs text-primary">✓ {t('done')}</span> : <Button size="sm" onClick={() => logTemplate(x.id)} aria-label={`${t('log')} ${L(x.name)}`}>{t('log')}</Button>}
              </li>
            ))}
            {plannedToday.map((l) => {
              const x = data.templates.find((v) => v.id === l.templateId)
              const name = x ? L(x.name) : t('recordGoal')
              return (
                <li key={l.id} className="flex items-center justify-between gap-2 py-2 text-sm">
                  <span>{name} <span className={`text-xs ${l.date < today ? 'text-coral' : 'text-muted'}`}>{t('planned')} · {fmt(l.date)}</span></span>
                  <Button size="sm" onClick={() => openLog({ ...l, status: 'completed' })}>{t('markDone')}</Button>
                </li>
              )
            })}
          </ul>
          <p className="mt-4 mb-2 text-xs font-medium text-muted">{t('quickLog')}</p>
          <div className="flex flex-wrap gap-2">
            {data.templates.map((x) => <Button key={x.id} size="sm" onClick={() => logTemplate(x.id)}><TemplateIcon name={x.icon} size={14} />{L(x.name)}</Button>)}
          </div>
        </Card>

        <Card title={t('weekRemaining')}>
          {!remaining.length && <Empty>{today < `${year}-01-01` ? t('planStarts') : t('weekClear')}</Empty>}
          <ul className="space-y-2">
            {remaining.map(({ g, p }) => (
              <li key={g.id} className="flex justify-between gap-3 text-sm">
                <span>{L(g.title)}</span>
                <span className="whitespace-nowrap text-muted">{p.period!.current} / {p.period!.target}</span>
              </li>
            ))}
          </ul>
        </Card>

        <Card title={t('completedGoals')}>
          <p className="text-4xl font-semibold text-gold">{summary.completed}<span className="text-lg text-muted"> / {summary.controllable}</span></p>
        </Card>
        <Card title={t('consistency')}>
          <p className="text-4xl font-semibold text-primary">{consistency === null ? '—' : `${consistency}%`}</p>
          <p className="text-xs text-muted">{t(consistency === null ? 'consistencyEmpty' : 'consistencyNote')}</p>
        </Card>
        <Card title={t('money')} action={<Link className="text-sm text-primary underline" to="/finance">{t('finance')}</Link>}>
          <p className="text-sm">{t('savedSoFar')}: <strong>{shortVnd(saved)}</strong> / {shortVnd(savingsTarget)}</p>
          <div className="my-2"><Bar value={savingsTarget ? saved / savingsTarget : 0} label={t('savedSoFar')} tone="gold" /></div>
          <p className="text-sm text-muted">{t('thisMonth')}: {t('income')} {shortVnd(thisMonth.income)} · {t('expense')} {shortVnd(thisMonth.expense)}</p>
          <p className="text-sm text-muted">{t('debt')}: {debt.known || debt.total ? shortVnd(debt.remaining) : t('notEntered')}</p>
        </Card>

        <Card title={t('byCategory')} action={<Link className="text-sm text-primary underline" to="/mandala">{t('mandala')}</Link>}>
          <ul className="space-y-3">
            {data.categories.map((c) => {
              const s = summary.byCategory[c.id] ?? { completed: 0, controllable: 0, onTrack: 0, behind: 0 }
              return (
                <li key={c.id}>
                  <div className="mb-1 flex justify-between gap-2 text-sm">
                    <span>{L(c.name)}</span>
                    <span className="text-xs text-muted">{s.completed}/{s.controllable} ★{s.behind > 0 && <span className="text-coral"> · {s.behind} {t('behind').toLowerCase()}</span>}</span>
                  </div>
                  <Bar value={s.controllable ? s.completed / s.controllable : 0} label={L(c.name)} tone="gold" />
                </li>
              )
            })}
          </ul>
        </Card>
        <Card title={t('upcoming')}>
          {!upcoming.length && <Empty>{t('nothingUpcoming')}</Empty>}
          <ul className="space-y-2">{upcoming.map((u) => <li key={u.key} className="flex justify-between gap-3 text-sm"><span>{u.label}</span><span className="text-right text-muted">{u.sub}</span></li>)}</ul>
        </Card>
        <Card title={t('milestones')} action={<Link className="text-sm text-primary underline" to="/projects">{t('projects')}</Link>}>
          <ul className="space-y-3">
            {milestones.map((m) => {
              const due = m.dueDate || m.project.targetDate
              return (
                <li key={m.id} className="border-l-2 border-gold pl-3 text-sm">
                  <p className="font-medium">{m.project.title}</p>
                  <p className="text-muted">{m.title}{due && <span className={due < today ? 'text-coral' : ''}> · {due < today ? `${t('overdue')} ` : ''}{fmt(due)}</span>}</p>
                </li>
              )
            })}
          </ul>
        </Card>

        <Card title={t('heatmap')} className="lg:col-span-3">
          <div className="overflow-x-auto">
            <div className="grid w-max grid-flow-col grid-rows-7 gap-[3px]" role="img" aria-label={`${t('heatmap')} ${year}: ${[...counts].filter(([d]) => d.startsWith(String(year))).reduce((s, [, n]) => s + n, 0)} ${t('records')}`}>
              {days.map((d) => <div key={d} title={`${fmt(d)}: ${counts.get(d) ?? 0} ${t('records')}`} className={`size-3 rounded-[3px] ${d === today ? 'ring-1 ring-ink' : ''}`} style={{ background: shade(counts.get(d) ?? 0), visibility: d.startsWith(String(year)) ? undefined : 'hidden' }} />)}
            </div>
          </div>
        </Card>
      </div>

      <h2 className="mt-8 mb-3 text-lg font-semibold">{t('showCharts')}</h2>
      <Suspense fallback={<Empty>{t('loading')}</Empty>}>
        <div className="space-y-4"><GoalCharts /><FinanceCharts /></div>
      </Suspense>
    </>
  )
}
