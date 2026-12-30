import { useState } from 'react'
import { useApp } from '../../app/data'
import { newId, put } from '../../data/repo'
import { DESTINATIONS } from '../../data/seed/other'
import type { Goal, GoalMetric, GoalState } from '../../domain/types'
import { Bar, Button, Chip, Field, Modal, numberOrNull } from '../../ui'
import { StatusLabel, TemplateIcon, useDateText, useProgressText } from '../shared'

export function GoalPanel({ goalId, onClose }: { goalId: string; onClose: () => void }) {
  const { data, progress, t, L, openLog } = useApp()
  const goal = data.goals.find((g) => g.id === goalId)
  const metric = data.metrics.find((m) => m.goalId === goalId)
  const p = progress.get(goalId)
  const text = useProgressText()
  const fmt = useDateText()
  const [editing, setEditing] = useState(false)
  const [notes, setNotes] = useState(goal?.notes ?? '')
  if (!goal || !metric || !p) return null

  const linked = data.templates.filter((x) => data.links.some((k) => k.templateId === x.id && k.goalId === goalId))
  const category = data.categories.find((c) => c.id === goal.categoryId)
  const fromRecords = metric.source.kind === 'activity' || metric.source.kind === 'trips'

  return (
    <Modal title={`${goal.id} · ${L(goal.title)}`} onClose={onClose} wide closeLabel={t('close')}>
      <div className="space-y-5">
        <div className="flex flex-wrap items-center gap-3 text-sm">
          {category && <span className="text-muted">{L(category.name)}</span>}
          <StatusLabel status={p.status} />
          {goal.optional && <span className="text-xs text-muted">{t('optional')}</span>}
        </div>
        {goal.originalTitle && <p className="text-sm text-muted">{t('originalTitle')}: “{goal.originalTitle}”</p>}
        {goal.state !== 'active' && <p className="text-sm">{t(goal.state)}: {goal.stateReason}</p>}

        <div>
          <p className="text-2xl font-semibold">{text(p)}</p>
          {p.ratio !== null && <div className="mt-2"><Bar value={p.ratio} label={t('progress')} tone={p.status === 'behind' ? 'coral' : p.status === 'completed' ? 'gold' : 'primary'} /></div>}
          {p.period && (
            <p className="mt-2 text-sm text-muted">
              {t(p.period.kind === 'week' ? 'thisWeek' : 'thisMonth')}: {p.period.current} / {p.period.target} · {p.period.met} / {p.period.elapsed} {t(p.period.kind === 'week' ? 'weeksMet' : 'monthsMet')}
            </p>
          )}
          {p.needs && <p className="mt-2 text-sm text-gold">{t(p.needs)}</p>}
          {metric.source.kind === 'appointment' && <p className="mt-2 text-sm text-muted">{t('appointmentsHint')}</p>}
        </div>

        {metric.checklist && (
          <fieldset>
            <legend className="mb-1 text-sm font-semibold">{t('checklist')}</legend>
            {metric.checklist.map((item) => (
              <label key={item.id} className="flex min-h-9 items-center gap-2 text-sm">
                <input type="checkbox" checked={item.done} onChange={() => void put('metrics', { ...metric, checklist: metric.checklist!.map((i) => (i.id === item.id ? { ...i, done: !i.done } : i)) })} />
                {item.label}
              </label>
            ))}
          </fieldset>
        )}

        {linked.length > 0 && (
          <div>
            <h3 className="mb-2 text-sm font-semibold">{t('linkedActivities')}</h3>
            <div className="flex flex-wrap gap-2">
              {linked.map((x) => <Button key={x.id} size="sm" onClick={() => openLog({ templateId: x.id, durationMin: x.defaultDuration })}><TemplateIcon name={x.icon} size={14} />{L(x.name)}</Button>)}
            </div>
          </div>
        )}
        {(fromRecords || metric.type === 'milestone' || metric.type === 'monthly_reflection') && metric.source.kind !== 'destinations' && (
          <Button onClick={() => openLog({ goalIds: [goalId] })}>{t('recordGoal')}</Button>
        )}

        <div>
          <h3 className="mb-1 text-sm font-semibold">{t('history')}</h3>
          {p.contributions.length ? (
            <ul className="max-h-48 divide-y divide-line overflow-y-auto">
              {p.contributions.map((c) => (
                <li key={c.key} className="flex items-center justify-between gap-3 py-2 text-sm">
                  <span>{fmt(c.date, { day: 'numeric', month: 'short', year: 'numeric' })} · {c.label}</span>
                  {c.logId && <Button size="sm" variant="ghost" onClick={() => openLog(data.logs.find((l) => l.id === c.logId))}>{t('edit')}</Button>}
                </li>
              ))}
            </ul>
          ) : <p className="text-sm text-muted">{t('noRecords')}</p>}
        </div>

        <Field label={t('notes')}>
          <textarea className="input" rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} onBlur={() => notes !== goal.notes && void put('goals', { ...goal, notes })} />
        </Field>

        {editing ? <Settings goal={goal} metric={metric} notes={notes} onDone={() => setEditing(false)} /> : <Button onClick={() => setEditing(true)}>{t('goalSettings')}</Button>}
      </div>
    </Modal>
  )
}

