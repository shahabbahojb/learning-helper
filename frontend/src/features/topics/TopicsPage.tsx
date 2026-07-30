import { useDeferredValue, useState } from 'react'
import { Link } from 'react-router'
import { ArrowUpRight, BookOpen, Plus, Search } from 'lucide-react'
import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Input'
import { Badge } from '../../components/ui/Badge'
import { Spinner } from '../../components/ui/Spinner'
import { useTopics } from './queries'

export function TopicsPage() {
  const [search, setSearch] = useState('')
  const deferredSearch = useDeferredValue(search)
  const topics = useTopics(deferredSearch)
  return <div className="mx-auto max-w-[1380px] p-5 sm:p-7 lg:p-10">
    <div className="mb-7 flex flex-wrap items-end justify-between gap-4"><div><p className="section-kicker">Knowledge library</p><h1 className="page-title">Topics</h1><p className="page-description">Everything you are learning, organized for retrieval and review.</p></div><Link to="/topics/new"><Button><Plus className="size-4" />New topic</Button></Link></div>
    <div className="surface-card overflow-hidden">
      <div className="flex flex-wrap gap-3 border-b border-slate-200 p-4 dark:border-slate-800"><div className="relative min-w-[240px] flex-1"><Search className="pointer-events-none absolute start-3 top-3 size-4 text-slate-400" /><Input value={search} onChange={event => setSearch(event.target.value)} placeholder="Search titles and note content…" className="ps-9" /></div></div>
      {topics.isLoading ? <Spinner label="Finding your topics…" /> : topics.data?.items.length === 0 ? <div className="p-12 text-center"><BookOpen className="mx-auto mb-4 size-7 text-slate-300" /><h2 className="font-semibold">{search ? 'No matching topics' : 'Your library is ready'}</h2><p className="mt-2 text-sm text-slate-500">{search ? 'Try a different word or clear the search.' : 'Capture the first idea you want to retain.'}</p>{!search && <Link to="/topics/new"><Button className="mt-5" size="sm"><Plus className="size-4" />Create topic</Button></Link>}</div> : <><div className="divide-y divide-slate-100 dark:divide-slate-800">{topics.data?.items.map(topic => <Link key={topic.id} to={`/topics/${topic.id}`} className="group grid min-h-20 grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-4 px-5 py-3.5 hover:bg-slate-50 dark:hover:bg-slate-900/60"><span className="grid size-10 place-items-center rounded-xl bg-slate-100 text-lg dark:bg-slate-800">{topic.icon}</span><span className="min-w-0"><span className="flex items-center gap-2"><span className="truncate text-sm font-semibold">{topic.title}</span>{topic.priority === 'Critical' && <span className="size-1.5 rounded-full bg-rose-500" />}</span><span className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500"><span>{topic.categoryName ?? 'Uncategorized'}</span><span>·</span><span>Confidence {topic.confidence}/5</span>{topic.tags.slice(0, 2).map(tag => <Badge key={tag.id}>{tag.name}</Badge>)}</span></span><span className="flex items-center gap-4"><Badge className={statusClass(topic.status)}>{topic.status}</Badge><ArrowUpRight className="size-4 text-slate-300 transition group-hover:text-indigo-500" /></span></Link>)}</div><div className="border-t border-slate-200 px-5 py-3 text-xs text-slate-500 dark:border-slate-800">{topics.data?.totalCount} topic{topics.data?.totalCount === 1 ? '' : 's'}</div></>}
    </div>
  </div>
}

function statusClass(status: string) {
  if (status === 'Mastered') return 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950 dark:text-emerald-300'
  if (status === 'Learning' || status === 'Reviewing') return 'border-indigo-200 bg-indigo-50 text-indigo-700 dark:border-indigo-900 dark:bg-indigo-950 dark:text-indigo-300'
  return ''
}
