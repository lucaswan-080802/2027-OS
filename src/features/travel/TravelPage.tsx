import { useState } from 'react'
import { useApp } from '../../app/data'
import { deleteTrip, newId, saveTrip } from '../../data/repo'
import { DESTINATIONS } from '../../data/seed/other'
import { addDaysIso, dateRange, monthEnd, monthOf, monthsOfYear, weekStart } from '../../domain/dates'
import { formatVnd } from '../../domain/finance'
import type { Trip, TripDestination, TripPurpose, TripStatus } from '../../domain/types'
import { Button, Card, Chip, Field, Modal, numberOrNull, PageHeader } from '../../ui'
import { useDateText } from '../shared'

const STATUSES: TripStatus[] = ['idea', 'planned', 'booked', 'completed', 'cancelled']
const PURPOSES: TripPurpose[] = ['leisure', 'running', 'culture', 'networking', 'business']
const statusKey = { idea: 'idea', planned: 'planned', booked: 'booked', completed: 'completed', cancelled: 'cancelled' } as const

export function TravelPage() {
  const { data, today, t, lang } = useApp()
  const fmt = useDateText()
  const [editing, setEditing] = useState<Trip | null>(null)
  const year = data.settings.planYear
  const blank = (): Trip => ({ id: newId(), name: '', status: 'idea', purposes: ['leisure'], month: `${year}-10`, plannedStart: '', plannedEnd: '', actualStart: '', actualEnd: '', estimatedBudget: null, actualBudget: null, journal: '', proposed: false })
  const stops = (id: string) => data.destinations.filter((d) => d.tripId === id).sort((a, b) => a.order - b.order)
  const visited = new Set(data.trips.filter((x) => x.status === 'completed').flatMap((x) => stops(x.id).map((s) => s.key)))
  const when = (x: Trip) => {
    const start = x.actualStart || x.plannedStart
    const end = x.actualEnd || x.plannedEnd
    return start ? `${fmt(start)}${end && end !== start ? ` – ${fmt(end)}` : ''}` : t('datesTbd')
  }
  const total = (k: 'estimatedBudget' | 'actualBudget') => data.trips.filter((x) => x.status !== 'cancelled').reduce((s, x) => s + (x[k] ?? 0), 0)

  return (
    <>
      <PageHeader title={t('travel')}><Button variant="primary" onClick={() => setEditing(blank())}>{t('addTrip')}</Button></PageHeader>
      <div className="grid items-start gap-4 lg:grid-cols-[2fr_1fr]">
        <Card title={t('timeline')}>
          <ol>
            {monthsOfYear(year).map((m) => {
              const list = data.trips.filter((x) => x.month === m).sort((a, b) => (a.plannedStart || '9').localeCompare(b.plannedStart || '9'))
              return (
                <li key={m} className="grid grid-cols-[4.5rem_1fr] gap-3 border-b border-line py-2 last:border-0">
                  <span className={`text-sm font-semibold ${m === today.slice(0, 7) ? 'text-primary' : 'text-muted'}`}>{fmt(m, { month: 'short' })}</span>
                  <div className="space-y-1">
                    {!list.length && <span className="text-sm text-muted">{t('unscheduled')}</span>}
                    {list.map((x) => (
                      <button key={x.id} type="button" onClick={() => setEditing(x)} className={`flex w-full flex-wrap items-baseline gap-x-3 rounded-lg border px-3 py-2 text-left text-sm hover:bg-sage ${x.status === 'completed' ? 'border-gold bg-gold-fill' : x.status === 'cancelled' ? 'border-line opacity-50' : x.status === 'idea' ? 'border-dashed border-line' : 'border-line'}`}>
                        <span className="font-medium">{x.name}</span>
                        <span className="text-muted">{when(x)}</span>
                        <span className="ml-auto text-xs text-muted">{x.proposed && x.status === 'idea' ? t('proposed') : t(statusKey[x.status])}</span>
                      </button>
                    ))}
                  </div>
                </li>
              )
            })}
          </ol>
        </Card>
        <div className="space-y-4">
          <Card title={t('destChecklist')}>
            <ul className="grid grid-cols-2 gap-x-3 gap-y-1 text-sm">
              {Object.entries(DESTINATIONS).map(([key, name]) => (
                <li key={key} className={visited.has(key) ? 'font-medium text-gold' : 'text-muted'}>
                  <span aria-hidden>{visited.has(key) ? '★' : '○'}</span> {name}<span className="sr-only">{visited.has(key) ? ` — ${t('completed')}` : ''}</span>
                </li>
              ))}
            </ul>
          </Card>
          <Card title={t('money')}>
            <p className="text-sm text-muted">{t('estBudget')}</p><p className="mb-2 font-semibold">{formatVnd(total('estimatedBudget'), lang)}</p>
            <p className="text-sm text-muted">{t('actBudget')}</p><p className="font-semibold">{formatVnd(total('actualBudget'), lang)}</p>
          </Card>
        </div>
      </div>
      <div className="mt-4"><TripMonth onOpen={setEditing} /></div>
      {editing && <TripDialog key={editing.id} trip={editing} stops={stops(editing.id)} onClose={() => setEditing(null)} />}
    </>
  )
}

