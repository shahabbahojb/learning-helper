import { useState, type FormEvent } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { FolderTree, Plus, Tags as TagsIcon } from 'lucide-react'
import { api, ApiError } from '../../lib/api'
import type { Category, Tag } from '../../lib/types'
import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Input'
import { Badge } from '../../components/ui/Badge'
import { Spinner } from '../../components/ui/Spinner'
import { taxonomyKeys, useCategories, useTags } from '../topics/queries'

export function TaxonomyPage({ mode }: { mode: 'categories' | 'tags' }) {
  const queryClient = useQueryClient()
  const categories = useCategories()
  const tags = useTags()
  const [name, setName] = useState('')
  const [parentId, setParentId] = useState('')
  const [color, setColor] = useState('indigo')
  const [error, setError] = useState('')
  const isCategories = mode === 'categories'
  const source = isCategories ? categories : tags
  const mutation = useMutation({
    mutationFn: () => isCategories
      ? api.post<Category>('/categories', { name, parentId: parentId || null, icon: '📁', color })
      : api.post<Tag>('/tags', { name, color }),
    onSuccess: async () => { setName(''); setParentId(''); setError(''); await queryClient.invalidateQueries({ queryKey: isCategories ? taxonomyKeys.categories : taxonomyKeys.tags }) },
    onError: exception => setError(exception instanceof ApiError ? exception.message : 'Could not save this item.'),
  })
  function submit(event: FormEvent) { event.preventDefault(); if (name.trim()) mutation.mutate() }

  if (source.isLoading) return <Spinner label={`Loading ${mode}…`} />
  const items = isCategories ? categories.data ?? [] : tags.data ?? []
  return <div className="mx-auto max-w-5xl p-5 sm:p-7 lg:p-10">
    <div className="mb-7"><p className="section-kicker">Organization</p><h1 className="page-title">{isCategories ? 'Categories' : 'Tags'}</h1><p className="page-description">{isCategories ? 'Build a calm hierarchy for broad areas of knowledge.' : 'Create lightweight connections across technologies and ideas.'}</p></div>
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
      <section className="surface-card overflow-hidden"><div className="border-b border-slate-200 px-5 py-4 dark:border-slate-800"><h2 className="font-semibold">{items.length} {mode}</h2></div>{items.length === 0 ? <div className="p-10 text-center text-sm text-slate-500">No {mode} yet. Create one to start organizing your topics.</div> : <div className="divide-y divide-slate-100 dark:divide-slate-800">{items.map(item => <div key={item.id} className="flex min-h-16 items-center gap-3 px-5 py-3"><div className={`taxonomy-dot taxonomy-${item.color}`} />{isCategories && <span className="text-lg">{(item as Category).icon}</span>}<div className="min-w-0 flex-1"><div className="text-sm font-medium">{item.name}</div>{isCategories && (item as Category).parentId && <div className="text-xs text-slate-500">Nested category</div>}</div><Badge>{item.topicCount} topics</Badge></div>)}</div>}</section>
      <aside className="surface-card h-fit p-5"><div className="mb-4 flex items-center gap-2">{isCategories ? <FolderTree className="size-4 text-indigo-500" /> : <TagsIcon className="size-4 text-indigo-500" />}<h2 className="font-semibold">Create {isCategories ? 'category' : 'tag'}</h2></div><form onSubmit={submit} className="grid gap-4"><label className="grid gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-300">Name<Input value={name} onChange={event => setName(event.target.value)} placeholder={isCategories ? 'e.g. Software architecture' : 'e.g. PostgreSQL'} maxLength={isCategories ? 80 : 50} required /></label>{isCategories && <label className="grid gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-300">Parent<select value={parentId} onChange={event => setParentId(event.target.value)} className="form-select"><option value="">Top level</option>{categories.data?.map(category => <option key={category.id} value={category.id}>{category.icon} {category.name}</option>)}</select></label>}<label className="grid gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-300">Color<select value={color} onChange={event => setColor(event.target.value)} className="form-select">{['slate','indigo','cyan','emerald','amber','rose','violet'].map(value => <option key={value} value={value}>{value[0].toUpperCase() + value.slice(1)}</option>)}</select></label>{error && <p className="text-xs text-rose-600" role="alert">{error}</p>}<Button type="submit" disabled={mutation.isPending}><Plus className="size-4" />{mutation.isPending ? 'Creating…' : 'Create'}</Button></form></aside>
    </div>
  </div>
}
