import { goalsForLog, sleptBefore } from './activity'
import { addDaysIso, completedWeeks, monthEnd, monthOf, monthsOfYear, weekStart, yearFraction } from './dates'
import { debtState, monthSummary, savingsTotal } from './finance'
import type { ActivityLog, Goal, GoalMetric, Snapshot } from './types'

export type Status = 'not_started' | 'planned' | 'on_track' | 'behind' | 'completed' | 'exempted'

export interface Contribution { key: string; date: string; logId?: string; label: string; contactIds?: string[] }

export interface Progress {
  goalId: string
  status: Status
  current: number
  target: number | null
  unit: 'count' | 'percent' | 'vnd' | 'months' | 'contacts' | 'places'
  /** 0..1, or null when there is no basis for a percentage. */
  ratio: number | null
  period?: { current: number; target: number; kind: 'week' | 'month'; met: number; elapsed: number }
  contributions: Contribution[]
  /** A translation key naming what the person still needs to enter. */
  needs?: 'needTarget' | 'needDebt' | 'needApproval' | 'needSleep'
  /** Left out of success rates (external outcome, optional, exempted). */
  excluded: boolean
}

const distinct = <T>(xs: T[]) => [...new Set(xs)]

export function computeProgress(data: Snapshot, today: string): Map<string, Progress> {
  const year = data.settings.planYear
  const from = `${year}-01-01`
  const to = `${year}-12-31`
  const inYear = (d: string) => d >= from && d <= to
  const fraction = yearFraction(today, year)
  const over = today > to

  const done = new Map<string, ActivityLog[]>()
  const planned = new Set<string>()
  for (const log of data.logs) {
    if (!inYear(log.date)) continue
    for (const goalId of goalsForLog(log, data.links)) {
      if (log.status === 'planned') planned.add(goalId)
      if (log.status !== 'completed' || log.date > today) continue
      const list = done.get(goalId)
      if (list) list.push(log)
      else done.set(goalId, [log])
    }
  }
  const templateName = new Map(data.templates.map((t) => [t.id, t.name[data.settings.language]]))
  const contactById = new Map(data.contacts.map((c) => [c.id, c]))
  const metricByGoal = new Map(data.metrics.map((m) => [m.goalId, m]))

  return new Map(
    data.goals.map((goal) => {
      const metric = metricByGoal.get(goal.id)
      if (!metric) throw new Error(`Goal ${goal.id} has no metric`)
      return [goal.id, one(goal, metric)]
    }),
  )

  function one(goal: Goal, metric: GoalMetric): Progress {
    const logs = done.get(goal.id) ?? []
    const contributions: Contribution[] = logs.map((l) => ({
      key: l.id,
      date: l.date,
      logId: l.id,
      label: (l.templateId && templateName.get(l.templateId)) || l.notes || '✓',
      contactIds: l.contactIds,
    }))
    const unapproved = goal.id === 'H04' && !data.settings.supplementsApproved
    const excluded = goal.optional || metric.type === 'external' || goal.state !== 'active' || unapproved
    const base: Progress = { goalId: goal.id, status: 'not_started', current: 0, target: metric.annualTarget, unit: 'count', ratio: null, contributions, excluded }

    const result = measure(goal, metric, base, logs)
    result.contributions.sort((a, b) => b.date.localeCompare(a.date))
    if (result.ratio === null && result.target && result.unit !== 'percent') result.ratio = Math.min(1, result.current / result.target)
    if (goal.state !== 'active') result.status = 'exempted'
    else if (unapproved) Object.assign(result, { status: 'exempted', needs: 'needApproval' })
    return result
  }

  /** Accumulating goals: behind when clearly short of an even pace through the year. */
  function pace(current: number, target: number | null, isPlanned: boolean): Status {
    if (target !== null && current >= target) return 'completed'
    const expected = target === null ? 0 : Math.floor(target * fraction * 0.8)
    if (current < expected) return 'behind'
    if (current > 0) return 'on_track'
    return isPlanned ? 'planned' : 'not_started'
  }

  function measure(goal: Goal, metric: GoalMetric, p: Progress, logs: ActivityLog[]): Progress {
    const source = metric.source
    const isPlanned = planned.has(goal.id)

    if (metric.type === 'external') return { ...p, current: logs.length, status: logs.length ? 'completed' : 'not_started' }

    if (source.kind === 'sleep' || metric.type === 'daily') {
      // Percentage of recorded days that met the target. Unrecorded days are unknown, not failures.
      const days = new Map<string, boolean>()
      if (source.kind === 'sleep') {
        for (const l of data.logs) {
          if (l.status !== 'completed' || !l.fields.sleepTime || !inYear(l.date) || l.date > today) continue
          days.set(l.date, sleptBefore(l.fields.sleepTime, metric.cutoff ?? '00:00'))
        }
        p.contributions = [...days].filter(([, ok]) => ok).map(([date]) => ({ key: date, date, label: '✓' }))
      } else {
        const templates = new Set(data.links.filter((l) => l.goalId === goal.id).map((l) => l.templateId))
        for (const l of data.logs)
          if (l.status === 'completed' && inYear(l.date) && l.date <= today && l.templateId && templates.has(l.templateId)) days.set(l.date, days.get(l.date) ?? false)
        for (const l of logs) days.set(l.date, true)
      }
      const met = [...days.values()].filter(Boolean).length
      const pct = days.size ? Math.round((met / days.size) * 100) : 0
      const status: Status = !days.size ? (isPlanned ? 'planned' : 'not_started')
        : metric.target === null ? 'on_track'
        : pct >= metric.target ? (over ? 'completed' : 'on_track') : 'behind'
      return { ...p, current: pct, target: metric.target, unit: 'percent', ratio: days.size ? pct / 100 : null, status, needs: metric.target === null ? 'needTarget' : source.kind === 'sleep' && !days.size ? 'needSleep' : undefined }
    }

    if (source.kind === 'appointment') {
      const relevant = data.events.filter((e) => e.type === 'medical' && inYear(e.date) && (source.medical === 'any' || e.medicalKind === source.medical))
      const attended = relevant.filter((e) => e.status === 'attended')
      const missed = relevant.filter((e) => e.status === 'missed')
      const scheduled = isPlanned || relevant.some((e) => e.status === 'scheduled')
      const records = [...attended.map((e) => ({ key: e.id, date: e.date, label: e.title })), ...p.contributions]
      if (source.medical === 'any') {
        const total = records.length + missed.length
        const pct = total ? Math.round((records.length / total) * 100) : 0
        const status: Status = !total ? (scheduled ? 'planned' : 'not_started') : pct >= (metric.target ?? 100) ? (over ? 'completed' : 'on_track') : 'behind'
        return { ...p, contributions: records, current: pct, target: metric.target, unit: 'percent', ratio: total ? pct / 100 : null, status }
      }
      const status = missed.length && (metric.annualTarget === null || records.length < metric.annualTarget) ? 'behind' : pace(records.length, metric.annualTarget, scheduled)
      return { ...p, contributions: records, current: records.length, status, needs: metric.annualTarget === null ? 'needTarget' : undefined }
    }

    if (source.kind === 'finance') return finance(metric, source.measure, p)

    if (source.kind === 'destinations') {
      const visited = new Set<string>()
      let missedPlan = false
      let hasPlan = false
      const records: Contribution[] = []
      for (const trip of data.trips) {
        const stops = data.destinations.filter((d) => d.tripId === trip.id && source.keys.includes(d.key))
        if (!stops.length || trip.status === 'cancelled') continue
        const date = trip.actualStart || trip.plannedStart || `${trip.month}-01`
        if (!inYear(date)) continue
        if (trip.status === 'completed' && date <= today) {
          stops.forEach((s) => visited.add(s.key))
          records.push({ key: trip.id, date, label: trip.name })
        } else {
          hasPlan = true
          if (monthEnd(trip.month) < today) missedPlan = true
        }
      }
      const target = source.mode === 'all' ? source.keys.length : 1
      const current = Math.min(visited.size, target)
      const status: Status = current >= target ? 'completed' : missedPlan || over ? 'behind' : current > 0 ? 'on_track' : hasPlan ? 'planned' : 'not_started'
      return { ...p, contributions: records, current, target, unit: 'places', status }
    }

    if (source.kind === 'trips') {
      const trips = data.trips.filter((t) => t.status !== 'cancelled' && (source.purpose === 'any' || t.purposes.includes(source.purpose)))
      const completed = trips.filter((t) => t.status === 'completed' && inYear(t.actualStart || t.plannedStart || `${t.month}-01`))
      const ids = new Set(completed.map((t) => t.id))
      const records = [
        ...completed.map((t) => ({ key: t.id, date: t.actualStart || t.plannedStart || `${t.month}-01`, label: t.name })),
        // Activity records on a counted trip are the same trip, not a second one.
        ...p.contributions.filter((c) => !ids.has(data.logs.find((l) => l.id === c.logId)?.tripId ?? '')),
      ]
      return { ...p, contributions: records, current: records.length, status: pace(records.length, metric.annualTarget, isPlanned || trips.length > 0) }
    }

    if (metric.type === 'weekly' || metric.type === 'monthly') {
      const kind = metric.type === 'weekly' ? 'week' : 'month'
      const bucket = kind === 'week' ? weekStart : monthOf
      const count = (xs: ActivityLog[]) => (metric.countBy === 'day' ? distinct(xs.map((l) => l.date)).length : xs.length)
      const per = metric.target ?? 1
      const elapsed = kind === 'week' ? completedWeeks(today, year) : monthsOfYear(year).filter((m) => monthEnd(m) < today)
      const met = elapsed.filter((k) => count(logs.filter((l) => bucket(l.date) === k)) >= per).length
      const current = count(logs)
      return {
        ...p,
        current,
        period: { current: count(logs.filter((l) => bucket(l.date) === bucket(today))), target: per, kind, met, elapsed: elapsed.length },
        status: pace(current, metric.annualTarget, isPlanned),
      }
    }

    if (metric.type === 'max_count') {
      const current = logs.length
      const limit = metric.annualTarget ?? 0
      const status: Status = current > limit ? 'behind' : over ? 'completed' : fraction > 0 ? 'on_track' : 'not_started'
      return { ...p, current, ratio: limit ? Math.min(1, current / limit) : null, status }
    }

    if (metric.type === 'monthly_reflection') {
      const months = distinct(logs.map((l) => monthOf(l.date))).length
      return { ...p, current: months, unit: 'months', status: pace(months, metric.annualTarget, isPlanned) }
    }

    if (metric.type === 'checklist') {
      const items = metric.checklist ?? []
      const current = items.filter((i) => i.done).length
      const target = items.length || null
      const linked = data.projects.some((x) => x.goalId === goal.id && x.status === 'active')
      return { ...p, current, target, status: target && current >= target ? 'completed' : over ? 'behind' : current ? 'on_track' : linked || isPlanned ? 'planned' : 'not_started' }
    }

    if (metric.type === 'milestone') {
      const projects = data.projects.filter((x) => x.goalId === goal.id)
      const records = [
        ...p.contributions,
        ...projects.filter((x) => x.status === 'done' && inYear(x.completedDate)).map((x) => ({ key: x.id, date: x.completedDate, label: x.title })),
        ...data.financialGoals.filter((f) => f.goalId === goal.id && f.kind === 'purchase' && inYear(f.purchasedDate)).map((f) => ({ key: f.id, date: f.purchasedDate, label: f.name })),
      ]
      const achieved = records.length > 0
      const linked = projects.some((x) => x.status === 'active')
      const overdue = projects.some((x) => x.status === 'active' && x.targetDate && x.targetDate < today)
      return { ...p, contributions: records, current: achieved ? 1 : 0, target: 1, status: achieved ? 'completed' : overdue || over ? 'behind' : linked || isPlanned ? 'planned' : 'not_started' }
    }

    // annual_count
    const current =
      metric.countBy === 'contact' ? uniqueContacts(goal, metric, logs)
      : metric.countBy === 'day' ? distinct(logs.map((l) => l.date)).length
      : logs.length
    return { ...p, current, unit: metric.countBy === 'contact' ? 'contacts' : 'count', status: pace(current, metric.annualTarget, isPlanned) }
  }

  function uniqueContacts(goal: Goal, metric: GoalMetric, logs: ActivityLog[]): number {
    const ids = new Set(logs.flatMap((l) => l.contactIds))
    // Meaningful conversations noted directly on a contact also count towards connection goals.
    if (goal.id === 'R06')
      for (const i of data.interactions) if (i.meaningful && !i.logId && inYear(i.date) && i.date <= today) ids.add(i.contactId)
    const wanted = metric.locationFilter?.trim().toLowerCase()
    return [...ids].filter((id) => {
      const c = contactById.get(id)
      return c && (!wanted || c.location.toLowerCase().includes(wanted))
    }).length
  }

  function finance(metric: GoalMetric, measure: 'income' | 'expense' | 'savings' | 'debt', p: Progress): Progress {
    const tx = data.transactions
    if (measure === 'savings') {
      const current = savingsTotal(data.financialGoals, tx, today < from ? from : today)
      const target = metric.target ?? 0
      const touched = current > 0
      const status: Status = target && current >= target ? 'completed' : !touched ? 'not_started' : current < target * fraction * 0.8 ? 'behind' : 'on_track'
      return { ...p, current, target, unit: 'vnd', status }
    }
    if (measure === 'debt') {
      const d = debtState(data.financialGoals.find((f) => f.kind === 'debt'), tx, today)
      const status: Status = !d.known && !d.total ? 'not_started' : d.known && d.remaining === 0 ? 'completed' : over ? 'behind' : d.paid > 0 ? 'on_track' : 'planned'
      return { ...p, current: Math.min(d.paid, d.total), target: d.total || null, unit: 'vnd', status, needs: d.known ? undefined : 'needDebt', ratio: d.known && d.total === 0 ? 1 : null }
    }
    const limit = metric.target ?? 0
    const summaries = monthsOfYear(data.settings.planYear).map((m) => monthSummary(tx, m)).filter((s) => s.month <= monthOf(today))
    // Spending can only be judged once a month is over; income is met as soon as it arrives.
    const judged = summaries.filter((s) => (measure === 'income' ? s.hasIncome : s.hasExpense && monthEnd(s.month) < today))
    const good = judged.filter((s) => (measure === 'income' ? s.income >= limit : s.expense < limit))
    const annual = metric.annualTarget ?? 12
    const ended = judged.filter((s) => monthEnd(s.month) < today)
    const failing = ended.filter((s) => !good.includes(s)).length
    const status: Status = good.length >= annual ? 'completed' : !judged.length ? 'not_started' : failing > annual - good.length || failing > good.length ? 'behind' : 'on_track'
    return { ...p, current: good.length, target: annual, unit: 'months', status, contributions: good.map((s) => ({ key: s.month, date: `${s.month}-01`, label: s.month })) }
  }
}

