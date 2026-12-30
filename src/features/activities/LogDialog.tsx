import { useMemo, useState } from 'react'
import { useApp, type LogRequest } from '../../app/data'
import { deleteLog, newId, put, saveLog, saveTrip } from '../../data/repo'
import { findDuplicate, goalsForLog, linkApplies } from '../../domain/activity'
import type { ActivityLog, ActivityTemplate } from '../../domain/types'
import type { StringKey } from '../../i18n/strings'
import { Button, Chip, Field, Modal } from '../../ui'
import { TemplateIcon } from '../shared'

function draft(request: LogRequest & { opened?: number }, today: string, template?: ActivityTemplate): ActivityLog {
  const { opened: _, ...preset } = request
  const now = new Date().toISOString()
  return {
    id: newId(), templateId: null, status: 'completed', date: today, durationMin: template?.defaultDuration ?? 0, notes: '', subActionIds: [], tags: [],
    contactIds: [], fields: {}, goalIds: [], excludedGoalIds: [], createdAt: now, updatedAt: now, ...preset,
  }
}

export function LogDialog({ request, onClose }: { request: LogRequest; onClose: () => void }) {
  const { data, today, t, L } = useApp()
  const existing = data.logs.find((l) => l.id === request.id)
  // The id is fixed when the form opens, so saving twice writes the same record.
  const [log, setLog] = useState<ActivityLog>(() => existing ?? draft(request, today, data.templates.find((x) => x.id === request.templateId)))
  const [picking, setPicking] = useState(!existing && !request.templateId && !request.goalIds?.length)
  const [newName, setNewName] = useState('')
  const [finishTrip, setFinishTrip] = useState(false)
  const [saving, setSaving] = useState(false)
  const [confirmed, setConfirmed] = useState(false)
  const [error, setError] = useState('')

  const template = data.templates.find((x) => x.id === log.templateId)
  const set = (patch: Partial<ActivityLog>) => { setLog((l) => ({ ...l, ...patch })); setConfirmed(false); setError('') }
  const toggle = (list: string[], id: string) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id])

  const subActions = template?.subActions.filter((s) => s.id !== 'supplement' || data.settings.supplementsApproved) ?? []
  const preview = useMemo(() => goalsForLog({ ...log, excludedGoalIds: [] }, data.links), [log, data.links])
  const needsPerson = data.links.some((k) => k.requiresContact && linkApplies({ ...k, requiresContact: false }, log)) && !log.contactIds.length
  const goalById = new Map(data.goals.map((g) => [g.id, g]))
  const showContacts = template && data.links.some((k) => k.templateId === template.id && k.requiresContact)

  if (picking) {
    return (
      <Modal title={t('logActivity')} onClose={onClose} closeLabel={t('close')}>
        <ul className="grid grid-cols-2 gap-2">
          {data.templates.map((x) => (
            <li key={x.id}>
              <button type="button" className="flex min-h-14 w-full items-center gap-3 rounded-xl border border-line bg-surface px-3 text-left text-sm font-medium hover:bg-sage"
                onClick={() => { set({ templateId: x.id, durationMin: x.defaultDuration }); setPicking(false) }}>
                <TemplateIcon name={x.icon} size={18} />{L(x.name)}
              </button>
            </li>
          ))}
        </ul>
      </Modal>
    )
  }

  async function save(status: 'completed' | 'planned') {
    if (!log.date) return setError(t('date'))
    if (status === 'completed' && log.date > today) return setError(t('futureDone'))
    if (status === 'completed' && subActions.length && !log.subActionIds.length) return setError(t('needStep'))
    const next: ActivityLog = { ...log, status, excludedGoalIds: log.excludedGoalIds.filter((id) => preview.includes(id)) }
    if (!confirmed && findDuplicate(next, data.logs)) { setConfirmed(true); return setError(t('duplicate')) }
    setSaving(true)
    try {
      await saveLog(next)
      const trip = data.trips.find((x) => x.id === next.tripId)
      if (finishTrip && trip && status === 'completed')
        await saveTrip({ ...trip, status: 'completed', actualStart: trip.actualStart || next.date }, data.destinations.filter((d) => d.tripId === trip.id))
      onClose()
    } catch (e) {
      setError(String(e))
      setSaving(false)
    }
  }

  async function addContact() {
    const name = newName.trim()
    if (!name) return
    const id = newId()
    await put('contacts', { id, name, category: log.tags.includes('colleagues') ? 'colleagues' : log.tags.includes('date') ? 'dating' : 'marketing', field: '', howMet: template ? L(template.name) : '', location: '', nextFollowUp: '', notes: '' })
    set({ contactIds: [...log.contactIds, id] })
    setNewName('')
  }

  const title = existing ? t('editRecord') : template ? L(template.name) : t('recordGoal')
  return (
    <Modal title={title} onClose={onClose} closeLabel={t('close')}>
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <Field label={t('date')}><input type="date" className="input" value={log.date} onChange={(e) => set({ date: e.target.value })} /></Field>
          {template && <Field label={t('duration')}><input type="number" min={0} className="input" value={log.durationMin} onChange={(e) => set({ durationMin: Math.max(0, Number(e.target.value)) })} /></Field>}
        </div>

        {subActions.length > 0 && (
          <fieldset>
            <legend className="mb-1 flex w-full items-center justify-between text-xs font-medium text-muted">
              {t('completedSteps')}
              <Button size="sm" variant="ghost" onClick={() => set({ subActionIds: subActions.filter((s) => s.id !== 'late').map((s) => s.id) })}>{t('allDone')}</Button>
            </legend>
            <div className="space-y-1">
              {subActions.map((s) => (
                <label key={s.id} className="flex min-h-10 items-center gap-3 rounded-lg px-2 text-sm hover:bg-sage">
                  <input type="checkbox" className="size-4" checked={log.subActionIds.includes(s.id)} onChange={() => set({ subActionIds: toggle(log.subActionIds, s.id) })} />
                  {L(s.label)}
                </label>
              ))}
            </div>
          </fieldset>
        )}

        {template && template.fields.length > 0 && (
          <div className="grid grid-cols-2 gap-3">
            {template.fields.map((f) => (
              <Field key={f} label={t(f)}>
                <input className="input" type={f === 'sleepTime' ? 'time' : f === 'distanceKm' ? 'number' : 'text'} min={0} step="0.1" value={log.fields[f] ?? ''}
                  onChange={(e) => {
                    const value = f === 'distanceKm' ? (e.target.value ? Number(e.target.value) : undefined) : e.target.value || undefined
                    const fields = { ...log.fields, [f]: value }
                    // Entering a bedtime is the confirmation that it was recorded.
                    set(f === 'sleepTime' ? { fields, subActionIds: value ? [...new Set([...log.subActionIds, 'sleep'])] : log.subActionIds.filter((x) => x !== 'sleep') } : { fields })
                  }} />
              </Field>
            ))}
          </div>
        )}

        {template && template.tags.length > 0 && (
          <fieldset>
            <legend className="mb-2 text-xs font-medium text-muted">{t('context')}</legend>
            <div className="flex flex-wrap gap-2">
              {template.tags.map((tag) => <Chip key={tag} pressed={log.tags.includes(tag)} onClick={() => set({ tags: toggle(log.tags, tag) })}>{t(`tag_${tag}` as StringKey)}</Chip>)}
            </div>
          </fieldset>
        )}

        {showContacts && (
          <fieldset>
            <legend className="mb-2 text-xs font-medium text-muted">{t('who')}</legend>
            <div className="flex max-h-28 flex-wrap gap-2 overflow-y-auto">
              {data.contacts.map((c) => <Chip key={c.id} pressed={log.contactIds.includes(c.id)} onClick={() => set({ contactIds: toggle(log.contactIds, c.id) })}>{c.name}</Chip>)}
            </div>
            <div className="mt-2 flex gap-2">
              <input className="input" aria-label={t('newContact')} placeholder={t('newContact')} value={newName} onChange={(e) => setNewName(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && void addContact()} />
              <Button onClick={() => void addContact()}>{t('add')}</Button>
            </div>
          </fieldset>
        )}

        {template?.id === 'adventure' && (
          <div className="space-y-2">
            <Field label={t('trip')}>
              <select className="input" value={log.tripId ?? ''} onChange={(e) => set({ tripId: e.target.value || undefined })}>
                <option value="">{t('none')}</option>
                {data.trips.filter((x) => x.status !== 'cancelled').map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
              </select>
            </Field>
            {log.tripId && <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={finishTrip} onChange={(e) => setFinishTrip(e.target.checked)} />{t('completeTrip')}</label>}
          </div>
        )}

        <Field label={t('notes')}><textarea className="input" rows={2} value={log.notes} onChange={(e) => set({ notes: e.target.value })} /></Field>

        <section aria-live="polite" className="rounded-xl bg-sage p-3">
          <h3 className="mb-2 text-xs font-semibold">{t('affected')}</h3>
          {preview.length ? (
            <ul className="space-y-1">
              {preview.map((id) => {
                const goal = goalById.get(id)
                return (
                  <li key={id}>
                    <label className="flex items-start gap-2 text-sm">
                      <input type="checkbox" className="mt-1" checked={!log.excludedGoalIds.includes(id)} disabled={log.goalIds.includes(id)} onChange={() => set({ excludedGoalIds: toggle(log.excludedGoalIds, id) })} />
                      <span><span className="font-semibold">{id}</span> {goal && L(goal.title)}</span>
                    </label>
                  </li>
                )
              })}
            </ul>
          ) : <p className="text-sm text-muted">{t('noAffected')}</p>}
          {needsPerson && <p className="mt-2 text-xs text-muted">{t('personHint')}</p>}
        </section>

        {(log.date < `${data.settings.planYear}-01-01` || log.date > `${data.settings.planYear}-12-31`) && <p className="text-xs text-muted">{t('outsideYear')}</p>}
        {error && <p role="alert" className="text-sm text-coral">{error}</p>}

        <div className="flex flex-wrap justify-end gap-2">
          {existing && (
            <Button variant="danger" className="mr-auto" onClick={() => { if (window.confirm(t('confirmDelete'))) void deleteLog(log.id).then(onClose) }}>{t('delete')}</Button>
          )}
          <Button disabled={saving} onClick={() => void save('planned')}>{t('savePlanned')}</Button>
          <Button variant="primary" disabled={saving} onClick={() => void save('completed')}>{confirmed ? t('saveAnyway') : t('saveDone')}</Button>
        </div>
      </div>
    </Modal>
  )
}
