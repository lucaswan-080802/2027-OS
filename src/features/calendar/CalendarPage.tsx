import { addMonths, parseISO } from 'date-fns'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useState } from 'react'
import { useApp } from '../../app/data'
import { newId, put, remove } from '../../data/repo'
import { addDaysIso, dateRange, iso, monthEnd, monthOf, weekStart } from '../../domain/dates'
import { eventsOn, isDone, occurrences } from '../../domain/schedule'
import type { CalendarEvent, EventType, RecurringSchedule } from '../../domain/types'
import { Button, Card, Chip, Empty, Field, Modal, PageHeader } from '../../ui'
import { TemplateIcon, useDateText } from '../shared'

interface Item { key: string; label: string; time: string; kind: 'done' | 'planned' | 'scheduled' | 'event' | 'trip' | 'due'; icon?: string; open?: () => void }
const kindStyle: Record<Item['kind'], string> = {
  done: 'bg-sage text-ink', planned: 'border border-dashed border-primary', scheduled: 'border border-line text-muted', event: 'bg-primary text-on-primary', trip: 'bg-gold-fill text-ink', due: 'bg-coral-fill text-ink',
}
const EVENT_TYPES: EventType[] = ['work', 'teaching', 'medical', 'temple', 'education', 'birthday', 'social', 'other']

