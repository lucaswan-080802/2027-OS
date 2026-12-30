import type { AppSettings, FinancialGoal, Milestone, Project, Trip, TripDestination, TripPurpose, TripStatus } from '../../domain/types'
import { DEFAULT_TZ } from '../../domain/dates'

export const defaultSettings: AppSettings = {
  id: 'app',
  language: 'en',
  theme: 'system',
  currency: 'VND',
  timezone: DEFAULT_TZ,
  planYear: 2027,
  vision: 'Grow into a healthier, wiser and freer version of myself in 2027.',
  onboarded: false,
  supplementsApproved: false,
  incomeScenario: 30_000_000,
  lastBackupAt: '',
}

export const DESTINATIONS: Record<string, string> = {
  singapore: 'Singapore', bangkok: 'Bangkok', baoloc: 'Bảo Lộc', dalat: 'Đà Lạt', lyson: 'Lý Sơn', hue: 'Huế', danang: 'Đà Nẵng',
  cantho: 'Cần Thơ', mangden: 'Măng Đen', phuyen: 'Phú Yên', hatien: 'Hà Tiên', namcattien: 'Nam Cát Tiên', philippines: 'Philippines',
}

interface Plan { id: string; name: string; month: string; stops: string[]; purposes: TripPurpose[]; start?: string; end?: string; status?: TripStatus; proposed?: boolean }
const plans: Plan[] = [
  { id: 'trip-baoloc', name: 'Bảo Lộc', month: '2027-02', start: '2027-02-13', end: '2027-02-14', stops: ['baoloc'], purposes: ['leisure'] },
  { id: 'trip-singapore', name: 'Singapore', month: '2027-02', start: '2027-02-19', end: '2027-02-21', stops: ['singapore'], purposes: ['leisure', 'networking'] },
  { id: 'trip-danang', name: 'Đà Nẵng running event', month: '2027-03', stops: ['danang'], purposes: ['running'] },
  { id: 'trip-bangkok', name: 'Bangkok — Bruno Mars', month: '2027-04', stops: ['bangkok'], purposes: ['leisure'] },
  { id: 'trip-cantho', name: 'Cần Thơ running event', month: '2027-05', stops: ['cantho'], purposes: ['running'] },
  { id: 'trip-dalat', name: 'Đà Lạt running event', month: '2027-06', stops: ['dalat'], purposes: ['running'] },
  { id: 'trip-hatien', name: 'Hà Tiên', month: '2027-05', stops: ['hatien'], purposes: ['leisure'], proposed: true },
  { id: 'trip-namcattien', name: 'Nam Cát Tiên', month: '2027-06', stops: ['namcattien'], purposes: ['leisure'], proposed: true },
  { id: 'trip-central', name: 'Huế & Lý Sơn', month: '2027-07', stops: ['hue', 'lyson'], purposes: ['culture'], proposed: true },
  { id: 'trip-highlands', name: 'Măng Đen & Phú Yên', month: '2027-08', stops: ['mangden', 'phuyen'], purposes: ['leisure'], proposed: true },
  { id: 'trip-philippines', name: 'Philippines', month: '2027-09', stops: ['philippines'], purposes: ['leisure'], proposed: true },
]

export const trips: Trip[] = plans.map((p) => ({
  id: p.id, name: p.name, status: p.proposed ? 'idea' : 'planned', purposes: p.purposes, month: p.month,
  plannedStart: p.start ?? '', plannedEnd: p.end ?? '', actualStart: '', actualEnd: '',
  estimatedBudget: null, actualBudget: null, journal: '', proposed: p.proposed ?? false,
}))
export const destinations: TripDestination[] = plans.flatMap((p) => p.stops.map((key, order) => ({ id: `${p.id}:${key}`, tripId: p.id, key, name: DESTINATIONS[key]!, order })))

interface ProjectSeed { id: string; title: string; goalId: string | null; steps: string[] }
const projectSeeds: ProjectSeed[] = [
  { id: 'two-jobs', title: 'Maintain two jobs', goalId: null, steps: ['Confirm weekly hours for both', 'Set a monthly capacity check'] },
  { id: 'salary', title: 'Salary review for both jobs', goalId: null, steps: ['Collect results evidence', 'Book review for job 1', 'Book review for job 2'] },
  { id: 'rmit', title: 'RMIT graduation', goalId: null, steps: ['Check graduation requirements'] },
  { id: 'ielts', title: 'IELTS retake', goalId: null, steps: ['Choose a test date', 'Plan preparation'] },
  { id: 'vb2', title: 'VB2 enrollment (English Language)', goalId: 'C06', steps: ['Compare programmes', 'Prepare documents', 'Submit application', 'Confirm enrollment'] },
  { id: 'celta', title: 'CELTA preparation', goalId: null, steps: ['Choose a centre and intake', 'Build the CELTA fund', 'Apply'] },
  { id: 'visa', title: 'Pay off Visa debt', goalId: null, steps: ['Enter current balance', 'Set a repayment plan'] },
  { id: 'suit', title: 'Purchase a suit', goalId: 'F04', steps: ['Set a budget', 'Buy or tailor'] },
  { id: 'shoes', title: 'Purchase shoes', goalId: 'F07', steps: ['Set a budget', 'Buy'] },
]
export const projects: Project[] = projectSeeds.map((p) => ({ id: p.id, title: p.title, goalId: p.goalId, targetDate: '', notes: '', status: 'active', completedDate: '' }))
export const milestones: Milestone[] = projectSeeds.flatMap((p) => p.steps.map((title, order) => ({ id: `${p.id}:${order}`, projectId: p.id, title, done: false, dueDate: '', order })))

const fin = (id: string, kind: FinancialGoal['kind'], name: string, extra: Partial<FinancialGoal> = {}): FinancialGoal => ({
  id, kind, name, target: null, opening: null, countsToSavings: false, goalId: null, purchasedDate: '', ...extra,
})
export const financialGoals: FinancialGoal[] = [
  fin('fund-savings', 'fund', 'Savings', { countsToSavings: true }),
  fin('fund-emergency', 'fund', 'Emergency / contingency', { countsToSavings: true }),
  fin('fund-travel', 'fund', 'Travel fund'),
  fin('fund-education', 'fund', 'Education & CELTA'),
  fin('debt-visa', 'debt', 'Visa credit card'),
  fin('buy-suit', 'purchase', 'Suit', { goalId: 'F04' }),
  fin('buy-shoes', 'purchase', 'Shoes', { goalId: 'F07' }),
  ...['Housing', 'Food', 'Transport', 'Health', 'Learning', 'Leisure', 'Travel', 'Shopping', 'Family & giving', 'Other'].map((name) => fin(`budget-${name}`, 'budget', name)),
]

export const SEEDED_NAMES_VI: Record<string, string> = {
  Savings: 'Tiết kiệm', 'Emergency / contingency': 'Quỹ dự phòng', 'Travel fund': 'Quỹ du lịch', 'Education & CELTA': 'Học tập & CELTA',
  Suit: 'Bộ vest', Shoes: 'Giày', Housing: 'Nhà ở', Food: 'Ăn uống', Transport: 'Đi lại', Health: 'Sức khỏe', Learning: 'Học tập',
  Leisure: 'Giải trí', Travel: 'Du lịch', Shopping: 'Mua sắm', 'Family & giving': 'Gia đình & cho đi', Other: 'Khác',
}
