import { monthOf } from './dates'
import type { FinancialGoal, FinancialTransaction } from './types'

export interface MonthSummary {
  month: string
  income: number
  expense: number
  saving: number
  withdrawal: number
  repayment: number
  cashFlow: number
  byCategory: Record<string, number>
  hasIncome: boolean
  hasExpense: boolean
}

export function monthSummary(tx: FinancialTransaction[], month: string): MonthSummary {
  const s: MonthSummary = { month, income: 0, expense: 0, saving: 0, withdrawal: 0, repayment: 0, cashFlow: 0, byCategory: {}, hasIncome: false, hasExpense: false }
  for (const t of tx) {
    if (monthOf(t.date) !== month) continue
    s[t.type] += t.amount
    if (t.type === 'income') s.hasIncome = true
    if (t.type === 'expense') {
      s.hasExpense = true
      s.byCategory[t.category] = (s.byCategory[t.category] ?? 0) + t.amount
    }
    // Transfers move money between your own pockets; card spending leaves cash only when repaid.
    if (t.type === 'income' || t.type === 'withdrawal') s.cashFlow += t.amount
    else if (!(t.type === 'expense' && t.onCard)) s.cashFlow -= t.amount
  }
  return s
}

export function fundBalance(fund: FinancialGoal, tx: FinancialTransaction[], until = '9999-12-31'): number {
  return tx.reduce((sum, t) => {
    if (t.fundId !== fund.id || t.date > until) return sum
    return t.type === 'saving' ? sum + t.amount : t.type === 'withdrawal' ? sum - t.amount : sum
  }, fund.opening ?? 0)
}

export const savingsTotal = (goals: FinancialGoal[], tx: FinancialTransaction[], until?: string) =>
  goals.filter((g) => g.kind === 'fund' && g.countsToSavings).reduce((s, g) => s + fundBalance(g, tx, until), 0)

export interface DebtState { known: boolean; total: number; paid: number; remaining: number }
export function debtState(debt: FinancialGoal | undefined, tx: FinancialTransaction[], until = '9999-12-31'): DebtState {
  let total = debt?.opening ?? 0
  let paid = 0
  for (const t of tx) {
    if (t.date > until) continue
    if (t.type === 'expense' && t.onCard) total += t.amount
    if (t.type === 'repayment') paid += t.amount
  }
  return { known: debt?.opening != null, total, paid, remaining: Math.max(0, total - paid) }
}

/** Hypothetical only: what savings would be at year end if every remaining month hit the targets. */
export function forecastSavings(current: number, income: number, spendingLimit: number, remainingMonths: number): number {
  return current + Math.max(0, income - spendingLimit) * Math.max(0, remainingMonths)
}

export const formatVnd = (n: number, lang: 'en' | 'vi' = 'vi') =>
  new Intl.NumberFormat(lang === 'vi' ? 'vi-VN' : 'en-US', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 }).format(n)
export const shortVnd = (n: number) => (Math.abs(n) >= 1e6 ? `${+(n / 1e6).toFixed(1)}M` : Math.abs(n) >= 1e3 ? `${Math.round(n / 1e3)}k` : `${n}`)