function TripMonth({ onOpen }: { onOpen: (trip: Trip) => void }) {
  const { data, today, t } = useApp()
  const fmt = useDateText()
  const months = monthsOfYear(data.settings.planYear)
  const [month, setMonth] = useState(months.includes(monthOf(today)) ? monthOf(today) : months[1]!)
  const days = dateRange(weekStart(`${month}-01`), addDaysIso(weekStart(monthEnd(month)), 6))
  const active = data.trips.filter((x) => x.status !== 'cancelled')
  const on = (date: string) => active.filter((x) => {
    const start = x.actualStart || x.plannedStart
    return start && date >= start && date <= (x.actualEnd || x.plannedEnd || start)
  })
  const undated = active.filter((x) => x.month === month && !x.actualStart && !x.plannedStart)
  return (
    <Card title={t('calendar')} action={
      <select aria-label={t('month')} className="input !w-48" value={month} onChange={(e) => setMonth(e.target.value)}>
        {months.map((m) => <option key={m} value={m}>{fmt(m, { month: 'long', year: 'numeric' })}</option>)}
      </select>
    }>
      {undated.length > 0 && <p className="mb-2 text-sm text-muted">{t('datesTbd')}: {undated.map((x) => x.name).join(', ')}</p>}
      <div className="grid grid-cols-7 gap-1">
        {days.slice(0, 7).map((d) => <div key={d} className="text-center text-xs text-muted">{fmt(d, { weekday: 'short' })}</div>)}
        {days.map((d) => (
          <div key={d} className={`min-h-14 min-w-0 rounded-md border border-line p-1 ${monthOf(d) === month ? '' : 'opacity-40'}`}>
            <span className="text-xs">{Number(d.slice(8))}</span>
            {on(d).map((x) => <button key={x.id} type="button" title={x.name} onClick={() => onOpen(x)} className="block w-full truncate rounded bg-gold-fill px-1 text-left text-[11px]">{x.name}</button>)}
          </div>
        ))}
      </div>
    </Card>
  )
}

