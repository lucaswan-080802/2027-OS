import { useState } from 'react'
import { useApp } from '../../app/data'
import { deleteContact, newId, put, remove } from '../../data/repo'
import { CONTACT_CATEGORIES, type Contact, type ContactCategory } from '../../domain/types'
import { Button, Card, Empty, Field, Modal, PageHeader } from '../../ui'
import { useDateText } from '../shared'

export function PeoplePage() {
  const { data, progress, today, t } = useApp()
  const fmt = useDateText()
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('')
  const [editing, setEditing] = useState<Contact | null>(null)
  const last = (id: string) => data.interactions.filter((i) => i.contactId === id).map((i) => i.date).sort().at(-1) ?? ''
  const q = query.trim().toLowerCase()
  const list = data.contacts
    .filter((c) => (!category || c.category === category) && (!q || [c.name, c.field, c.location, c.notes].join(' ').toLowerCase().includes(q)))
    .sort((a, b) => a.name.localeCompare(b.name, 'vi'))
  const blank = (): Contact => ({ id: newId(), name: '', category: 'marketing', field: '', howMet: '', location: '', nextFollowUp: '', notes: '' })

  return (
    <>
      <PageHeader title={t('people')}><Button variant="primary" onClick={() => setEditing(blank())}>{t('addContact')}</Button></PageHeader>
      <p className="mb-4 text-sm"><strong>{progress.get('R06')?.current ?? 0}</strong> {t('uniqueMeaningful')} · {data.settings.planYear}</p>
      <div className="mb-4 flex flex-wrap gap-2">
        <input className="input !w-64" type="search" aria-label={t('search')} placeholder={t('search')} value={query} onChange={(e) => setQuery(e.target.value)} />
        <select className="input !w-56" aria-label={t('category')} value={category} onChange={(e) => setCategory(e.target.value)}>
          <option value="">{t('all')}</option>
          {CONTACT_CATEGORIES.map((c) => <option key={c} value={c}>{t(`cc_${c}`)}</option>)}
        </select>
      </div>
      <Card>
        {!list.length && <Empty>{t('noPeople')}</Empty>}
        <ul className="divide-y divide-line">
          {list.map((c) => (
            <li key={c.id}>
              <button type="button" onClick={() => setEditing(c)} className="flex w-full flex-wrap items-center gap-x-4 py-3 text-left text-sm hover:bg-sage">
                <span className="min-w-40 font-medium">{c.name}</span>
                <span className="text-muted">{t(`cc_${c.category}`)}</span>
                <span className="text-muted">{c.location}</span>
                <span className="ml-auto text-xs text-muted">{last(c.id) && `${t('lastSeen')}: ${fmt(last(c.id))}`}</span>
                {c.nextFollowUp && <span className={`text-xs ${c.nextFollowUp < today ? 'font-medium text-coral' : 'text-primary'}`}>{t('followUp')}: {fmt(c.nextFollowUp)}</span>}
              </button>
            </li>
          ))}
        </ul>
      </Card>
      {editing && <ContactDialog key={editing.id} contact={editing} onClose={() => setEditing(null)} />}
    </>
  )
}

function ContactDialog({ contact, onClose }: { contact: Contact; onClose: () => void }) {
  const { data, today, t } = useApp()
  const fmt = useDateText()
  const [c, setC] = useState(contact)
  const [when, setWhen] = useState(today)
  const [note, setNote] = useState('')
  const [meaningful, setMeaningful] = useState(false)
  const [error, setError] = useState('')
  const exists = data.contacts.some((x) => x.id === contact.id)
  const history = data.interactions.filter((i) => i.contactId === contact.id).sort((a, b) => b.date.localeCompare(a.date))
  const text = (k: 'name' | 'field' | 'howMet' | 'location') => <Field label={t(k)}><input className="input" value={c[k]} onChange={(e) => { setC({ ...c, [k]: e.target.value }); setError('') }} /></Field>
  async function save() {
    if (!c.name.trim()) return setError(t('name'))
    await put('contacts', { ...c, name: c.name.trim() })
    onClose()
  }
  return (
    <Modal title={c.name || t('addContact')} onClose={onClose} wide closeLabel={t('close')}>
      <div className="grid grid-cols-2 gap-3">
        {text('name')}
        <Field label={t('category')}><select className="input" value={c.category} onChange={(e) => setC({ ...c, category: e.target.value as ContactCategory })}>{CONTACT_CATEGORIES.map((x) => <option key={x} value={x}>{t(`cc_${x}`)}</option>)}</select></Field>
        {text('field')}{text('howMet')}{text('location')}
        <Field label={t('followUp')}><input type="date" className="input" value={c.nextFollowUp} onChange={(e) => setC({ ...c, nextFollowUp: e.target.value })} /></Field>
        <Field label={t('notes')} className="col-span-2"><textarea className="input" rows={2} value={c.notes} onChange={(e) => setC({ ...c, notes: e.target.value })} /></Field>
      </div>
      {error && <p role="alert" className="mt-2 text-sm text-coral">{error}</p>}
      <div className="mt-4 flex justify-end gap-2">
        {exists && <Button variant="danger" className="mr-auto" onClick={() => window.confirm(t('confirmDelete')) && void deleteContact(c.id).then(onClose)}>{t('delete')}</Button>}
        <Button variant="primary" onClick={() => void save()}>{t('save')}</Button>
      </div>
      {exists && (
        <div className="mt-5 border-t border-line pt-4">
          <h3 className="mb-2 text-sm font-semibold">{t('addInteraction')}</h3>
          <div className="flex flex-wrap items-center gap-2">
            <input type="date" aria-label={t('date')} max={today} className="input !w-40" value={when} onChange={(e) => setWhen(e.target.value)} />
            <input aria-label={t('notes')} placeholder={t('notes')} className="input min-w-40 flex-1 !w-auto" value={note} onChange={(e) => setNote(e.target.value)} />
            <label className="flex items-center gap-1 text-sm"><input type="checkbox" checked={meaningful} onChange={(e) => setMeaningful(e.target.checked)} />{t('meaningful')}</label>
            <Button onClick={() => { if (when && when <= today) { void put('interactions', { id: newId(), contactId: c.id, date: when, logId: null, meaningful, notes: note }); setNote(''); setMeaningful(false) } }}>{t('add')}</Button>
          </div>
          <ul className="mt-3 divide-y divide-line">
            {history.map((i) => (
              <li key={i.id} className="flex items-center gap-2 py-1.5 text-sm">
                <span className="w-24 text-muted">{fmt(i.date)}</span>
                <span className="flex-1">{i.meaningful && <span className="mr-1 text-gold" title={t('meaningful')}>★</span>}{i.notes}</span>
                {!i.logId && <button type="button" aria-label={t('delete')} className="px-2 text-muted" onClick={() => window.confirm(t('confirmDelete')) && void remove('interactions', i.id)}>×</button>}
              </li>
            ))}
          </ul>
        </div>
      )}
    </Modal>
  )
}
