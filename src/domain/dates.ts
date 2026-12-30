import { addDays, differenceInCalendarDays, endOfMonth, format, getISODay, parseISO, startOfWeek } from 'date-fns'

export const DEFAULT_TZ = 'Asia/Ho_Chi_Minh'

/** Calendar date "now" in the given timezone, as yyyy-MM-dd. */
export function todayIn(timezone = DEFAULT_TZ, now = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: timezone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now)
}
export const iso = (d: Date) => format(d, 'yyyy-MM-dd')
export const addDaysIso = (date: string, n: number) => iso(addDays(parseISO(date), n))
export const weekStart = (date: string) => iso(startOfWeek(parseISO(date), { weekStartsOn: 1 }))
export const weekday = (date: string) => getISODay(parseISO(date))
export const monthOf = (date: string) => date.slice(0, 7)
export const monthEnd = (month: string) => iso(endOfMonth(parseISO(`${month}-01`)))
export const monthsOfYear = (year: number) => Array.from({ length: 12 }, (_, i) => `${year}-${String(i + 1).padStart(2, '0')}`)
export const daysBetween = (from: string, to: string) => differenceInCalendarDays(parseISO(to), parseISO(from))
export function dateRange(from: string, to: string): string[] {
  const n = daysBetween(from, to)
  return Array.from({ length: Math.max(0, n + 1) }, (_, i) => addDaysIso(from, i))
}
export function yearFraction(today: string, year: number): number {
  const start = `${year}-01-01`
  const total = daysBetween(start, `${year}-12-31`) + 1
  return Math.min(1, Math.max(0, (daysBetween(start, today) + 1) / total))
}
/** Mondays of fully finished weeks that start inside the plan year. */
export function completedWeeks(today: string, year: number): string[] {
  let monday = weekStart(`${year}-01-01`)
  if (monday < `${year}-01-01`) monday = addDaysIso(monday, 7)
  const out: string[] = []
  while (monday <= `${year}-12-31` && addDaysIso(monday, 6) < today) {
    out.push(monday)
    monday = addDaysIso(monday, 7)
  }
  return out
}
