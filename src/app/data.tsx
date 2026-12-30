import { useLiveQuery } from 'dexie-react-hooks'
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { loadSnapshot } from '../data/repo'
import { todayIn } from '../domain/dates'
import { computeProgress, type Progress } from '../domain/engine'
import type { ActivityLog, Bilingual, Lang, Snapshot } from '../domain/types'
import { translate, type StringKey } from '../i18n/strings'
import { LogDialog } from '../features/activities/LogDialog'

/** What the log dialog opens with: an existing record, or a few preset values. */
export type LogRequest = Partial<ActivityLog>

interface App {
  data: Snapshot
  progress: Map<string, Progress>
  today: string
  lang: Lang
  t: (key: StringKey) => string
  L: (text: Bilingual) => string
  openLog: (request?: LogRequest) => void
}

const Ctx = createContext<App | null>(null)
export const useApp = () => {
  const app = useContext(Ctx)
  if (!app) throw new Error('useApp outside DataProvider')
  return app
}

function useToday(timezone: string) {
  const [today, setToday] = useState(() => todayIn(timezone))
  useEffect(() => {
    const tick = () => setToday(todayIn(timezone))
    tick()
    const id = setInterval(tick, 60_000)
    return () => clearInterval(id)
  }, [timezone])
  return today
}

export function DataProvider({ children }: { children: ReactNode }) {
  const [error, setError] = useState('')
  const data = useLiveQuery(() => loadSnapshot().catch((e: unknown) => { setError(String(e)); return undefined }))
  const today = useToday(data?.settings.timezone ?? 'Asia/Ho_Chi_Minh')
  const [request, setRequest] = useState<(LogRequest & { opened: number }) | null>(null)
  const progress = useMemo(() => (data ? computeProgress(data, today) : new Map()), [data, today])

  const theme = data?.settings.theme
  const lang = data?.settings.language ?? 'en'
  useEffect(() => {
    if (!theme) return
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const apply = () => (document.documentElement.dataset.theme = theme === 'system' ? (media.matches ? 'dark' : 'light') : theme)
    apply()
    media.addEventListener('change', apply)
    return () => media.removeEventListener('change', apply)
  }, [theme])
  useEffect(() => { document.documentElement.lang = lang }, [lang])

  if (error) return <p role="alert" className="p-8">MANDALA could not open its local database. {error}</p>
  if (!data) return <p className="p-8 text-muted">{translate('en', 'loading')}</p>

  const app: App = { data, progress, today, lang, t: (k) => translate(lang, k), L: (b) => b[lang] || b.en, openLog: (r = {}) => setRequest({ ...r, opened: Date.now() }) }
  return (
    <Ctx value={app}>
      {children}
      {request && <LogDialog key={request.opened} request={request} onClose={() => setRequest(null)} />}
    </Ctx>
  )
}
