import { Calendar, ClipboardCheck, Compass, FolderKanban, Grid3x3, LayoutDashboard, ListChecks, Menu, Plus, Settings, Users, Wallet } from 'lucide-react'
import { useEffect, useState } from 'react'
import { HashRouter, NavLink, Route, Routes, useLocation } from 'react-router-dom'
import { ActivitiesPage } from '../features/activities/ActivitiesPage'
import { CalendarPage } from '../features/calendar/CalendarPage'
import { DashboardPage } from '../features/dashboard/DashboardPage'
import { FinancePage } from '../features/finance/FinancePage'
import { MandalaPage } from '../features/mandala/MandalaPage'
import { PeoplePage } from '../features/people/PeoplePage'
import { ProjectsPage } from '../features/projects/ProjectsPage'
import { ReviewsPage } from '../features/reviews/ReviewsPage'
import { Onboarding, SettingsPage } from '../features/settings/SettingsPage'
import { TravelPage } from '../features/travel/TravelPage'
import type { StringKey } from '../i18n/strings'
import { Button, Modal } from '../ui'
import { DataProvider, useApp } from './data'

const NAV: { to: string; key: StringKey; icon: typeof Menu; page: React.ReactNode }[] = [
  { to: '/', key: 'overview', icon: LayoutDashboard, page: <DashboardPage /> },
  { to: '/mandala', key: 'mandala', icon: Grid3x3, page: <MandalaPage /> },
  { to: '/activities', key: 'activities', icon: ListChecks, page: <ActivitiesPage /> },
  { to: '/calendar', key: 'calendar', icon: Calendar, page: <CalendarPage /> },
  { to: '/projects', key: 'projects', icon: FolderKanban, page: <ProjectsPage /> },
  { to: '/travel', key: 'travel', icon: Compass, page: <TravelPage /> },
  { to: '/finance', key: 'finance', icon: Wallet, page: <FinancePage /> },
  { to: '/people', key: 'people', icon: Users, page: <PeoplePage /> },
  { to: '/reviews', key: 'reviews', icon: ClipboardCheck, page: <ReviewsPage /> },
  { to: '/settings', key: 'settings', icon: Settings, page: <SettingsPage /> },
]

function Shell() {
  const { data, t, openLog } = useApp()
  const [more, setMore] = useState(false)
  const { pathname } = useLocation()
  useEffect(() => { setMore(false); window.scrollTo(0, 0) }, [pathname])

  const item = ({ to, key, icon: Icon }: (typeof NAV)[number]) => (
    <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) => `flex min-h-10 items-center gap-3 rounded-lg px-3 text-sm font-medium ${isActive ? 'bg-sage text-primary' : 'text-muted hover:bg-sage'}`}>
      <Icon size={18} aria-hidden />{t(key)}
    </NavLink>
  )
  const tab = ({ to, key, icon: Icon }: (typeof NAV)[number]) => (
    <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) => `flex flex-1 flex-col items-center gap-0.5 py-2 text-[11px] ${isActive ? 'font-semibold text-primary' : 'text-muted'}`}>
      <Icon size={20} aria-hidden />{t(key)}
    </NavLink>
  )

  return (
    <div className="md:flex">
      <aside className="sticky top-0 hidden h-dvh w-56 shrink-0 flex-col gap-1 overflow-y-auto border-r border-line bg-surface p-3 md:flex">
        <p className="px-3 pt-2 pb-4 text-sm font-bold tracking-[0.25em] text-primary">MANDALA<span className="block text-[11px] font-medium tracking-normal text-muted">Life OS {data.settings.planYear}</span></p>
        <Button variant="primary" className="mb-3" onClick={() => openLog()}><Plus size={16} />{t('logActivity')}</Button>
        <nav aria-label={t('menu')} className="flex flex-col gap-1">{NAV.map(item)}</nav>
      </aside>
      <main className="mx-auto w-full max-w-[88rem] min-w-0 p-4 pb-28 md:p-8">
        <Routes>
          {NAV.map((n) => <Route key={n.to} path={n.to} element={n.page} />)}
          <Route path="*" element={<DashboardPage />} />
        </Routes>
      </main>
      <nav aria-label={t('menu')} className="fixed inset-x-0 bottom-0 z-30 flex items-center border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] md:hidden">
        {tab(NAV[0]!)}
        {tab(NAV[1]!)}
        <button type="button" aria-label={t('logActivity')} onClick={() => openLog()} className="mx-2 flex size-12 items-center justify-center rounded-full bg-primary text-on-primary"><Plus /></button>
        {tab(NAV[3]!)}
        <button type="button" onClick={() => setMore(true)} className="flex flex-1 flex-col items-center gap-0.5 py-2 text-[11px] text-muted"><Menu size={20} aria-hidden />{t('more')}</button>
      </nav>
      {more && <Modal title={t('menu')} onClose={() => setMore(false)} closeLabel={t('close')}><nav className="grid grid-cols-2 gap-1">{NAV.map(item)}</nav></Modal>}
      {!data.settings.onboarded && <Onboarding />}
    </div>
  )
}

export function App() {
  return (
    <HashRouter>
      <DataProvider>
        <Shell />
      </DataProvider>
    </HashRouter>
  )
}
