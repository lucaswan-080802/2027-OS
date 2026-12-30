import { Briefcase, Coffee, Film, Flower2, Footprints, Heart, House, Map as MapIcon, Moon, Sunrise, Users, UsersRound, type LucideIcon } from 'lucide-react'
import { useApp } from '../app/data'
import type { Progress, Status } from '../domain/engine'
import { shortVnd } from '../domain/finance'

const icons: Record<string, LucideIcon> = { sunrise: Sunrise, moon: Moon, users: Users, footprints: Footprints, flower: Flower2, home: House, coffee: Coffee, film: Film, heart: Heart, family: UsersRound, briefcase: Briefcase, map: MapIcon }
export function TemplateIcon({ name, size = 16 }: { name: string; size?: number }) {
  const Icon = icons[name] ?? Users
  return <Icon size={size} aria-hidden />
}

export const statusStyle: Record<Status, { mark: string; tile: string; text: string }> = {
  not_started: { mark: '○', tile: 'border-line bg-surface', text: 'text-muted' },
  planned: { mark: '◷', tile: 'border-dashed border-primary bg-surface', text: 'text-primary' },
  on_track: { mark: '●', tile: 'border-primary/40 bg-sage', text: 'text-primary' },
  behind: { mark: '!', tile: 'border-coral bg-coral-fill', text: 'text-coral' },
  completed: { mark: '★', tile: 'border-gold bg-gold-fill', text: 'text-gold' },
  exempted: { mark: '–', tile: 'border-line bg-bg opacity-75', text: 'text-muted' },
}

export function StatusLabel({ status }: { status: Status }) {
  const { t } = useApp()
  const s = statusStyle[status]
  return (
    <span className={`inline-flex items-center gap-1 text-xs font-medium ${s.text}`}>
      <span aria-hidden>{s.mark}</span>
      {t(status)}
    </span>
  )
}

export function useProgressText() {
  const { t } = useApp()
  return (p: Progress): string => {
    const target = p.target === null ? t('setTarget') : p.unit === 'percent' ? `${p.target}%` : p.unit === 'vnd' ? shortVnd(p.target) : String(p.target)
    const current = p.unit === 'percent' ? (p.ratio === null ? '—' : `${p.current}%`) : p.unit === 'vnd' ? shortVnd(p.current) : String(p.current)
    const unit = p.unit === 'months' || p.unit === 'contacts' || p.unit === 'places' ? ` ${t(`unit_${p.unit}`)}` : ''
    return `${current} / ${target}${unit}`
  }
}

export function useDateText() {
  const { lang } = useApp()
  const locale = lang === 'vi' ? 'vi-VN' : 'en-GB'
  return (date: string, options: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short' }) =>
    date ? new Intl.DateTimeFormat(locale, { ...options, timeZone: 'UTC' }).format(new Date(`${date.length === 7 ? `${date}-01` : date}T00:00:00Z`)) : ''
}
