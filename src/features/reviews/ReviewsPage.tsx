import { lazy, Suspense, useState } from 'react'
import { useApp } from '../../app/data'
import { put } from '../../data/repo'
import { addDaysIso, monthOf, monthsOfYear, weekStart } from '../../domain/dates'
import type { CategoryId, Review } from '../../domain/types'
import type { StringKey } from '../../i18n/strings'
import { Button, Card, Chip, Empty, Field, PageHeader } from '../../ui'
import { useDateText } from '../shared'

const Wheel = lazy(() => import('../charts').then((m) => ({ default: m.Wheel })))

export function ReviewsPage() {
  const { data, today, t } = useApp()
  const fmt = useDateText()
  const [type, setType] = useState<'weekly' | 'monthly'>('weekly')
  const start = `${data.settings.planYear}-01-01`
  const base = today < start ? start : today
  const [week, setWeek] = useState(weekStart(base))
  const [month, setMonth] = useState(monthOf(base))
  const period = type === 'weekly' ? week : month
  const id = `${type}:${period}`
  const saved = data.reviews.find((r) => r.id === id)
  const ceo = data.logs.filter((l) => l.templateId === 'ceo' && l.status === 'completed' && l.date.startsWith(String(data.settings.planYear))).length

  return (
    <>
      <PageHeader title={t('reviews')}>
        <Chip pressed={type === 'weekly'} onClick={() => setType('weekly')}>{t('weeklyReview')}</Chip>
        <Chip pressed={type === 'monthly'} onClick={() => setType('monthly')}>{t('monthlyReview')}</Chip>
      </PageHeader>
      <p className="mb-4 text-sm text-muted">{t('ceoCount')}: {ceo} / 12</p>
      <div className="mb-4 flex items-center gap-2">
        {type === 'weekly'
          ? <Field label={t('weekOf')}><input type="date" className="input" value={week} onChange={(e) => e.target.value && setWeek(weekStart(e.target.value))} /></Field>
          : <Field label={t('month')}><select className="input !w-48" value={month} onChange={(e) => setMonth(e.target.value)}>{monthsOfYear(data.settings.planYear).map((m) => <option key={m} value={m}>{fmt(m, { month: 'long', year: 'numeric' })}</option>)}</select></Field>}
      </div>
      <ReviewForm key={id} review={saved ?? { id, type, period, answers: {}, scores: {}, updatedAt: '' }} />
    </>
  )
}