export interface Summary { completed: number; controllable: number; byCategory: Record<string, { completed: number; controllable: number; onTrack: number; behind: number }> }

export function summarize(goals: Goal[], progress: Map<string, Progress>): Summary {
  const out: Summary = { completed: 0, controllable: 0, byCategory: {} }
  for (const g of goals) {
    const c = (out.byCategory[g.categoryId] ??= { completed: 0, controllable: 0, onTrack: 0, behind: 0 })
    const p = progress.get(g.id)
    if (!p || p.excluded || p.status === 'exempted') continue
    out.controllable++
    c.controllable++
    if (p.status === 'completed') { out.completed++; c.completed++ }
    if (p.status === 'on_track') c.onTrack++
    if (p.status === 'behind') c.behind++
  }
  return out
}

/** Share of weekly targets met over the last finished weeks (0..100), or null with nothing to judge. */
export function habitConsistency(data: Snapshot, progress: Map<string, Progress>, today: string, weeks = 4): number | null {
  const recent = completedWeeks(today, data.settings.planYear).slice(-weeks)
  if (!recent.length || !data.logs.some((l) => l.status === 'completed' && l.date >= `${data.settings.planYear}-01-01`)) return null
  const values = weeklyScores(data, progress, recent)
  return values.length ? Math.round((values.reduce((s, v) => s + v.score, 0) / values.length) * 100) : null
}

export function weeklyScores(data: Snapshot, progress: Map<string, Progress>, mondays: string[]): { week: string; score: number }[] {
  const habits = data.metrics.filter((m) => m.type === 'weekly' && !progress.get(m.goalId)?.excluded)
  if (!habits.length) return []
  return mondays.map((week) => {
    const end = addDaysIso(week, 6)
    const score = habits.reduce((sum, m) => {
      const inWeek = (progress.get(m.goalId)?.contributions ?? []).filter((c) => c.date >= week && c.date <= end)
      const n = m.countBy === 'day' ? distinct(inWeek.map((c) => c.date)).length : inWeek.length
      return sum + Math.min(1, n / (m.target || 1))
    }, 0)
    return { week, score: score / habits.length }
  })
}
