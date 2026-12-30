import { dateRange, weekday } from './dates'
import type { ActivityLog, CalendarEvent, RecurringSchedule } from './types'

export interface Occurrence { schedule: RecurringSchedule; templateId: string; date: string }

export function occurrences(schedules: RecurringSchedule[], from: string, to: string): Occurrence[] {
  const out: Occurrence[] = []
  for (const date of dateRange(from, to)) {
    const wd = weekday(date)
    const dom = Number(date.slice(8))
    for (const s of schedules) {
      if (!s.active || date < s.startDate || date > s.endDate) continue
      if (s.freq === 'daily' || (s.freq === 'weekly' && s.weekdays.includes(wd)) || (s.freq === 'monthly' && s.monthDays.includes(dom)))
        out.push({ schedule: s, templateId: s.templateId, date })
    }
  }
  return out
}

/** A scheduled slot is done only when a completed record exists. Scheduling alone never counts. */
export const isDone = (o: Occurrence, logs: ActivityLog[]) => logs.some((l) => l.status === 'completed' && l.templateId === o.templateId && l.date === o.date)

export function eventsOn(events: CalendarEvent[], date: string): CalendarEvent[] {
  return events
    .filter((e) => e.date === date || (e.repeatWeekly && date > e.date && (!e.until || date <= e.until) && weekday(date) === weekday(e.date)))
    .sort((a, b) => a.time.localeCompare(b.time))
}
