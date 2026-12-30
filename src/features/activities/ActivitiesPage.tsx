import { useState } from 'react'
import { useApp } from '../../app/data'
import { saveLog } from '../../data/repo'
import { goalsForLog } from '../../domain/activity'
import { Button, Card, Chip, Empty, PageHeader } from '../../ui'
import { TemplateIcon, useDateText } from '../shared'

export function ActivitiesPage() {
  const { data, today, t, L, openLog } = useApp()
  const fmt = useDateText()
  const [filter, setFilter] = useState('')
  const [limit, setLimit] = useState(30)
  const logs = [...data.logs].filter((l) => !filter || l.templateId === filter).sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt))

  return (
    <>
      <PageHeader title={t('activities')}><Button variant="primary" onClick={() => openLog()}>{t('logActivity')}</Button></PageHeader>
      <ul className="mb-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {data.templates.map((x) => {
          const goals = [...new Set(data.links.filter((k) => k.templateId === x.id).map((k) => k.goalId))].sort()
          return (
            <li key={x.id} className="flex flex-col gap-2 rounded-2xl border border-line bg-surface p-4">
              <h2 className="flex items-center gap-2 text-sm font-semibold"><TemplateIcon name={x.icon} />{L(x.name)}</h2>
              <p className="text-xs text-muted">{goals.join(' · ')}</p>
              <Button size="sm" className="mt-auto" onClick={() => openLog({ templateId: x.id, durationMin: x.defaultDuration })} aria-label={`${t('log')} ${L(x.name)}`}>{t('log')}</Button>
            </li>
          )
        })}
      </ul>
      <Card title={t('history')}>
        <div className="mb-3 flex flex-wrap gap-2">
          <Chip pressed={!filter} onClick={() => setFilter('')}>{t('all')}</Chip>
          {data.templates.filter((x) => data.logs.some((l) => l.templateId === x.id)).map((x) => <Chip key={x.id} pressed={filter === x.id} onClick={() => setFilter(x.id)}>{L(x.name)}</Chip>)}
        </div>
        {!logs.length && <Empty>{t('noRecords')}</Empty>}
        <ul className="divide-y divide-line">
          {logs.slice(0, limit).map((l) => {
            const x = data.templates.find((v) => v.id === l.templateId)
            const name = x ? L(x.name) : t('recordGoal')
            return (
              <li key={l.id} className="flex flex-wrap items-center gap-3 py-2 text-sm">
                <span className="w-24 text-muted">{fmt(l.date)}</span>
                <span className="min-w-0 flex-1">
                  <span className="font-medium">{name}</span>
                  {l.status !== 'completed' && <span className="ml-2 text-xs text-primary">{t(l.status)}</span>}
                  <span className="block truncate text-xs text-muted">{goalsForLog(l, data.links).join(' · ')} {l.notes}</span>
                </span>
                {l.status === 'planned' && (x?.subActions.length
                  ? <Button size="sm" onClick={() => openLog({ ...l, status: 'completed' })}>{t('markDone')}</Button>
                  : l.date <= today && <Button size="sm" onClick={() => void saveLog({ ...l, status: 'completed' })}>{t('markDone')}</Button>)}
                <Button size="sm" variant="ghost" onClick={() => openLog(l)} aria-label={`${t('edit')} ${name} ${fmt(l.date)}`}>{t('edit')}</Button>
              </li>
            )
          })}
        </ul>
        {logs.length > limit && <Button className="mt-3" onClick={() => setLimit(limit + 50)}>{t('more')}</Button>}
      </Card>
    </>
  )
}
