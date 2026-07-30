import { useEffect, useMemo, useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router'
import * as Dialog from '@radix-ui/react-dialog'
import { useTranslation } from 'react-i18next'
import {
  Archive, BookOpen, BrainCircuit, ChevronLeft, ChevronRight, Command, FolderTree, Gauge, Menu,
  MessageSquareCode, Moon, Palette, Plus, Search, Settings, Sun, Tags, X,
} from 'lucide-react'
import { Button } from '../components/ui/Button'
import { Input } from '../components/ui/Input'
import { cn } from '../lib/cn'
import { useAuth } from './AuthProvider'
import { useTheme } from './ThemeProvider'

const nav = [
  { to: '/', key: 'dashboard', icon: Gauge, end: true },
  { to: '/topics', key: 'topics', icon: BookOpen },
  { to: '/review', key: 'dailyReview', icon: BrainCircuit },
  { to: '/interview', key: 'interview', icon: MessageSquareCode },
  { to: '/categories', key: 'categories', icon: FolderTree },
  { to: '/tags', key: 'tags', icon: Tags },
  { to: '/drawings', key: 'drawings', icon: Palette },
  { to: '/archive', key: 'archive', icon: Archive },
]

export function AppShell() {
  const { t, i18n } = useTranslation()
  const { owner } = useAuth()
  const { resolvedTheme, setTheme } = useTheme()
  const location = useLocation()
  const navigate = useNavigate()
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem('sidebar-collapsed') === 'true')
  const [mobileOpen, setMobileOpen] = useState(false)
  const [commandsOpen, setCommandsOpen] = useState(false)
  const [commandQuery, setCommandQuery] = useState('')
  const isRtl = i18n.language === 'fa'

  useEffect(() => {
    document.documentElement.lang = i18n.language
    document.documentElement.dir = isRtl ? 'rtl' : 'ltr'
    localStorage.setItem('learning-helper-locale', i18n.language)
  }, [i18n.language, isRtl])

  useEffect(() => setMobileOpen(false), [location.pathname])
  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') { event.preventDefault(); setCommandsOpen(true) }
    }
    addEventListener('keydown', handler)
    return () => removeEventListener('keydown', handler)
  }, [])

  const commands = useMemo(() => [
    { label: t('newTopic'), icon: Plus, action: () => navigate('/topics/new') },
    ...nav.map(item => ({ label: t(item.key), icon: item.icon, action: () => navigate(item.to) })),
  ].filter(item => item.label.toLowerCase().includes(commandQuery.toLowerCase())), [commandQuery, navigate, t])

  const sidebar = <aside className={cn('flex h-full flex-col border-e border-slate-200/80 bg-slate-50/90 px-3 py-4 backdrop-blur dark:border-slate-800 dark:bg-slate-950/95', collapsed ? 'w-20' : 'w-[248px]')}>
    <div className="mb-5 flex h-10 items-center gap-3 px-2">
      <div className="grid size-9 shrink-0 place-items-center rounded-xl bg-indigo-600 font-mono text-sm font-bold text-white shadow-lg shadow-indigo-600/20">LH</div>
      {!collapsed && <div className="min-w-0"><div className="truncate text-sm font-semibold text-slate-950 dark:text-white">{t('appName')}</div><div className="text-[11px] text-slate-500">Private workspace</div></div>}
    </div>
    <Button className={cn('mb-4', collapsed && 'px-0')} onClick={() => navigate('/topics/new')}><Plus className="size-4" />{!collapsed && t('newTopic')}</Button>
    <button onClick={() => setCommandsOpen(true)} className={cn('mb-4 flex min-h-10 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-500 shadow-sm hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900', collapsed && 'justify-center px-0')}>
      <Search className="size-4 shrink-0" />{!collapsed && <><span className="flex-1 text-start">{t('search')}</span><kbd>⌘K</kbd></>}
    </button>
    <nav className="flex-1 space-y-1" aria-label="Primary">
      {nav.map(({ to, key, icon: Icon, end }) => <NavLink key={to} to={to} end={end} title={t(key)} className={({ isActive }) => cn('flex min-h-10 items-center gap-3 rounded-lg px-3 text-sm font-medium text-slate-600 transition hover:bg-slate-200/60 hover:text-slate-950 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white', isActive && 'bg-white text-indigo-700 shadow-sm ring-1 ring-slate-200 dark:bg-slate-900 dark:text-indigo-300 dark:ring-slate-800', collapsed && 'justify-center px-0')}>
        <Icon className="size-[18px] shrink-0" />{!collapsed && <span>{t(key)}</span>}
      </NavLink>)}
    </nav>
    <div className="space-y-1 border-t border-slate-200 pt-3 dark:border-slate-800">
      <NavLink to="/settings" className={cn('flex min-h-10 items-center gap-3 rounded-lg px-3 text-sm font-medium text-slate-600 hover:bg-slate-200/60 dark:text-slate-400 dark:hover:bg-slate-800', collapsed && 'justify-center px-0')}><Settings className="size-[18px]" />{!collapsed && t('settings')}</NavLink>
      <button onClick={() => { const next = !collapsed; setCollapsed(next); localStorage.setItem('sidebar-collapsed', String(next)) }} className="hidden min-h-10 w-full items-center justify-center rounded-lg text-slate-500 hover:bg-slate-200/60 lg:flex" aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}>{collapsed ? <ChevronRight className="size-4" /> : <ChevronLeft className="size-4" />}</button>
    </div>
  </aside>

  return <div className="flex h-dvh overflow-hidden bg-white text-slate-950 dark:bg-slate-950 dark:text-slate-50">
    <div className="hidden lg:block">{sidebar}</div>
    {mobileOpen && <div className="fixed inset-0 z-40 bg-slate-950/40 backdrop-blur-sm lg:hidden" onClick={() => setMobileOpen(false)}><div className="h-full w-[280px]" onClick={event => event.stopPropagation()}>{sidebar}</div></div>}
    <div className="flex min-w-0 flex-1 flex-col">
      <header className="flex h-14 shrink-0 items-center gap-3 border-b border-slate-200/80 bg-white/85 px-4 backdrop-blur dark:border-slate-800 dark:bg-slate-950/85">
        <Button variant="ghost" size="icon" className="lg:hidden" onClick={() => setMobileOpen(true)} aria-label="Open navigation"><Menu className="size-5" /></Button>
        <div className="min-w-0 flex-1 text-sm text-slate-500"><span className="hidden sm:inline">Workspace</span><span className="mx-2 hidden sm:inline">/</span><span className="font-medium text-slate-800 dark:text-slate-200">{getPageName(location.pathname, t)}</span></div>
        <Button variant="ghost" size="icon" onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')} aria-label="Toggle color theme">{resolvedTheme === 'dark' ? <Sun className="size-4" /> : <Moon className="size-4" />}</Button>
        <button onClick={() => void i18n.changeLanguage(isRtl ? 'en' : 'fa')} className="min-h-10 rounded-lg px-2.5 text-xs font-semibold text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800">{isRtl ? 'EN' : 'فا'}</button>
        <div className="grid size-8 place-items-center rounded-full bg-indigo-100 text-xs font-bold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300" title={owner?.email}>{owner?.displayName.slice(0, 2).toUpperCase()}</div>
      </header>
      <main className="min-h-0 flex-1 overflow-auto"><Outlet /></main>
    </div>

    <Dialog.Root open={commandsOpen} onOpenChange={setCommandsOpen}>
      <Dialog.Portal><Dialog.Overlay className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-sm" /><Dialog.Content className="fixed left-1/2 top-[15vh] z-50 w-[min(620px,calc(100%-2rem))] -translate-x-1/2 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900">
        <Dialog.Title className="sr-only">{t('commandHint')}</Dialog.Title>
        <div className="flex items-center gap-3 border-b border-slate-200 px-4 dark:border-slate-800"><Command className="size-5 text-slate-400" /><Input autoFocus value={commandQuery} onChange={event => setCommandQuery(event.target.value)} placeholder={t('search')} className="border-0 bg-transparent px-0 shadow-none focus:ring-0 dark:bg-transparent" /><Dialog.Close className="rounded p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"><X className="size-4" /></Dialog.Close></div>
        <div className="max-h-80 overflow-auto p-2">{commands.map(({ label, icon: Icon, action }) => <button key={label} onClick={() => { action(); setCommandsOpen(false) }} className="flex min-h-11 w-full items-center gap-3 rounded-lg px-3 text-start text-sm hover:bg-slate-100 dark:hover:bg-slate-800"><Icon className="size-4 text-slate-400" />{label}</button>)}</div>
      </Dialog.Content></Dialog.Portal>
    </Dialog.Root>
  </div>
}

function getPageName(path: string, t: (key: string) => string) {
  if (path.startsWith('/topics/')) return t('topics')
  return nav.find(item => item.to === path)?.key ? t(nav.find(item => item.to === path)!.key) : t('settings')
}
