import { Link } from 'react-router'
import { ArrowRight, BookOpen, BrainCircuit, Clock3, Flame, Plus, Sparkles } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Button } from '../../components/ui/Button'
import { Badge } from '../../components/ui/Badge'
import { Spinner } from '../../components/ui/Spinner'
import { useAuth } from '../../app/AuthProvider'
import { useTopics } from '../topics/queries'

export function DashboardPage() {
  const { t } = useTranslation()
  const { owner } = useAuth()
  const topics = useTopics('', 6)
  if (topics.isLoading) return <Spinner label="Preparing your dashboard…" />

  const items = topics.data?.items ?? []
  const mastered = items.filter(topic => topic.status === 'Mastered').length
  const weak = items.filter(topic => topic.confidence <= 2).length
  const updatedThisWeek = items.filter(topic => Date.now() - new Date(topic.updatedAt).getTime() < 7 * 86_400_000).length

  return <div className="mx-auto max-w-[1500px] p-5 sm:p-7 lg:p-10">
    <div className="mb-9 flex flex-wrap items-end justify-between gap-4">
      <div><p className="mb-2 text-sm font-medium text-indigo-600 dark:text-indigo-400">{weekdayGreeting()}</p><h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{t('welcomeBack')}, {owner?.displayName.split(' ')[0]}.</h1><p className="mt-2 text-sm text-slate-500">Keep today’s learning small, clear, and retrievable.</p></div>
      <Link to="/topics/new"><Button><Plus className="size-4" />{t('newTopic')}</Button></Link>
    </div>

    <section className="mb-7 grid gap-4 md:grid-cols-3">
      <Metric icon={BookOpen} label="Topics captured" value={topics.data?.totalCount ?? 0} detail="Your durable knowledge base" color="indigo" />
      <Metric icon={BrainCircuit} label="Needs attention" value={weak} detail="Low-confidence recent topics" color="amber" />
      <Metric icon={Sparkles} label="Mastered" value={mastered} detail="Across recently active topics" color="emerald" />
    </section>

    <div className="grid gap-6 xl:grid-cols-[minmax(0,1.7fr)_minmax(280px,.7fr)]">
      <section className="surface-card overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800"><div><h2 className="font-semibold">{t('continueLearning')}</h2><p className="mt-0.5 text-xs text-slate-500">Your most recently active notes</p></div><Link to="/topics" className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-500">View all <ArrowRight className="size-3.5" /></Link></div>
        {items.length === 0 ? <div className="p-10 text-center"><div className="mx-auto mb-4 grid size-12 place-items-center rounded-2xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-300"><BookOpen className="size-5" /></div><h3 className="font-semibold">Capture your first learning</h3><p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-slate-500">Start with a concept, a debugging lesson, or something you want to remember for your next interview.</p><Link to="/topics/new"><Button className="mt-5" size="sm"><Plus className="size-4" />Create first topic</Button></Link></div> : <div className="divide-y divide-slate-100 dark:divide-slate-800">{items.map(topic => <Link to={`/topics/${topic.id}`} key={topic.id} className="group flex min-h-20 items-center gap-4 px-5 py-3 hover:bg-slate-50 dark:hover:bg-slate-900/60"><div className="grid size-10 shrink-0 place-items-center rounded-xl bg-slate-100 text-lg dark:bg-slate-800">{topic.icon}</div><div className="min-w-0 flex-1"><div className="truncate text-sm font-medium group-hover:text-indigo-600 dark:group-hover:text-indigo-300">{topic.title}</div><div className="mt-1 flex items-center gap-2 text-xs text-slate-500"><span>{topic.categoryName ?? 'Uncategorized'}</span><span>·</span><span>{relativeTime(topic.updatedAt)}</span></div></div><Badge>{topic.status}</Badge><ArrowRight className="size-4 text-slate-300 group-hover:text-indigo-500" /></Link>)}</div>}
      </section>

      <aside className="grid content-start gap-5">
        <section className="surface-card p-5"><div className="mb-4 flex items-center gap-2"><Flame className="size-4 text-amber-500" /><h2 className="font-semibold">Recent momentum</h2></div><div className="flex items-end gap-3"><strong className="text-4xl font-semibold tracking-tight">{updatedThisWeek}</strong><span className="pb-1 text-xs leading-5 text-slate-500">of your latest {items.length} topics<br />edited in the last 7 days</span></div><p className="mt-4 border-t border-slate-100 pt-4 text-xs leading-5 text-slate-500 dark:border-slate-800">This deliberately reports available activity rather than estimating a full-week streak.</p></section>
        <section className="rounded-2xl border border-indigo-100 bg-indigo-50/70 p-5 dark:border-indigo-900/60 dark:bg-indigo-950/30"><div className="mb-3 flex items-center gap-2 text-indigo-700 dark:text-indigo-300"><Clock3 className="size-4" /><h2 className="font-semibold">Review queue</h2></div><p className="text-sm leading-6 text-slate-600 dark:text-slate-400">Review scheduling activates when topics move into the reviewing state.</p><Link to="/review" className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-indigo-600">Open daily review <ArrowRight className="size-3.5" /></Link></section>
      </aside>
    </div>
  </div>
}

function Metric({ icon: Icon, label, value, detail, color }: { icon: typeof BookOpen; label: string; value: number; detail: string; color: string }) {
  return <div className="surface-card flex items-center gap-4 p-5"><div className={`metric-icon metric-${color}`}><Icon className="size-5" /></div><div><div className="text-2xl font-semibold tracking-tight">{value}</div><div className="text-sm font-medium">{label}</div><div className="mt-0.5 text-xs text-slate-500">{detail}</div></div></div>
}

function weekdayGreeting() { return new Intl.DateTimeFormat(undefined, { weekday: 'long', month: 'long', day: 'numeric' }).format(new Date()) }
function relativeTime(value: string) { const hours = Math.max(0, Math.round((Date.now() - new Date(value).getTime()) / 3_600_000)); return hours < 1 ? 'Just now' : hours < 24 ? `${hours}h ago` : `${Math.round(hours / 24)}d ago` }
