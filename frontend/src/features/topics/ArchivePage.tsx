import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArchiveRestore, BookOpen, RotateCcw } from 'lucide-react'
import { Link } from 'react-router'
import { api } from '../../lib/api'
import type { PagedResult, TopicDetails, TopicListItem } from '../../lib/types'
import { Button } from '../../components/ui/Button'
import { Badge } from '../../components/ui/Badge'
import { Spinner } from '../../components/ui/Spinner'
import { topicKeys } from './queries'

const archiveKey = ['topics', 'archived'] as const

export function ArchivePage() {
  const queryClient = useQueryClient()
  const archived = useQuery({ queryKey: archiveKey, queryFn: () => api.get<PagedResult<TopicListItem>>('/topics/archived?page=1&pageSize=50') })
  const restore = useMutation({
    mutationFn: (topic: TopicListItem) => api.post<TopicDetails>(`/topics/${topic.id}/restore`, undefined, topic.version),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: archiveKey }),
        queryClient.invalidateQueries({ queryKey: topicKeys.all }),
      ])
    },
  })

  if (archived.isLoading) return <Spinner label="Opening the archive…" />
  return <div className="mx-auto max-w-5xl p-5 sm:p-7 lg:p-10">
    <div className="mb-7"><p className="section-kicker">Data safety</p><h1 className="page-title">Archive</h1><p className="page-description">Archived topics stay intact and searchable here until you restore them.</p></div>
    <section className="surface-card overflow-hidden">
      <div className="flex items-center gap-2 border-b border-slate-200 px-5 py-4 dark:border-slate-800"><ArchiveRestore className="size-4 text-indigo-500" /><h2 className="font-semibold">{archived.data?.totalCount ?? 0} archived topics</h2></div>
      {archived.isError ? <div className="p-10 text-center text-sm text-rose-600">The archive could not be loaded.</div>
        : archived.data?.items.length === 0 ? <div className="p-12 text-center"><BookOpen className="mx-auto mb-4 size-7 text-slate-300" /><h2 className="font-semibold">Nothing is archived</h2><p className="mt-2 text-sm text-slate-500">Topics you archive will remain recoverable here.</p><Link to="/topics"><Button variant="secondary" size="sm" className="mt-5">Browse topics</Button></Link></div>
          : <div className="divide-y divide-slate-100 dark:divide-slate-800">{archived.data?.items.map(topic => <div key={topic.id} className="flex min-h-20 items-center gap-4 px-5 py-3.5"><span className="grid size-10 place-items-center rounded-xl bg-slate-100 text-lg dark:bg-slate-800">{topic.icon}</span><span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold">{topic.title}</span><span className="mt-1 block text-xs text-slate-500">{topic.categoryName ?? 'Uncategorized'} · archived {relativeTime(topic.updatedAt)}</span></span><Badge>{topic.priority}</Badge><Button variant="secondary" size="sm" disabled={restore.isPending} onClick={() => restore.mutate(topic)}><RotateCcw className="size-3.5" />Restore</Button></div>)}</div>}
    </section>
  </div>
}

function relativeTime(value: string) {
  const days = Math.max(0, Math.round((Date.now() - new Date(value).getTime()) / 86_400_000))
  return days < 1 ? 'today' : `${days}d ago`
}
