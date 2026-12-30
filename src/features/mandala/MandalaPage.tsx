import { useState } from 'react'
import { useApp } from '../../app/data'
import { put, updateSettings } from '../../data/repo'
import type { CategoryId, Goal } from '../../domain/types'
import { Button, Chip, Field, Modal, PageHeader } from '../../ui'
import { StatusLabel, statusStyle, TemplateIcon, useProgressText } from '../shared'
import { GoalPanel } from './GoalPanel'

/** The eight positions around the middle of a 3×3 block. */
const AROUND = [0, 1, 2, 3, 5, 6, 7, 8]

function Tile({ goal, onOpen, roomy }: { goal: Goal; onOpen: () => void; roomy?: boolean }) {
  const { data, progress, t, L } = useApp()
  const text = useProgressText()
  const p = progress.get(goal.id)
  if (!p) return null
  const linked = data.templates.filter((x) => data.links.some((k) => k.templateId === x.id && k.goalId === goal.id))
  return (
    <button type="button" onClick={onOpen} title={L(goal.title)}
      className={`flex w-full min-w-0 flex-col gap-1 rounded-lg border text-left hover:shadow-md ${statusStyle[p.status].tile} ${roomy ? 'p-3' : 'aspect-square overflow-hidden p-1.5'}`}>
      <span className={roomy ? 'text-sm font-medium' : 'line-clamp-3 text-[11px] leading-tight font-medium'}><span className="text-muted">{goal.id}</span> {L(goal.title)}</span>
      <span className="mt-auto flex flex-col gap-0.5">
        <span className={roomy ? 'text-sm' : 'truncate text-[11px]'}>{text(p)}</span>
        <StatusLabel status={p.status} />
        {linked.length > 0 && (
          <span className="flex gap-1 text-muted" aria-label={`${t('linkedActivities')}: ${linked.map((x) => L(x.name)).join(', ')}`}>
            {linked.slice(0, 4).map((x) => <span key={x.id} title={L(x.name)}><TemplateIcon name={x.icon} size={roomy ? 14 : 11} /></span>)}
          </span>
        )}
      </span>
    </button>
  )
}

export function MandalaPage() {
  const { data, t, L } = useApp()
  const [open, setOpen] = useState<string | null>(null)
  const [category, setCategory] = useState<CategoryId>('health')
  const [view, setView] = useState<'grid' | 'list'>('grid')
  const [vision, setVision] = useState<string | null>(null)
  const goalsOf = (id: CategoryId) => data.goals.filter((g) => g.categoryId === id).sort((a, b) => a.order - b.order)

  const list = (
    <>
      <div className="mb-4 flex flex-wrap gap-2">
        {data.categories.map((c) => <Chip key={c.id} pressed={c.id === category} onClick={() => setCategory(c.id)}>{L(c.name)}</Chip>)}
      </div>
      <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {goalsOf(category).map((g) => <li key={g.id} className="flex"><Tile roomy goal={g} onOpen={() => setOpen(g.id)} /></li>)}
      </ul>
    </>
  )

  const centre = (
    <button type="button" onClick={() => setVision(data.settings.vision)} title={data.settings.vision} className="aspect-square overflow-hidden rounded-lg bg-primary p-1.5 text-center text-on-primary">
      <span className="line-clamp-5 text-[11px] leading-tight font-semibold">{data.settings.vision}</span>
    </button>
  )
  const header = (id: CategoryId, key: string) => {
    const c = data.categories.find((x) => x.id === id)!
    return (
      <button key={key} type="button" onClick={() => { setCategory(id); setView('list') }} className="flex aspect-square items-center justify-center rounded-lg bg-primary/85 p-1 text-center text-xs font-semibold text-on-primary">
        {L(c.name)}
      </button>
    )
  }

  return (
    <>
      <PageHeader title={t('mandala')}>
        <p className="text-sm text-muted">{t('boardHint')}</p>
        <div className="hidden gap-2 lg:flex">
          <Chip pressed={view === 'grid'} onClick={() => setView('grid')}>{t('gridView')}</Chip>
          <Chip pressed={view === 'list'} onClick={() => setView('list')}>{t('listView')}</Chip>
        </div>
      </PageHeader>

      {/* Small screens get one category at a time instead of 81 tiny cells. */}
      <div className="lg:hidden">
        <button type="button" onClick={() => setVision(data.settings.vision)} className="mb-4 w-full rounded-xl bg-primary p-3 text-sm font-semibold text-on-primary">{data.settings.vision}</button>
        {list}
      </div>

      <div className="hidden lg:block">
        {view === 'list' ? list : (
          <div className="overflow-x-auto">
            <div className="grid min-w-[58rem] grid-cols-3 gap-4">
              {Array.from({ length: 9 }, (_, block) => {
                const own = block === 4 ? null : data.categories[AROUND.indexOf(block)]
                return (
                  <div key={block} className="grid grid-cols-3 content-start gap-1">
                    {Array.from({ length: 9 }, (_, cell) => {
                      const i = AROUND.indexOf(cell)
                      if (!own) return cell === 4 ? <div key={cell} className="grid">{centre}</div> : header(data.categories[i]!.id, `c${cell}`)
                      if (cell === 4) return header(own.id, 'head')
                      const goal = goalsOf(own.id)[i]!
                      return <Tile key={goal.id} goal={goal} onOpen={() => setOpen(goal.id)} />
                    })}
                  </div>
                )
              })}
            </div>
          </div>
        )}
      </div>

      {open && <GoalPanel key={open} goalId={open} onClose={() => setOpen(null)} />}
      {vision !== null && (
        <Modal title={t('vision')} onClose={() => setVision(null)} closeLabel={t('close')}>
          <Field label={t('vision')}><textarea className="input" rows={3} value={vision} onChange={(e) => setVision(e.target.value)} /></Field>
          <div className="mt-3 flex justify-end"><Button variant="primary" onClick={() => void updateSettings({ vision: vision.trim() || data.settings.vision }).then(() => setVision(null))}>{t('save')}</Button></div>
          {/* Category names are editable here so the board stays entirely yours. */}
          <div className="mt-4 grid grid-cols-2 gap-2">
            {data.categories.map((c) => (
              <input key={c.id} aria-label={`${t('category')} ${L(c.name)}`} className="input" defaultValue={L(c.name)}
                onBlur={(e) => e.target.value.trim() && e.target.value !== L(c.name) && void put('categories', { ...c, name: { ...c.name, [data.settings.language]: e.target.value.trim() } })} />
            ))}
          </div>
        </Modal>
      )}
    </>
  )
}
