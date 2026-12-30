import { useState } from 'react'
import { useApp } from '../../app/data'
import { deleteProject, newId, put, remove } from '../../data/repo'
import type { Project } from '../../domain/types'
import { Bar, Button, Card, Field, PageHeader } from '../../ui'

export function ProjectsPage() {
  const { data, today, t } = useApp()
  const [name, setName] = useState('')
  const add = () => {
    if (!name.trim()) return
    void put('projects', { id: newId(), title: name.trim(), goalId: null, targetDate: '', notes: '', status: 'active', completedDate: '' })
    setName('')
  }
  return (
    <>
      <PageHeader title={t('projects')}>
        <input className="input !w-56" aria-label={t('addProject')} placeholder={t('addProject')} value={name} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && add()} />
        <Button variant="primary" onClick={add}>{t('add')}</Button>
      </PageHeader>
      <div className="grid items-start gap-4 lg:grid-cols-2">
        {data.projects.map((p) => <ProjectCard key={p.id} project={p} overdue={p.status === 'active' && !!p.targetDate && p.targetDate < today} />)}
      </div>
    </>
  )
}

function ProjectCard({ project, overdue }: { project: Project; overdue: boolean }) {
  const { data, today, t, L } = useApp()
  const [step, setStep] = useState('')
  const steps = data.milestones.filter((m) => m.projectId === project.id).sort((a, b) => a.order - b.order)
  const done = steps.filter((s) => s.done).length
  const save = (patch: Partial<Project>) => void put('projects', { ...project, ...patch })
  const addStep = () => {
    if (!step.trim()) return
    void put('milestones', { id: newId(), projectId: project.id, title: step.trim(), done: false, dueDate: '', order: (steps.at(-1)?.order ?? -1) + 1 })
    setStep('')
  }
  return (
    <Card className={overdue ? '!border-coral' : project.status === 'done' ? '!border-gold' : ''}>
      <input aria-label={t('title')} className="mb-3 w-full bg-transparent text-base font-semibold" defaultValue={project.title} onBlur={(e) => e.target.value.trim() && save({ title: e.target.value.trim() })} />
      {overdue && <p className="mb-2 text-xs font-medium text-coral">{t('overdue')}</p>}
      {steps.length > 0 && <Bar value={done / steps.length} label={`${project.title} ${done}/${steps.length}`} tone="gold" />}
      <ul className="my-3 space-y-1">
        {steps.map((s) => (
          <li key={s.id} className="flex items-center gap-2 text-sm">
            <input type="checkbox" aria-label={s.title} checked={s.done} onChange={() => void put('milestones', { ...s, done: !s.done })} />
            <span className={`flex-1 ${s.done ? 'text-muted line-through' : ''}`}>{s.title}</span>
            <input type="date" aria-label={`${s.title} ${t('targetDate')}`} className={`w-32 bg-transparent text-xs ${!s.done && s.dueDate && s.dueDate < today ? 'text-coral' : 'text-muted'}`} value={s.dueDate} onChange={(e) => void put('milestones', { ...s, dueDate: e.target.value })} />
            <button type="button" className="px-1 text-muted" aria-label={`${t('delete')} ${s.title}`} onClick={() => window.confirm(t('confirmDelete')) && void remove('milestones', s.id)}>×</button>
          </li>
        ))}
      </ul>
      <div className="mb-3 flex gap-2">
        <input className="input" aria-label={t('addStep')} placeholder={t('addStep')} value={step} onChange={(e) => setStep(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && addStep()} />
        <Button onClick={addStep}>{t('add')}</Button>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <Field label={t('targetDate')}><input type="date" className="input" value={project.targetDate} onChange={(e) => save({ targetDate: e.target.value })} /></Field>
        <Field label={t('status')}>
          <select className="input" value={project.status} onChange={(e) => { const status = e.target.value as Project['status']; save({ status, completedDate: status === 'done' ? today : '' }) }}>
            <option value="active">{t('active')}</option><option value="on_hold">{t('on_hold')}</option><option value="done">{t('projectDone')}</option>
          </select>
        </Field>
        <Field label={t('linkedGoal')} className="col-span-2">
          <select className="input" value={project.goalId ?? ''} onChange={(e) => save({ goalId: e.target.value || null })}>
            <option value="">{t('none')}</option>
            {data.goals.filter((g) => data.metrics.find((m) => m.goalId === g.id)?.type === 'milestone' && g.categoryId !== 'travel').map((g) => <option key={g.id} value={g.id}>{g.id} {L(g.title)}</option>)}
          </select>
        </Field>
        <Field label={t('notes')} className="col-span-2"><textarea className="input" rows={2} defaultValue={project.notes} onBlur={(e) => save({ notes: e.target.value })} /></Field>
      </div>
      <Button size="sm" variant="danger" className="mt-3" onClick={() => window.confirm(t('confirmDelete')) && void deleteProject(project.id)}>{t('delete')}</Button>
    </Card>
  )
}