function ReviewForm({ review }: { review: Review }) {
  const { data, today, t, L } = useApp()
  const fmt = useDateText()
  const [r, setR] = useState(review)
  const [done, setDone] = useState(false)
  const [compare, setCompare] = useState('')
  const weekly = r.type === 'weekly'
  const answer = (key: string, value: string) => { setR({ ...r, answers: { ...r.answers, [key]: value } }); setDone(false) }
  const score = (c: CategoryId, v: number) => { setR({ ...r, scores: { ...r.scores, [c]: v } }); setDone(false) }
  const save = () => void put('reviews', { ...r, updatedAt: new Date().toISOString() }).then(() => setDone(true))

  const end = addDaysIso(r.period, 6)
  const routines = weekly
    ? data.schedules.filter((s) => s.active && s.freq !== 'monthly').map((s) => {
        const x = data.templates.find((v) => v.id === s.templateId)!
        const target = s.freq === 'daily' ? 7 : s.weekdays.length
        const actual = new Set(data.logs.filter((l) => l.status === 'completed' && l.templateId === x.id && l.date >= r.period && l.date <= end).map((l) => (s.freq === 'daily' ? l.date : l.id))).size
        return { id: x.id, name: L(x.name), actual, target }
      })
    : []
  const others = data.reviews.filter((x) => x.type === r.type && x.id !== r.id).sort((a, b) => b.period.localeCompare(a.period))
  const previous = others.find((x) => x.period === compare)
  const label = (p: string) => (weekly ? fmt(p, { day: 'numeric', month: 'short', year: 'numeric' }) : fmt(p, { month: 'long', year: 'numeric' }))
  const box = (key: StringKey, field: string = key) => <Field label={t(key)}><textarea className="input" rows={3} value={r.answers[field] ?? ''} onChange={(e) => answer(field, e.target.value)} /></Field>

  return (
    <div className="grid items-start gap-4 lg:grid-cols-2">
      <Card title={t(weekly ? 'weeklyReview' : 'monthlyReview')}>
        <div className="space-y-3">
          {weekly ? (
            <>
              {box('q_well')}
              {box('q_missed')}
              {box('q_simplify')}
              <fieldset className="space-y-2">
                <legend className="mb-1 text-xs font-medium text-muted">{t('q_priorities')}</legend>
                {[1, 2, 3].map((n) => <input key={n} className="input" aria-label={`${t('q_priorities')} ${n}`} placeholder={`${n}.`} value={r.answers[`p${n}`] ?? ''} onChange={(e) => answer(`p${n}`, e.target.value)} />)}
              </fieldset>
            </>
          ) : (
            <>
              <p className="text-xs text-muted">{t('scoreHint')}</p>
              {data.categories.map((c) => (
                <label key={c.id} className="grid grid-cols-[8rem_1fr_2rem] items-center gap-2 text-sm">
                  {L(c.name)}
                  {/* Unscored areas stay unscored until touched. */}
                  <input type="range" min={1} max={10} value={r.scores[c.id] ?? 5} className={r.scores[c.id] ? '' : 'opacity-40'} onChange={(e) => score(c.id, Number(e.target.value))} onClick={(e) => score(c.id, Number(e.currentTarget.value))} />
                  <span className="text-right font-semibold">{r.scores[c.id] ?? '—'}</span>
                </label>
              ))}
              {box('q_happy')}{box('q_attention')}{box('q_change')}
            </>
          )}
          <div className="flex items-center justify-end gap-3">
            {done && <span role="status" className="text-sm text-primary">{t('savedOk')}</span>}
            <Button variant="primary" onClick={save}>{t('save')}</Button>
          </div>
        </div>
      </Card>

      <div className="space-y-4">
        {weekly ? (
          <Card title={t('routineCheck')}>
            <ul className="space-y-1 text-sm">
              {routines.map((x) => (
                <li key={x.id} className="flex justify-between"><span>{x.name}</span><span className={x.actual < x.target && end < today ? 'text-coral' : 'text-muted'}>{x.actual} / {x.target}</span></li>
              ))}
            </ul>
          </Card>
        ) : (
          <>
            {others.length > 0 && (
              <Field label={t('compareWith')}>
                <select className="input" value={compare} onChange={(e) => setCompare(e.target.value)}>
                  <option value="">{t('none')}</option>
                  {others.map((x) => <option key={x.id} value={x.period}>{label(x.period)}</option>)}
                </select>
              </Field>
            )}
            <Suspense fallback={<Empty>{t('loading')}</Empty>}>
              <Wheel series={[{ name: label(r.period), scores: r.scores }, ...(previous ? [{ name: label(previous.period), scores: previous.scores }] : [])]} />
            </Suspense>
          </>
        )}
        <Card title={t('pastReviews')}>
          {!others.length && <Empty>{t('noRecords')}</Empty>}
          {others.map((x) => (
            <details key={x.id} className="border-b border-line py-2 text-sm last:border-0">
              <summary className="cursor-pointer font-medium">{label(x.period)}</summary>
              {Object.entries(x.answers).filter(([, v]) => v).map(([k, v]) => <p key={k} className="mt-1"><span className="text-muted">{/^p\d$/.test(k) ? `${k.slice(1)}.` : t(k as StringKey)}</span> {v}</p>)}
              {Object.keys(x.scores).length > 0 && <p className="mt-1 text-muted">{data.categories.filter((c) => x.scores[c.id]).map((c) => `${L(c.name)} ${x.scores[c.id]}`).join(' · ')}</p>}
            </details>
          ))}
        </Card>
      </div>
    </div>
  )
}