function TripDialog({ trip, stops, onClose }: { trip: Trip; stops: TripDestination[]; onClose: () => void }) {
  const { data, t, L, openLog, today } = useApp()
  const fmt = useDateText()
  const [x, setX] = useState(trip)
  const [places, setPlaces] = useState(() => stops.map((s) => ({ key: s.key, name: s.name })))
  const [other, setOther] = useState('')
  const [error, setError] = useState('')
  const exists = data.trips.some((v) => v.id === trip.id)
  const set = (patch: Partial<Trip>) => { setX({ ...x, ...patch }); setError('') }
  const logs = data.logs.filter((l) => l.tripId === trip.id)
  const goalIds = data.metrics.filter((m) => m.source.kind === 'destinations' && places.some((p) => (m.source as { keys: string[] }).keys.includes(p.key))).map((m) => m.goalId)

  async function save() {
    if (!places.length) return setError(t('needPlace'))
    if ((x.plannedEnd && x.plannedEnd < x.plannedStart) || (x.actualEnd && x.actualEnd < x.actualStart)) return setError(t('dateOrder'))
    const actualStart = x.status === 'completed' ? x.actualStart || x.plannedStart : x.actualStart
    if (x.status === 'completed' && (!actualStart || actualStart > today)) return setError(t('needActualDate'))
    const month = (actualStart || x.plannedStart || x.month).slice(0, 7)
    await saveTrip({ ...x, actualStart, month, name: x.name.trim() || places.map((p) => p.name).join(' & ') }, places.map((p, order) => ({ id: `${x.id}:${p.key}`, tripId: x.id, order, ...p })))
    onClose()
  }
  const date = (k: 'plannedStart' | 'plannedEnd' | 'actualStart' | 'actualEnd') => <Field label={t(k)}><input type="date" className="input" value={x[k]} onChange={(e) => set({ [k]: e.target.value })} /></Field>

  return (
    <Modal title={x.name || t('addTrip')} onClose={onClose} wide closeLabel={t('close')}>
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <Field label={t('name')}><input className="input" value={x.name} onChange={(e) => set({ name: e.target.value })} /></Field>
          <Field label={t('status')}><select className="input" value={x.status} onChange={(e) => set({ status: e.target.value as TripStatus })}>{STATUSES.map((s) => <option key={s} value={s}>{t(statusKey[s])}</option>)}</select></Field>
          <Field label={t('month')}><select className="input" value={x.month} onChange={(e) => set({ month: e.target.value })}>{monthsOfYear(data.settings.planYear).map((m) => <option key={m} value={m}>{fmt(m, { month: 'long', year: 'numeric' })}</option>)}</select></Field>
        </div>
        <fieldset>
          <legend className="mb-2 text-xs font-medium text-muted">{t('places')}</legend>
          <div className="flex flex-wrap gap-2">
            {[...Object.entries(DESTINATIONS), ...places.filter((p) => !DESTINATIONS[p.key]).map((p) => [p.key, p.name] as const)].map(([key, name]) => {
              const on = places.some((p) => p.key === key)
              return <Chip key={key} pressed={on} onClick={() => { setPlaces(on ? places.filter((p) => p.key !== key) : [...places, { key, name }]); setError('') }}>{name}</Chip>
            })}
          </div>
          <div className="mt-2 flex gap-2">
            <input className="input" aria-label={t('otherPlace')} placeholder={t('otherPlace')} value={other} onChange={(e) => setOther(e.target.value)} />
            <Button onClick={() => { if (other.trim()) { setPlaces([...places, { key: `other-${newId()}`, name: other.trim() }]); setOther('') } }}>{t('add')}</Button>
          </div>
        </fieldset>
        <fieldset>
          <legend className="mb-2 text-xs font-medium text-muted">{t('purpose')}</legend>
          <div className="flex flex-wrap gap-2">{PURPOSES.map((p) => <Chip key={p} pressed={x.purposes.includes(p)} onClick={() => set({ purposes: x.purposes.includes(p) ? x.purposes.filter((v) => v !== p) : [...x.purposes, p] })}>{t(p)}</Chip>)}</div>
        </fieldset>
        <div className="grid grid-cols-2 gap-3">
          {date('plannedStart')}{date('plannedEnd')}{date('actualStart')}{date('actualEnd')}
          <Field label={t('estBudget')}><input type="number" min={0} className="input" value={x.estimatedBudget ?? ''} onChange={(e) => set({ estimatedBudget: numberOrNull(e.target.value) })} /></Field>
          <Field label={t('actBudget')}><input type="number" min={0} className="input" value={x.actualBudget ?? ''} onChange={(e) => set({ actualBudget: numberOrNull(e.target.value) })} /></Field>
        </div>
        <Field label={t('journal')}><textarea className="input" rows={3} value={x.journal} onChange={(e) => set({ journal: e.target.value })} /></Field>
        {goalIds.length > 0 && <p className="text-sm text-muted">{t('linkedGoal')}: {goalIds.map((id) => `${id} ${L(data.goals.find((g) => g.id === id)!.title)}`).join(' · ')}</p>}
        {exists && (
          <div>
            <h3 className="mb-1 text-sm font-semibold">{t('linkedActivities')}</h3>
            {logs.map((l) => <button key={l.id} type="button" className="block text-sm underline" onClick={() => openLog(l)}>{fmt(l.date)} · {l.fields.eventName || l.notes || t('done')}</button>)}
            <Button size="sm" className="mt-1" onClick={() => openLog({ templateId: 'adventure', tripId: trip.id, durationMin: 480 })}>{t('logActivity')}</Button>
          </div>
        )}
        {error && <p role="alert" className="text-sm text-coral">{error}</p>}
        <div className="flex justify-end gap-2">
          {exists && <Button variant="danger" className="mr-auto" onClick={() => window.confirm(t('confirmDelete')) && void deleteTrip(trip.id).then(onClose)}>{t('delete')}</Button>}
          <Button variant="primary" onClick={() => void save()}>{t('save')}</Button>
        </div>
      </div>
    </Modal>
  )
}
