import { goalsForLog } from './activity'
import type { Snapshot } from './types'

export function toCsv(rows: (string | number | boolean | null | undefined)[][]): string {
  const cell = (v: unknown) => {
    let s = v == null ? '' : String(v)
    // Stop spreadsheet programs from running cell text as a formula.
    if (typeof v === 'string' && /^[=+\-@\t\r]/.test(s)) s = `'${s}`
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
  }
  return rows.map((r) => r.map(cell).join(',')).join('\r\n')
}

const logRows = (data: Snapshot, habitsOnly: boolean) => {
  const habitTemplates = new Set(data.schedules.filter((s) => s.freq !== 'monthly').map((s) => s.templateId))
  return [...data.logs]
    .filter((l) => !habitsOnly || (l.templateId && habitTemplates.has(l.templateId)))
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((l) => {
      const t = data.templates.find((x) => x.id === l.templateId)
      return [
        l.date, t?.name.en ?? 'Goal record', l.status, l.durationMin,
        l.subActionIds.map((id) => t?.subActions.find((s) => s.id === id)?.label.en ?? id).join('; '),
        l.tags.join('; '), l.fields.sleepTime, l.fields.distanceKm, goalsForLog(l, data.links).join(' '), l.notes,
      ]
    })
}
const LOG_HEAD = ['date', 'activity', 'status', 'minutes', 'completed steps', 'tags', 'sleep time', 'distance km', 'goals', 'notes']

export const activityCsv = (data: Snapshot) => toCsv([LOG_HEAD, ...logRows(data, false)])
export const habitCsv = (data: Snapshot) => toCsv([LOG_HEAD, ...logRows(data, true)])
export const financeCsv = (data: Snapshot) =>
  toCsv([
    ['date', 'type', 'amount VND', 'category', 'source', 'fund', 'on card', 'notes'],
    ...[...data.transactions].sort((a, b) => a.date.localeCompare(b.date)).map((t) => [t.date, t.type, t.amount, t.category, t.source, data.financialGoals.find((f) => f.id === t.fundId)?.name, t.onCard, t.notes]),
  ])
