import { useState, type FormEvent, type PropsWithChildren } from 'react'
import { useNavigate } from 'react-router'
import { BookOpenCheck, Check, Eye, EyeOff, LockKeyhole, ShieldCheck, Sparkles } from 'lucide-react'
import { api, ApiError, resetCsrfToken } from '../../lib/api'
import type { Owner } from '../../lib/types'
import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Input'
import { useAuth } from '../../app/AuthProvider'

function AuthLayout({ eyebrow, title, description, children }: PropsWithChildren<{ eyebrow: string; title: string; description: string }>) {
  return <main className="auth-grid min-h-dvh bg-slate-950 text-white">
    <section className="hidden min-h-dvh flex-col justify-between overflow-hidden p-12 lg:flex">
      <div className="flex items-center gap-3"><div className="grid size-10 place-items-center rounded-xl bg-indigo-500 font-mono text-sm font-bold">LH</div><span className="font-semibold">Learning Helper</span></div>
      <div className="relative z-10 max-w-lg">
        <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-indigo-400/20 bg-indigo-400/10 px-3 py-1.5 text-xs font-medium text-indigo-200"><Sparkles className="size-3.5" />A quieter place for deep technical learning</div>
        <h2 className="text-balance text-5xl font-semibold leading-[1.08] tracking-tight">Turn what you learn today into knowledge you can use tomorrow.</h2>
        <div className="mt-10 grid gap-4 text-sm text-slate-300">
          {['Mixed Persian and English notes', 'Structured code and architecture knowledge', 'Private, durable, review-ready'].map(item => <div className="flex items-center gap-3" key={item}><span className="grid size-6 place-items-center rounded-full bg-emerald-400/10 text-emerald-300"><Check className="size-3.5" /></span>{item}</div>)}
        </div>
      </div>
      <p className="text-xs text-slate-500">Your private developer knowledge base.</p>
    </section>
    <section className="grid min-h-dvh place-items-center bg-slate-50 px-5 py-10 text-slate-950 dark:bg-slate-950 dark:text-white">
      <div className="w-full max-w-md">
        <div className="mb-8 flex items-center gap-3 lg:hidden"><div className="grid size-10 place-items-center rounded-xl bg-indigo-600 font-mono text-sm font-bold text-white">LH</div><span className="font-semibold">Learning Helper</span></div>
        <div className="mb-7"><p className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-indigo-600 dark:text-indigo-400">{eyebrow}</p><h1 className="text-3xl font-semibold tracking-tight">{title}</h1><p className="mt-2 text-sm leading-6 text-slate-500 dark:text-slate-400">{description}</p></div>
        {children}
      </div>
    </section>
  </main>
}

function Field({ label, ...props }: React.ComponentProps<typeof Input> & { label: string }) {
  return <label className="grid gap-1.5 text-sm font-medium text-slate-700 dark:text-slate-200"><span>{label}</span><Input {...props} /></label>
}

function PasswordField(props: React.ComponentProps<typeof Input> & { label: string }) {
  const [visible, setVisible] = useState(false)
  return <label className="grid gap-1.5 text-sm font-medium text-slate-700 dark:text-slate-200"><span>{props.label}</span><div className="relative"><Input {...props} type={visible ? 'text' : 'password'} className="pe-11" /><button type="button" onClick={() => setVisible(value => !value)} className="absolute end-1 top-1 grid size-9 place-items-center rounded-md text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800" aria-label={visible ? 'Hide password' : 'Show password'}>{visible ? <EyeOff className="size-4" /> : <Eye className="size-4" />}</button></div></label>
}

export function SetupPage() {
  const auth = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ setupToken: '', displayName: '', email: '', password: '', locale: 'en', timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Tehran' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const update = (key: keyof typeof form) => (event: React.ChangeEvent<HTMLInputElement>) => setForm(current => ({ ...current, [key]: event.target.value }))

  async function submit(event: FormEvent) {
    event.preventDefault(); setError(''); setBusy(true)
    try {
      await api.post<Owner>('/auth/setup', form)
      resetCsrfToken()
      await auth.refresh()
      navigate('/', { replace: true })
    } catch (exception) { setError(exception instanceof ApiError ? exception.message : 'Setup could not be completed.') }
    finally { setBusy(false) }
  }

  return <AuthLayout eyebrow="Private setup" title="Create your owner workspace" description="This setup can only be completed once. Public registration stays disabled afterward.">
    <form onSubmit={submit} className="grid gap-4">
      <Field label="Setup token" value={form.setupToken} onChange={update('setupToken')} autoComplete="one-time-code" required />
      <Field label="Your name" value={form.displayName} onChange={update('displayName')} autoComplete="name" required />
      <Field label="Email" type="email" value={form.email} onChange={update('email')} autoComplete="email" required />
      <PasswordField label="Password" value={form.password} onChange={update('password')} autoComplete="new-password" minLength={12} required />
      <p className="-mt-2 text-xs text-slate-500">Use at least 12 characters with a lowercase letter and a number.</p>
      {error && <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300" role="alert">{error}</div>}
      <Button type="submit" disabled={busy} className="mt-1 w-full"><ShieldCheck className="size-4" />{busy ? 'Creating secure workspace…' : 'Create private workspace'}</Button>
    </form>
    <div className="mt-6 flex items-center gap-2 rounded-lg bg-slate-100 px-3 py-2.5 text-xs leading-5 text-slate-500 dark:bg-slate-900"><LockKeyhole className="size-4 shrink-0" />The setup token is supplied through your private environment configuration.</div>
  </AuthLayout>
}

export function LoginPage() {
  const auth = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ email: '', password: '', rememberMe: true })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(event: FormEvent) {
    event.preventDefault(); setError(''); setBusy(true)
    try {
      await api.post<Owner>('/auth/login', form)
      resetCsrfToken()
      await auth.refresh()
      navigate('/', { replace: true })
    } catch (exception) { setError(exception instanceof ApiError ? exception.problem.title ?? exception.message : 'Sign in failed.') }
    finally { setBusy(false) }
  }

  return <AuthLayout eyebrow="Private workspace" title="Welcome back" description="Pick up where you left off and keep your technical knowledge moving forward.">
    <form onSubmit={submit} className="grid gap-4">
      <Field label="Email" type="email" value={form.email} onChange={event => setForm(current => ({ ...current, email: event.target.value }))} autoComplete="email" required />
      <PasswordField label="Password" value={form.password} onChange={event => setForm(current => ({ ...current, password: event.target.value }))} autoComplete="current-password" required />
      <label className="flex min-h-10 items-center gap-2 text-sm text-slate-600 dark:text-slate-300"><input type="checkbox" checked={form.rememberMe} onChange={event => setForm(current => ({ ...current, rememberMe: event.target.checked }))} className="size-4 rounded border-slate-300 accent-indigo-600" />Keep me signed in on this device</label>
      {error && <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300" role="alert">{error}</div>}
      <Button type="submit" disabled={busy} className="w-full"><BookOpenCheck className="size-4" />{busy ? 'Signing in…' : 'Open my workspace'}</Button>
    </form>
  </AuthLayout>
}
