import type { ActivityGoalLink, ActivityLog } from './types'

type Matchable = Pick<ActivityLog, 'templateId' | 'subActionIds' | 'tags' | 'contactIds' | 'goalIds' | 'excludedGoalIds'>

export function linkApplies(link: ActivityGoalLink, log: Matchable): boolean {
  if (link.templateId !== log.templateId) return false
  if (link.subActionId && !log.subActionIds.includes(link.subActionId)) return false
  if (link.tagsAny.length && !link.tagsAny.some((t) => log.tags.includes(t))) return false
  if (link.requiresContact && log.contactIds.length === 0) return false
  return true
}

/** Goals one record contributes to. A goal appears at most once. */
export function goalsForLog(log: Matchable, links: ActivityGoalLink[]): string[] {
  const out = new Set(log.goalIds)
  for (const link of links) if (linkApplies(link, log)) out.add(link.goalId)
  for (const id of log.excludedGoalIds) out.delete(id)
  return [...out].sort()
}

export function signature(log: ActivityLog): string {
  const s = (a: string[]) => [...a].sort().join(',')
  return [log.templateId, log.status, log.date, log.durationMin, s(log.subActionIds), s(log.tags), s(log.contactIds), s(log.goalIds), log.tripId ?? '', log.fields.sleepTime ?? '', log.fields.distanceKm ?? '', log.fields.eventName ?? ''].join('|')
}

export const findDuplicate = (log: ActivityLog, logs: ActivityLog[]) => logs.find((l) => l.id !== log.id && signature(l) === signature(log))

/** True when a bedtime is before the cutoff. Times before noon belong to the following night. */
export function sleptBefore(sleepTime: string, cutoff: string): boolean {
  const night = (t: string) => {
    const [h = 0, m = 0] = t.split(':').map(Number)
    return (h < 12 ? h + 24 : h) * 60 + m
  }
  return night(sleepTime) < night(cutoff)
}