export function CalendarPage() {
  const { data, today, t, L, openLog } = useApp()
  const fmt = useDateText()
  const [view, setView] = useState<'day' | 'week' | 'month'>('week')
  const first = `${data.settings.planYear}-01-01`
  const [cursor, setCursor] = useState(today < first ? first : today)
  const [editing, setEditing] = useState<CalendarEvent | null>(null)

  const month = monthOf(cursor)
  const range = view === 'day' ? [cursor] : view === 'week' ? dateRange(weekStart(cursor), addDaysIso(weekStart(cursor), 6))
    : dateRange(weekStart(`${month}-01`), addDaysIso(weekStart(monthEnd(month)), 6))
  const step = (dir: number) => setCursor(view === 'month' ? iso(addMonths(parseISO(`${month}-01`), dir)) : addDaysIso(cursor, dir * (view === 'week' ? 7 : 1)))
  const occ = occurrences(data.schedules, range[0]!, range[range.length - 1]!)

  function items(date: string): Item[] {
    const out: Item[] = []
    for (const e of eventsOn(data.events, date)) out.push({ key: e.id, label: e.title || t(`ev_${e.type}`), time: e.time, kind: 'event', open: () => setEditing(e) })
    for (const trip of data.trips) {
      const start = trip.actualStart || trip.plannedStart
      const end = trip.actualEnd || trip.plannedEnd || start
      if (start && trip.status !== 'cancelled' && date >= start && date <= end) out.push({ key: trip.id, label: trip.name, time: '', kind: 'trip' })
    }
    for (const p of data.projects) if (p.status === 'active' && p.targetDate === date) out.push({ key: p.id, label: p.title, time: '', kind: 'due' })
    for (const m of data.milestones) if (!m.done && m.dueDate === date) out.push({ key: m.id, label: m.title, time: '', kind: 'due' })
    for (const l of data.logs.filter((x) => x.date === date && x.status !== 'skipped')) {
      const x = data.templates.find((v) => v.id === l.templateId)
      out.push({ key: l.id, label: x ? L(x.name) : t('recordGoal'), time: '', kind: l.status === 'planned' ? 'planned' : 'done', icon: x?.icon, open: () => openLog(l) })
    }
    for (const o of occ.filter((v) => v.date === date)) {
      const x = data.templates.find((v) => v.id === o.templateId)
      if (!x || isDone(o, data.logs) || data.logs.some((l) => l.date === date && l.templateId === o.templateId)) continue
      out.push({ key: `${o.templateId}-${date}`, label: L(x.name), time: '', kind: 'scheduled', icon: x.icon, open: () => openLog({ templateId: x.id, date, durationMin: x.defaultDuration, status: date > today ? 'planned' : 'completed' }) })
    }
    return out
  }

  const chip = (i: Item, compact: boolean) => (
    <button key={i.key} type="button" onClick={i.open} disabled={!i.open} title={i.label}
      className={`flex w-full items-center gap-1 rounded-md px-1.5 py-1 text-left ${compact ? 'text-[11px]' : 'text-sm'} ${kindStyle[i.kind]}`}>
      {i.kind === 'done' && <span aria-label={t('done')}>✓</span>}
      {i.icon && !compact && <TemplateIcon name={i.icon} size={13} />}
      <span className="truncate">{i.time && `${i.time} `}{i.label}</span>
    </button>
  )
  const newEvent = (date: string): CalendarEvent => ({ id: newId(), title: '', type: 'teaching', date, time: '', repeatWeekly: false, until: '', status: 'scheduled', notes: '' })
  const tbd = data.trips.filter((x) => x.month === month && !x.plannedStart && !x.actualStart && x.status !== 'cancelled')

  return (
    <>
      <PageHeader title={t('calendar')}>
        {(['day', 'week', 'month'] as const).map((v) => <Chip key={v} pressed={view === v} onClick={() => setView(v)}>{t(v)}</Chip>)}
        <Button variant="primary" onClick={() => setEditing(newEvent(cursor))}>{t('addEvent')}</Button>
      </PageHeader>
      <div className="mb-3 flex items-center gap-2">
        <Button aria-label={t('previous')} onClick={() => step(-1)}><ChevronLeft size={16} /></Button>
        <Button aria-label={t('next')} onClick={() => step(1)}><ChevronRight size={16} /></Button>
        <Button onClick={() => setCursor(today)}>{t('today')}</Button>
        <h2 className="ml-2 font-semibold">{view === 'month' ? fmt(month, { month: 'long', year: 'numeric' }) : fmt(range[0]!, { day: 'numeric', month: 'long', year: 'numeric' })}</h2>
      </div>
      {tbd.length > 0 && <p className="mb-3 text-sm text-muted">{t('datesTbd')}: {tbd.map((x) => x.name).join(', ')}</p>}

      {view === 'month' ? (
        <div className="grid grid-cols-7 overflow-hidden rounded-xl border border-line bg-surface">
          {range.slice(0, 7).map((d) => <div key={d} className="border-b border-line p-1.5 text-center text-xs font-medium text-muted">{fmt(d, { weekday: 'short' })}</div>)}
          {range.map((d) => {
            const list = items(d)
            return (
              <div key={d} className={`min-h-24 min-w-0 space-y-0.5 border-r border-b border-line p-1 ${monthOf(d) === month ? '' : 'opacity-40'}`}>
                <button type="button" onClick={() => { setCursor(d); setView('day') }} className={`rounded px-1 text-xs ${d === today ? 'bg-primary font-bold text-on-primary' : ''}`}>{Number(d.slice(8))}</button>
                {list.slice(0, 3).map((i) => chip(i, true))}
                {list.length > 3 && <button type="button" className="text-[11px] text-muted" onClick={() => { setCursor(d); setView('day') }}>+{list.length - 3}</button>}
              </div>
            )
          })}
        </div>
      ) : (
        <div className={view === 'week' ? 'grid gap-2 md:grid-cols-7' : ''}>
          {range.map((d) => {
            const list = items(d)
            return (
              <section key={d} className={`min-w-0 rounded-xl border bg-surface p-2 ${d === today ? 'border-primary' : 'border-line'}`}>
                <h3 className="mb-2 text-sm font-semibold">{fmt(d, { weekday: 'short', day: 'numeric', month: 'short' })}</h3>
                <div className="space-y-1">{list.map((i) => chip(i, view === 'week'))}</div>
                {!list.length && <Empty>{t('nothingHere')}</Empty>}
              </section>
            )
          })}
        </div>
      )}

      <Card title={t('schedules')} className="mt-6">
        <ul className="divide-y divide-line">{data.schedules.map((s) => <ScheduleRow key={s.id} schedule={s} />)}</ul>
      </Card>
      {editing && <EventDialog key={editing.id} event={editing} onClose={() => setEditing(null)} />}
    </>
  )
}

