export type Lang = 'en' | 'vi'
export interface Bilingual { en: string; vi: string }

export type CategoryId = 'health' | 'spirituality' | 'environment' | 'career' | 'relationships' | 'habits' | 'finance' | 'travel'
export interface GoalCategory { id: CategoryId; order: number; name: Bilingual }

export type GoalState = 'active' | 'paused' | 'exempt' | 'not_applicable'
export interface Goal {
  id: string
  categoryId: CategoryId
  order: number
  title: Bilingual
  originalTitle?: string
  notes: string
  state: GoalState
  stateReason: string
  /** Optional goals are kept on the board but left out of success rates. */
  optional: boolean
}

export type MetricType =
  | 'daily' | 'weekly' | 'monthly' | 'annual_count' | 'financial'
  | 'max_count' | 'checklist' | 'milestone' | 'monthly_reflection' | 'external'

export type MetricSource =
  | { kind: 'activity' }
  | { kind: 'sleep' }
  | { kind: 'appointment'; medical: 'eye' | 'checkup' | 'any' }
  | { kind: 'finance'; measure: 'income' | 'expense' | 'savings' | 'debt' }
  | { kind: 'destinations'; keys: string[]; mode: 'any' | 'all' }
  | { kind: 'trips'; purpose: 'any' | 'business' }

export interface ChecklistItem { id: string; label: string; done: boolean }

export interface GoalMetric {
  id: string
  goalId: string
  type: MetricType
  source: MetricSource
  /** Per-period count, percentage (daily), or VND amount (financial). null = set from your own plan. */
  target: number | null
  annualTarget: number | null
  countBy: 'record' | 'day' | 'contact'
  /** Sleep goals: asleep before this clock time counts ("00:00" = midnight). */
  cutoff?: string
  /** Unique-contact goals: only contacts whose location contains this text. */
  locationFilter?: string
  checklist?: ChecklistItem[]
}

export interface SubAction { id: string; label: Bilingual }
export interface ActivityTemplate {
  id: string
  order: number
  name: Bilingual
  icon: string
  defaultDuration: number
  subActions: SubAction[]
  tags: string[]
  fields: ('sleepTime' | 'distanceKm' | 'finishTime' | 'eventName')[]
}

export interface ActivityGoalLink {
  id: string
  templateId: string
  goalId: string
  subActionId: string | null
  /** Empty = no tag condition. */
  tagsAny: string[]
  requiresContact: boolean
}

export interface ActivityFields { sleepTime?: string; distanceKm?: number; finishTime?: string; eventName?: string }

export interface ActivityLog {
  id: string
  /** null = a direct record against one or more goals. */
  templateId: string | null
  status: 'planned' | 'completed' | 'skipped'
  date: string
  durationMin: number
  notes: string
  subActionIds: string[]
  tags: string[]
  contactIds: string[]
  tripId?: string
  fields: ActivityFields
  goalIds: string[]
  excludedGoalIds: string[]
  createdAt: string
  updatedAt: string
}

export interface RecurringSchedule {
  id: string
  templateId: string
  freq: 'daily' | 'weekly' | 'monthly'
  /** 1 = Monday … 7 = Sunday */
  weekdays: number[]
  monthDays: number[]
  startDate: string
  endDate: string
  active: boolean
}

export type EventType = 'work' | 'teaching' | 'medical' | 'temple' | 'education' | 'birthday' | 'social' | 'other'
export interface CalendarEvent {
  id: string
  title: string
  type: EventType
  date: string
  time: string
  repeatWeekly: boolean
  until: string
  medicalKind?: 'eye' | 'checkup' | 'other'
  status: 'scheduled' | 'attended' | 'missed' | 'cancelled'
  notes: string
}

export interface Project {
  id: string
  title: string
  goalId: string | null
  targetDate: string
  notes: string
  status: 'active' | 'done' | 'on_hold'
  completedDate: string
}
export interface Milestone { id: string; projectId: string; title: string; done: boolean; dueDate: string; order: number }

export type TripStatus = 'idea' | 'planned' | 'booked' | 'completed' | 'cancelled'
export type TripPurpose = 'leisure' | 'running' | 'culture' | 'networking' | 'business'
export interface Trip {
  id: string
  name: string
  status: TripStatus
  purposes: TripPurpose[]
  /** yyyy-MM. Exact dates stay empty until known. */
  month: string
  plannedStart: string
  plannedEnd: string
  actualStart: string
  actualEnd: string
  estimatedBudget: number | null
  actualBudget: number | null
  journal: string
  proposed: boolean
}
export interface TripDestination { id: string; tripId: string; key: string; name: string; order: number }

export const CONTACT_CATEGORIES = ['family', 'close_friends', 'highschool', 'marketing', 'education', 'talent', 'sports', 'colleagues', 'housemates', 'dating'] as const
export type ContactCategory = (typeof CONTACT_CATEGORIES)[number]
export interface Contact {
  id: string
  name: string
  category: ContactCategory
  field: string
  howMet: string
  location: string
  nextFollowUp: string
  notes: string
}
export interface ContactInteraction {
  id: string
  contactId: string
  date: string
  logId: string | null
  meaningful: boolean
  notes: string
}

export type TransactionType = 'income' | 'expense' | 'saving' | 'withdrawal' | 'repayment'
export interface FinancialTransaction {
  id: string
  date: string
  type: TransactionType
  amount: number
  category: string
  source: string
  fundId: string | null
  /** Card expenses add to Visa debt instead of leaving cash. */
  onCard: boolean
  notes: string
}

export interface FinancialGoal {
  id: string
  kind: 'fund' | 'debt' | 'purchase' | 'budget'
  name: string
  target: number | null
  /** Balance or debt before the first recorded transaction. null = not entered. */
  opening: number | null
  countsToSavings: boolean
  goalId: string | null
  purchasedDate: string
}

export interface Review {
  id: string
  type: 'weekly' | 'monthly'
  /** Monday for weekly, yyyy-MM for monthly. */
  period: string
  answers: Record<string, string>
  scores: Partial<Record<CategoryId, number>>
  updatedAt: string
}
export type MonthlyReview = Review

export interface AppSettings {
  id: 'app'
  language: Lang
  theme: 'light' | 'dark' | 'system'
  currency: 'VND'
  timezone: string
  planYear: number
  vision: string
  onboarded: boolean
  supplementsApproved: boolean
  incomeScenario: number
  lastBackupAt: string
}

export interface Snapshot {
  settings: AppSettings
  categories: GoalCategory[]
  goals: Goal[]
  metrics: GoalMetric[]
  templates: ActivityTemplate[]
  links: ActivityGoalLink[]
  logs: ActivityLog[]
  schedules: RecurringSchedule[]
  events: CalendarEvent[]
  projects: Project[]
  milestones: Milestone[]
  trips: Trip[]
  destinations: TripDestination[]
  contacts: Contact[]
  interactions: ContactInteraction[]
  transactions: FinancialTransaction[]
  financialGoals: FinancialGoal[]
  reviews: Review[]
}
