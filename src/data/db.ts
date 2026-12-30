import Dexie, { type Table } from 'dexie'
import type {
  ActivityGoalLink, ActivityLog, ActivityTemplate, AppSettings, CalendarEvent, Contact, ContactInteraction, FinancialGoal,
  FinancialTransaction, Goal, GoalCategory, GoalMetric, Milestone, Project, RecurringSchedule, Review, Trip, TripDestination,
} from '../domain/types'
import { categories, goals, metrics } from './seed/goals'
import * as other from './seed/other'
import { links, schedules, templates } from './seed/templates'

export const SCHEMA_VERSION = 1

export class MandalaDb extends Dexie {
  settings!: Table<AppSettings, string>
  categories!: Table<GoalCategory, string>
  goals!: Table<Goal, string>
  metrics!: Table<GoalMetric, string>
  templates!: Table<ActivityTemplate, string>
  links!: Table<ActivityGoalLink, string>
  logs!: Table<ActivityLog, string>
  schedules!: Table<RecurringSchedule, string>
  events!: Table<CalendarEvent, string>
  projects!: Table<Project, string>
  milestones!: Table<Milestone, string>
  trips!: Table<Trip, string>
  destinations!: Table<TripDestination, string>
  contacts!: Table<Contact, string>
  interactions!: Table<ContactInteraction, string>
  transactions!: Table<FinancialTransaction, string>
  financialGoals!: Table<FinancialGoal, string>
  reviews!: Table<Review, string>

  constructor(name = 'mandala-life-os') {
    super(name)
    // Schema history: never edit a shipped version. Add .version(n + 1).stores(...).upgrade(...) instead.
    this.version(SCHEMA_VERSION).stores({
      settings: 'id', categories: 'id', goals: 'id, categoryId', metrics: 'id, goalId', templates: 'id', links: 'id, templateId, goalId',
      logs: 'id, date, templateId', schedules: 'id, templateId', events: 'id, date', projects: 'id', milestones: 'id, projectId',
      trips: 'id, month', destinations: 'id, tripId', contacts: 'id', interactions: 'id, contactId, logId, date',
      transactions: 'id, date', financialGoals: 'id, kind', reviews: 'id, type',
    })
    this.on('populate', () => this.seed())
  }

  async seed() {
    await Promise.all([
      this.settings.add(other.defaultSettings), this.categories.bulkAdd(categories), this.goals.bulkAdd(goals),
      this.metrics.bulkAdd(metrics), this.templates.bulkAdd(templates), this.links.bulkAdd(links),
      this.schedules.bulkAdd(schedules), this.projects.bulkAdd(other.projects), this.milestones.bulkAdd(other.milestones),
      this.trips.bulkAdd(other.trips), this.destinations.bulkAdd(other.destinations), this.financialGoals.bulkAdd(other.financialGoals),
    ])
  }
}

export const db = new MandalaDb()