function ScheduleRow({ schedule }: { schedule: RecurringSchedule }) {
  const { data, t, L } = useApp()
  const fmt = useDateText()
  const x = data.templates.find((v) => v.id === schedule.templateId)
  if (!x) return null
  const save = (patch: Partial<RecurringSchedule>) => void put('schedules', { ...schedule, ...patch })
  return (
    <li className="flex flex-wrap items-center gap-3 py-2 text-sm">
      <label className="flex min-w-56 items-center gap-2"><input type="checkbox" checked={schedule.active} onChange={(e) => save({ active: e.target.checked })} />{L(x.name)}</label>
      <select aria-label={`${L(x.name)} ${t('schedules')}`} className="input !w-32" value={schedule.freq}
        onChange={(e) => { const freq = e.target.value as RecurringSchedule['freq']; save({ freq, weekdays: freq === 'weekly' && !schedule.weekdays.length ? [1] : schedule.weekdays, monthDays: freq === 'monthly' && !schedule.monthDays.length ? [1] : schedule.monthDays }) }}>
        {(['daily', 'weekly', 'monthly'] as const).map((f) => <option key={f} value={f}>{t(f)}</option>)}
      </select>
      {schedule.freq === 'weekly' && (
        <span className="flex flex-wrap gap-1">
          {[1, 2, 3, 4, 5, 6, 7].map((d) => {
            const on = schedule.weekdays.includes(d)
            return <Chip key={d} pressed={on} onClick={() => save({ weekdays: on ? schedule.weekdays.filter((v) => v !== d) : [...schedule.weekdays, d].sort() })}>{fmt(addDaysIso('2027-01-03', d), { weekday: 'narrow' })}</Chip>
          })}
        </span>
      )}
      {schedule.freq === 'monthly' && (
        <input aria-label={`${L(x.name)} ${t('monthDays')}`} className="input !w-40" defaultValue={schedule.monthDays.join(', ')}
          onBlur={(e) => save({ monthDays: [...new Set(e.target.value.split(/[,\s]+/).map(Number).filter((n) => Number.isInteger(n) && n >= 1 && n <= 31))].sort((a, b) => a - b) })} />
      )}
    </li>
  )
}

function EventDialog({ event, onClose }: { event: CalendarEvent; onClose: () => void }) {
  const { data, t } = useApp()
  const [e, setE] = useState(event)
  const [error, setError] = useState('')
  const exists = data.events.some((x) => x.id === event.id)
  const set = (patch: Partial<CalendarEvent>) => setE({ ...e, ...patch })
  async function save() {
    if (!e.date) return setError(t('date'))
    // An appointment repeats as separate entries, so that each one is attended or missed on its own.
    await put('events', { ...e, medicalKind: e.type === 'medical' ? (e.medicalKind ?? 'other') : undefined, repeatWeekly: e.type === 'medical' ? false : e.repeatWeekly })
    onClose()
  }
  return (
    <Modal title={t('event')} onClose={onClose} closeLabel={t('close')}>
      <div className="grid grid-cols-2 gap-3">
        <Field label={t('type')}><select className="input" value={e.type} onChange={(v) => set({ type: v.target.value as EventType })}>{EVENT_TYPES.map((x) => <option key={x} value={x}>{t(`ev_${x}`)}</option>)}</select></Field>
        <Field label={t('title')}><input className="input" value={e.title} onChange={(v) => set({ title: v.target.value })} /></Field>
        <Field label={t('date')}><input type="date" className="input" value={e.date} onChange={(v) => set({ date: v.target.value })} /></Field>
        <Field label={t('time')}><input type="time" className="input" value={e.time} onChange={(v) => set({ time: v.target.value })} /></Field>
        {e.type === 'medical' ? (
          <>
            <Field label={t('medicalKind')}><select className="input" value={e.medicalKind ?? 'other'} onChange={(v) => set({ medicalKind: v.target.value as CalendarEvent['medicalKind'] })}>{(['eye', 'checkup', 'other'] as const).map((k) => <option key={k} value={k}>{t(`med_${k}`)}</option>)}</select></Field>
            <Field label={t('status')}><select className="input" value={e.status} onChange={(v) => set({ status: v.target.value as CalendarEvent['status'] })}>{(['scheduled', 'attended', 'missed', 'cancelled'] as const).map((k) => <option key={k} value={k}>{t(k)}</option>)}</select></Field>
          </>
        ) : (
          <>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={e.repeatWeekly} onChange={(v) => set({ repeatWeekly: v.target.checked })} />{t('repeatWeekly')}</label>
            {e.repeatWeekly && <Field label={t('until')}><input type="date" className="input" value={e.until} onChange={(v) => set({ until: v.target.value })} /></Field>}
          </>
        )}
        <Field label={t('notes')} className="col-span-2"><textarea className="input" rows={2} value={e.notes} onChange={(v) => set({ notes: v.target.value })} /></Field>
      </div>
      {error && <p role="alert" className="mt-2 text-sm text-coral">{error}</p>}
      <div className="mt-4 flex justify-end gap-2">
        {exists && <Button variant="danger" className="mr-auto" onClick={() => window.confirm(t('confirmDelete')) && void remove('events', e.id).then(onClose)}>{t('delete')}</Button>}
        <Button variant="primary" onClick={() => void save()}>{t('save')}</Button>
      </div>
    </Modal>
  )
}
