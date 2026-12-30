import { useState } from 'react'
import { useApp } from '../../app/data'
import { createBackup, download, parseBackup, resetAll, restoreBackup, type Backup } from '../../data/backup'
import { put, updateSettings } from '../../data/repo'
import { activityCsv, financeCsv, habitCsv } from '../../domain/csv'
import type { AppSettings } from '../../domain/types'
import { Button, Card, Field, Modal, numberOrNull, PageHeader } from '../../ui'

export function SettingsPage() {
  const { data, today, t } = useApp()
  const s = data.settings
  const [pending, setPending] = useState<Backup | null>(null)
  const [message, setMessage] = useState<{ text: string; bad?: boolean } | null>(null)

  async function exportJson() {
    await updateSettings({ lastBackupAt: today })
    download(`mandala-backup-${today}.json`, JSON.stringify(await createBackup(), null, 2), 'application/json')
  }
  async function read(file: File | undefined) {
    if (!file) return
    setMessage(null)
    try {
      if (file.size > 20_000_000) throw new Error('This file is too large to be a MANDALA backup.')
      setPending(parseBackup(await file.text()))
    } catch (e) {
      setMessage({ text: e instanceof Error ? e.message : String(e), bad: true })
    }
  }
  async function restore() {
    if (!pending) return
    try {
      await restoreBackup(pending)
      setMessage({ text: t('restored') })
    } catch (e) {
      setMessage({ text: String(e), bad: true })
    }
    setPending(null)
  }

  return (
    <>
      <PageHeader title={t('settings')} />
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <Card>
          <div className="space-y-3">
            <Field label={t('language')}><select className="input" value={s.language} onChange={(e) => void updateSettings({ language: e.target.value as AppSettings['language'] })}><option value="en">English</option><option value="vi">Tiếng Việt</option></select></Field>
            <Field label={t('theme')}><select className="input" value={s.theme} onChange={(e) => void updateSettings({ theme: e.target.value as AppSettings['theme'] })}>{(['system', 'light', 'dark'] as const).map((v) => <option key={v} value={v}>{t(v)}</option>)}</select></Field>
            <Field label={t('vision')}><textarea className="input" rows={2} defaultValue={s.vision} onBlur={(e) => e.target.value.trim() && void updateSettings({ vision: e.target.value.trim() })} /></Field>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={s.supplementsApproved} onChange={(e) => void updateSettings({ supplementsApproved: e.target.checked })} />{t('supplements')}</label>
            <p className="text-xs text-muted">{s.timezone} · {s.currency} · {s.planYear}</p>
          </div>
        </Card>
        <Card title={t('backup')}>
          <p className="mb-3 text-sm text-muted">{t('privacy')}</p>
          <div className="flex flex-wrap gap-2">
            <Button variant="primary" onClick={() => void exportJson()}>{t('exportJson')}</Button>
            <Button onClick={() => download(`mandala-habits-${today}.csv`, habitCsv(data), 'text/csv')}>{t('csvHabits')}</Button>
            <Button onClick={() => download(`mandala-activities-${today}.csv`, activityCsv(data), 'text/csv')}>{t('csvActivities')}</Button>
            <Button onClick={() => download(`mandala-finance-${today}.csv`, financeCsv(data), 'text/csv')}>{t('csvFinance')}</Button>
          </div>
          <p className="mt-2 text-xs text-muted">{t('lastBackup')}: {s.lastBackupAt || t('never')}</p>
          <Field label={t('importJson')} className="mt-4"><input type="file" accept="application/json,.json" className="input" onChange={(e) => { void read(e.target.files?.[0]); e.target.value = '' }} /></Field>
          {message && <p role={message.bad ? 'alert' : 'status'} className={`mt-2 text-sm ${message.bad ? 'text-coral' : 'text-primary'}`}>{message.text}</p>}
          <Button variant="danger" className="mt-6" onClick={() => window.confirm(t('resetConfirm')) && void resetAll()}>{t('reset')}</Button>
        </Card>
      </div>
      {pending && (
        <Modal title={t('importJson')} onClose={() => setPending(null)} closeLabel={t('close')}>
          <p className="mb-2 text-sm">{t('backupContains')} {pending.exportedAt.slice(0, 10)}: {pending.tables.logs.length} {t('records')}, {pending.tables.transactions.length} {t('transactions').toLowerCase()}, {pending.tables.contacts.length} {t('people').toLowerCase()}.</p>
          <p className="mb-4 text-sm font-medium text-coral">{t('replaceConfirm')}</p>
          <div className="flex justify-end gap-2"><Button onClick={() => setPending(null)}>{t('cancel')}</Button><Button variant="danger" onClick={() => void restore()}>{t('replace')}</Button></div>
        </Modal>
      )}
    </>
  )
}

export function Onboarding() {
  const { data, t } = useApp()
  const [savings, setSavings] = useState('')
  const [debt, setDebt] = useState('')
  const [lang, setLang] = useState(data.settings.language)
  const [approved, setApproved] = useState(false)

  async function finish() {
    const fund = data.financialGoals.find((f) => f.id === 'fund-savings')
    const card = data.financialGoals.find((f) => f.kind === 'debt')
    if (fund && numberOrNull(savings) !== null) await put('financialGoals', { ...fund, opening: numberOrNull(savings) })
    if (card && numberOrNull(debt) !== null) await put('financialGoals', { ...card, opening: numberOrNull(debt) })
    await updateSettings({ onboarded: true, language: lang, supplementsApproved: approved })
  }

  return (
    <Modal title={t('welcome')} onClose={() => void updateSettings({ onboarded: true })} closeLabel={t('close')}>
      <div className="space-y-3">
        <p className="text-sm text-muted">{t('welcomeNote')}</p>
        <Field label={t('language')}><select className="input" value={lang} onChange={(e) => { setLang(e.target.value as AppSettings['language']); void updateSettings({ language: e.target.value as AppSettings['language'] }) }}><option value="en">English</option><option value="vi">Tiếng Việt</option></select></Field>
        <Field label={`${t('savedSoFar')} (VND)`}><input type="number" min={0} className="input" value={savings} onChange={(e) => setSavings(e.target.value)} /></Field>
        <Field label={`${t('debt')} (VND)`}><input type="number" min={0} className="input" value={debt} onChange={(e) => setDebt(e.target.value)} /></Field>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={approved} onChange={(e) => setApproved(e.target.checked)} />{t('supplements')}</label>
        <p className="text-xs text-muted">{t('privacy')}</p>
        <div className="flex justify-end"><Button variant="primary" onClick={() => void finish()}>{t('start')}</Button></div>
      </div>
    </Modal>
  )
}