function Settings({ goal, metric, notes, onDone }: { goal: Goal; metric: GoalMetric; notes: string; onDone: () => void }) {
  const { t } = useApp()
  const [g, setG] = useState(goal)
  const [m, setM] = useState(metric)
  const [error, setError] = useState('')
  const src = m.source

  async function save() {
    if (!g.title.en.trim() && !g.title.vi.trim()) return setError(t('title'))
    if (g.state !== 'active' && !g.stateReason.trim()) return setError(t('reasonRequired'))
    await put('goals', { ...g, notes })
    await put('metrics', { ...m, checklist: m.checklist?.filter((i) => i.label.trim()) })
    onDone()
  }

  return (
    <fieldset className="space-y-3 rounded-xl border border-line p-3">
      <legend className="px-1 text-sm font-semibold">{t('goalSettings')}</legend>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label={t('titleEn')}><input className="input" value={g.title.en} onChange={(e) => setG({ ...g, title: { ...g.title, en: e.target.value } })} /></Field>
        <Field label={t('titleVi')}><input className="input" value={g.title.vi} onChange={(e) => setG({ ...g, title: { ...g.title, vi: e.target.value } })} /></Field>
        <Field label={t('status')}>
          <select className="input" value={g.state} onChange={(e) => setG({ ...g, state: e.target.value as GoalState })}>
            {(['active', 'paused', 'exempt', 'not_applicable'] as const).map((s) => <option key={s} value={s}>{t(s)}</option>)}
          </select>
        </Field>
        {g.state !== 'active' && <Field label={t('reason')}><input className="input" value={g.stateReason} onChange={(e) => setG({ ...g, stateReason: e.target.value })} /></Field>}
        {['weekly', 'monthly', 'daily', 'financial'].includes(m.type) && !(src.kind === 'finance' && src.measure === 'debt') && (
          <Field label={`${t('periodTarget')}${m.type === 'daily' || src.kind === 'appointment' ? ' (%)' : ''}`}>
            <input type="number" min={0} className="input" value={m.target ?? ''} onChange={(e) => setM({ ...m, target: numberOrNull(e.target.value) })} />
          </Field>
        )}
        {!['daily', 'external', 'milestone', 'checklist', 'financial'].includes(m.type) && !(src.kind === 'appointment' && src.medical === 'any') && (
          <Field label={t('annualTarget')}><input type="number" min={0} className="input" value={m.annualTarget ?? ''} onChange={(e) => setM({ ...m, annualTarget: numberOrNull(e.target.value) })} /></Field>
        )}
        {src.kind === 'sleep' && <Field label={t('cutoff')}><input type="time" className="input" value={m.cutoff ?? '00:00'} onChange={(e) => setM({ ...m, cutoff: e.target.value })} /></Field>}
        {m.countBy === 'contact' && goal.id === 'R03' && <Field label={t('locationFilter')}><input className="input" value={m.locationFilter ?? ''} onChange={(e) => setM({ ...m, locationFilter: e.target.value })} /></Field>}
      </div>
      {src.kind === 'destinations' && (
        <div>
          <p className="mb-2 text-xs font-medium text-muted">{t('places')}</p>
          <div className="flex flex-wrap gap-2">
            {Object.entries(DESTINATIONS).map(([key, name]) => {
              const on = src.keys.includes(key)
              const keys = on ? src.keys.filter((k) => k !== key) : [...src.keys, key]
              return <Chip key={key} pressed={on} onClick={() => keys.length && setM({ ...m, source: { ...src, keys }, annualTarget: src.mode === 'all' ? keys.length : 1 })}>{name}</Chip>
            })}
          </div>
        </div>
      )}
      {m.checklist && (
        <div className="space-y-2">
          {m.checklist.map((item) => <input key={item.id} aria-label={t('checklist')} className="input" value={item.label} onChange={(e) => setM({ ...m, checklist: m.checklist!.map((i) => (i.id === item.id ? { ...i, label: e.target.value } : i)) })} />)}
          <Button size="sm" onClick={() => setM({ ...m, checklist: [...m.checklist!, { id: newId(), label: '…', done: false }] })}>{t('add')}</Button>
        </div>
      )}
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={g.optional} onChange={(e) => setG({ ...g, optional: e.target.checked })} />{t('excludeOptional')}</label>
      {error && <p role="alert" className="text-sm text-coral">{error}</p>}
      <div className="flex justify-end gap-2">
        <Button onClick={onDone}>{t('cancel')}</Button>
        <Button variant="primary" onClick={() => void save()}>{t('save')}</Button>
      </div>
    </fieldset>
  )
}
