import { Check, Languages, LogOut, Monitor, Moon, ShieldCheck, Sun } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Button } from '../../components/ui/Button'
import { useTheme } from '../../app/ThemeProvider'
import { useAuth } from '../../app/AuthProvider'
import type { Theme } from '../../lib/types'

export function SettingsPage() {
  const { theme, setTheme } = useTheme()
  const { i18n } = useTranslation()
  const { owner, logout } = useAuth()
  return <div className="mx-auto max-w-4xl p-5 sm:p-7 lg:p-10"><div className="mb-7"><p className="section-kicker">Workspace preferences</p><h1 className="page-title">Settings</h1><p className="page-description">Make the workspace comfortable without changing how individual document blocks behave.</p></div>
    <div className="grid gap-5"><SettingSection icon={Sun} title="Appearance" description="Choose how Learning Helper looks on this device."><div className="grid gap-3 sm:grid-cols-3">{([['light', Sun], ['dark', Moon], ['system', Monitor]] as const).map(([value, Icon]) => <button key={value} onClick={() => setTheme(value as Theme)} className={`setting-choice ${theme === value ? 'setting-choice-active' : ''}`}><Icon className="size-4" /><span className="capitalize">{value}</span>{theme === value && <Check className="ms-auto size-4 text-indigo-500" />}</button>)}</div></SettingSection>
      <SettingSection icon={Languages} title="Interface language" description="Documents can still mix English, Persian, and code block by block."><div className="grid gap-3 sm:grid-cols-2">{[['en','English'],['fa','فارسی']] .map(([value,label]) => <button key={value} onClick={() => void i18n.changeLanguage(value)} className={`setting-choice ${i18n.language === value ? 'setting-choice-active' : ''}`}><Languages className="size-4" />{label}{i18n.language === value && <Check className="ms-auto size-4 text-indigo-500" />}</button>)}</div></SettingSection>
      <SettingSection icon={ShieldCheck} title="Private owner" description="There is no public registration or collaborative access in this version."><div className="flex flex-wrap items-center justify-between gap-4 rounded-xl bg-slate-50 p-4 dark:bg-slate-900"><div><div className="text-sm font-medium">{owner?.displayName}</div><div className="text-xs text-slate-500">{owner?.email}</div></div><Button variant="secondary" onClick={() => void logout()}><LogOut className="size-4" />Sign out</Button></div></SettingSection>
    </div></div>
}

function SettingSection({ icon: Icon, title, description, children }: React.PropsWithChildren<{ icon: typeof Sun; title: string; description: string }>) { return <section className="surface-card p-5 sm:p-6"><div className="mb-5 flex gap-3"><div className="grid size-9 place-items-center rounded-lg bg-indigo-50 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-300"><Icon className="size-4" /></div><div><h2 className="font-semibold">{title}</h2><p className="mt-1 text-xs leading-5 text-slate-500">{description}</p></div></div>{children}</section> }
