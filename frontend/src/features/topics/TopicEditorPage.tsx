import { useCallback, useEffect, useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, useNavigate, useParams } from 'react-router'
import { AlertTriangle, Archive, ArrowLeft, Check, ChevronDown, LoaderCircle, PanelRightClose, PanelRightOpen, Pin, RotateCcw, Save, Tag as TagIcon } from 'lucide-react'
import { api, ApiError } from '../../lib/api'
import type { TopicDetails, TopicPriority, TopicStatus, TopicType } from '../../lib/types'
import { Button } from '../../components/ui/Button'
import { Badge } from '../../components/ui/Badge'
import { Spinner } from '../../components/ui/Spinner'
import { TopicEditor } from '../editor/TopicEditor'
import { topicKeys, useCategories, useTags } from './queries'

interface Draft {
  title: string; documentJson: string; summary: string; commonMistakes: string; categoryId: string | null; tagIds: string[]
  priority: TopicPriority; status: TopicStatus; type: TopicType; confidence: number; difficulty: number; isPinned: boolean
}
type SaveState = 'saved' | 'dirty' | 'saving' | 'error' | 'conflict'

export function CreateTopicPage() {
  const navigate = useNavigate()
  const started = useRef(false)
  const [error, setError] = useState('')
  useEffect(() => {
    if (started.current) return
    started.current = true
    void api.post<TopicDetails>('/topics', { title: 'Untitled topic', categoryId: null, tagIds: [] })
      .then(topic => navigate(`/topics/${topic.id}`, { replace: true }))
      .catch(exception => setError(exception instanceof Error ? exception.message : 'Could not create a topic.'))
  }, [navigate])
  return error ? <div className="grid min-h-full place-items-center p-6"><div className="surface-card max-w-md p-8 text-center"><AlertTriangle className="mx-auto mb-4 size-7 text-rose-500" /><h1 className="font-semibold">Topic creation failed</h1><p className="mt-2 text-sm text-slate-500">{error}</p><Link to="/topics"><Button variant="secondary" className="mt-5">Back to topics</Button></Link></div></div> : <Spinner label="Creating a clean page…" />
}

export function TopicEditorPage() {
  const { topicId = '' } = useParams()
  const query = useQuery({ queryKey: topicKeys.detail(topicId), queryFn: () => api.get<TopicDetails>(`/topics/${topicId}`), enabled: Boolean(topicId) })
  if (query.isLoading) return <Spinner label="Opening topic…" />
  if (query.isError || !query.data) return <div className="grid min-h-full place-items-center"><p className="text-sm text-rose-600">This topic could not be opened.</p></div>
  return <TopicWorkspace key={query.data.id} topic={query.data} />
}

function TopicWorkspace({ topic }: { topic: TopicDetails }) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const categories = useCategories()
  const tags = useTags()
  const [panelOpen, setPanelOpen] = useState(true)
  const [draft, setDraft] = useState<Draft>(() => fromTopic(topic))
  const draftRef = useRef(draft)
  const versionRef = useRef(topic.version)
  const lastSavedRef = useRef(fingerprint(draft))
  const inFlightRef = useRef(false)
  const queuedRef = useRef(false)
  const debounceRef = useRef<number | null>(null)
  const maxWaitRef = useRef<number | null>(null)
  const [saveState, setSaveState] = useState<SaveState>('saved')
  const [saveMessage, setSaveMessage] = useState('')
  draftRef.current = draft

  const saveNow = useCallback(async () => {
    if (fingerprint(draftRef.current) === lastSavedRef.current) { setSaveState('saved'); return }
    if (inFlightRef.current) { queuedRef.current = true; return }
    if (debounceRef.current) window.clearTimeout(debounceRef.current)
    if (maxWaitRef.current) window.clearTimeout(maxWaitRef.current)
    debounceRef.current = null; maxWaitRef.current = null; inFlightRef.current = true; setSaveState('saving'); setSaveMessage('')
    const snapshot = draftRef.current
    const snapshotFingerprint = fingerprint(snapshot)
    try {
      const saved = await api.put<TopicDetails>(`/topics/${topic.id}`, snapshot, versionRef.current)
      versionRef.current = saved.version
      lastSavedRef.current = snapshotFingerprint
      queryClient.setQueryData(topicKeys.detail(topic.id), saved)
      await queryClient.invalidateQueries({ queryKey: topicKeys.all })
      if (fingerprint(draftRef.current) === snapshotFingerprint) setSaveState('saved')
      else { setSaveState('dirty'); queuedRef.current = true }
    } catch (exception) {
      if (exception instanceof ApiError && exception.status === 409) { setSaveState('conflict'); setSaveMessage('This topic changed in another session. Reload before continuing.') }
      else { setSaveState('error'); setSaveMessage(exception instanceof Error ? exception.message : 'Autosave failed.') }
    } finally {
      inFlightRef.current = false
      if (queuedRef.current) { queuedRef.current = false; window.setTimeout(() => void saveNow(), 50) }
    }
  }, [queryClient, topic.id])

  useEffect(() => {
    if (fingerprint(draft) === lastSavedRef.current || saveState === 'conflict') return
    setSaveState(current => current === 'saving' ? current : 'dirty')
    if (debounceRef.current) window.clearTimeout(debounceRef.current)
    debounceRef.current = window.setTimeout(() => void saveNow(), 1_200)
    maxWaitRef.current ??= window.setTimeout(() => void saveNow(), 10_000)
    return () => { if (debounceRef.current) window.clearTimeout(debounceRef.current) }
  }, [draft, saveNow, saveState])

  useEffect(() => {
    const beforeUnload = (event: BeforeUnloadEvent) => { if (['dirty','saving','error'].includes(saveState)) event.preventDefault() }
    const keyboard = (event: KeyboardEvent) => { if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 's') { event.preventDefault(); void saveNow() } }
    const visibility = () => { if (document.visibilityState === 'hidden') void saveNow() }
    const blur = () => { if (saveState === 'dirty') void saveNow() }
    const protectNavigation = (event: MouseEvent) => {
      if (!['dirty','saving','error'].includes(saveState)) return
      const anchor = (event.target as Element | null)?.closest('a[href]')
      if (anchor && !confirm('This topic still has unsaved changes. Leave this page anyway?')) {
        event.preventDefault()
        event.stopPropagation()
      }
    }
    addEventListener('beforeunload', beforeUnload); addEventListener('keydown', keyboard); addEventListener('blur', blur)
    document.addEventListener('visibilitychange', visibility); document.addEventListener('click', protectNavigation, true)
    return () => {
      removeEventListener('beforeunload', beforeUnload); removeEventListener('keydown', keyboard); removeEventListener('blur', blur)
      document.removeEventListener('visibilitychange', visibility); document.removeEventListener('click', protectNavigation, true)
    }
  }, [saveNow, saveState])

  useEffect(() => () => {
    if (debounceRef.current) window.clearTimeout(debounceRef.current)
    if (maxWaitRef.current) window.clearTimeout(maxWaitRef.current)
  }, [])

  const archive = useMutation({
    mutationFn: () => api.delete<void>(`/topics/${topic.id}`, versionRef.current),
    onSuccess: async () => { await queryClient.invalidateQueries({ queryKey: topicKeys.all }); navigate('/topics') },
    onError: exception => { setSaveState('error'); setSaveMessage(exception instanceof Error ? exception.message : 'Could not archive this topic.') },
  })

  const update = <K extends keyof Draft>(key: K, value: Draft[K]) => setDraft(current => ({ ...current, [key]: value }))
  return <div className="flex min-h-full bg-white dark:bg-slate-950">
    <article className="min-w-0 flex-1">
      <div className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b border-slate-200 bg-white/90 px-4 backdrop-blur dark:border-slate-800 dark:bg-slate-950/90">
        <Link to="/topics"><Button variant="ghost" size="icon" aria-label="Back to topics"><ArrowLeft className="size-4" /></Button></Link>
        <div className="flex min-w-0 flex-1 items-center gap-2 text-xs text-slate-500"><span className="hidden sm:inline">Topics</span><span className="hidden sm:inline">/</span><span className="truncate font-medium text-slate-700 dark:text-slate-200">{draft.title}</span></div>
        <SaveIndicator state={saveState} message={saveMessage} />
        {saveState === 'conflict' && <Button size="sm" variant="secondary" onClick={() => location.reload()}><RotateCcw className="size-3.5" />Reload</Button>}
        <Button size="sm" variant="secondary" onClick={() => void saveNow()} disabled={saveState === 'saving' || saveState === 'conflict'}><Save className="size-3.5" /><span className="hidden sm:inline">Save</span></Button>
        <Button variant="ghost" size="icon" onClick={() => setPanelOpen(value => !value)} aria-label="Toggle metadata panel">{panelOpen ? <PanelRightClose className="size-4" /> : <PanelRightOpen className="size-4" />}</Button>
      </div>
      <div className="mx-auto max-w-[920px] px-5 pb-28 pt-10 sm:px-10 lg:pt-16">
        <div className="mb-8"><div className="mb-4 flex items-center gap-2"><button onClick={() => update('isPinned', !draft.isPinned)} className={`grid size-9 place-items-center rounded-lg ${draft.isPinned ? 'bg-amber-50 text-amber-600 dark:bg-amber-950' : 'text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'}`} aria-label="Pin topic"><Pin className="size-4" /></button><Badge>{draft.type.replace(/([A-Z])/g, ' $1').trim()}</Badge><Badge>{topic.language}</Badge></div><textarea value={draft.title} onChange={event => update('title', event.target.value)} rows={1} maxLength={180} className="topic-title" aria-label="Topic title" /><p className="mt-3 text-xs text-slate-400">Created {new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(new Date(topic.createdAt))} · Structured JSON · Per-block direction</p></div>
        <TopicEditor content={topic.documentJson} onChange={json => update('documentJson', json)} />
      </div>
    </article>
    {panelOpen && <aside className="metadata-panel"><div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800"><div><h2 className="text-sm font-semibold">Topic details</h2><p className="mt-0.5 text-[11px] text-slate-500">Saved with the document</p></div><ChevronDown className="size-4 text-slate-400" /></div><div className="grid gap-5 p-5"><MetaSelect label="Status" value={draft.status} onChange={value => update('status', value as TopicStatus)} options={['Inbox','Learning','Reviewing','Understood','Mastered']} /><MetaSelect label="Priority" value={draft.priority} onChange={value => update('priority', value as TopicPriority)} options={['Low','Medium','High','Critical']} /><MetaSelect label="Topic type" value={draft.type} onChange={value => update('type', value as TopicType)} options={['Concept','Code','Architecture','Database','DevOps','Algorithm','InterviewQuestion','DebuggingLesson','ProjectNote']} /><MetaSelect label="Category" value={draft.categoryId ?? ''} onChange={value => update('categoryId', value || null)} options={categories.data?.map(category => ({ value: category.id, label: `${category.icon} ${category.name}` })) ?? []} emptyLabel="Uncategorized" /><Score label="Confidence" value={draft.confidence} onChange={value => update('confidence', value)} /><Score label="Difficulty" value={draft.difficulty} onChange={value => update('difficulty', value)} /><label className="meta-label">Tags<div className="flex flex-wrap gap-2 rounded-xl border border-slate-200 p-2 dark:border-slate-700">{tags.data?.length ? tags.data.map(tag => <button key={tag.id} onClick={() => update('tagIds', draft.tagIds.includes(tag.id) ? draft.tagIds.filter(id => id !== tag.id) : [...draft.tagIds, tag.id])} className={`rounded-md px-2 py-1 text-xs ${draft.tagIds.includes(tag.id) ? 'bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300' : 'bg-slate-50 text-slate-500 dark:bg-slate-800'}`}><TagIcon className="me-1 inline size-3" />{tag.name}</button>) : <span className="px-1 text-xs text-slate-400">Create tags from the Tags page.</span>}</div></label><label className="meta-label">Personal summary<textarea className="form-textarea" value={draft.summary} onChange={event => update('summary', event.target.value)} maxLength={2000} placeholder="What matters most?" /></label><label className="meta-label">Common mistakes<textarea className="form-textarea" value={draft.commonMistakes} onChange={event => update('commonMistakes', event.target.value)} maxLength={4000} placeholder="What should future-you avoid?" /></label><div className="border-t border-slate-200 pt-4 dark:border-slate-800"><Button variant="ghost" className="w-full justify-start text-rose-600 hover:bg-rose-50 hover:text-rose-700 dark:hover:bg-rose-950" onClick={() => { if (confirm('Archive this topic? You can restore it from Archive.')) archive.mutate() }} disabled={archive.isPending}><Archive className="size-4" />Archive topic</Button></div></div></aside>}
  </div>
}

function SaveIndicator({ state, message }: { state: SaveState; message: string }) {
  const config = { saved: [Check, 'Saved', 'text-emerald-600'], dirty: [AlertTriangle, 'Unsaved', 'text-amber-600'], saving: [LoaderCircle, 'Saving', 'text-slate-500'], error: [AlertTriangle, message || 'Save failed', 'text-rose-600'], conflict: [AlertTriangle, 'Conflict', 'text-rose-600'] }[state] as [typeof Check, string, string]
  const Icon = config[0]
  return <div className={`flex items-center gap-1.5 text-xs ${config[2]}`} title={message}><Icon className={`size-3.5 ${state === 'saving' ? 'animate-spin' : ''}`} /><span className="hidden md:inline">{config[1]}</span></div>
}

function MetaSelect({ label, value, onChange, options, emptyLabel }: { label: string; value: string; onChange: (value: string) => void; options: (string | { value: string; label: string })[]; emptyLabel?: string }) { return <label className="meta-label">{label}<select className="form-select" value={value} onChange={event => onChange(event.target.value)}>{emptyLabel && <option value="">{emptyLabel}</option>}{options.map(option => typeof option === 'string' ? <option key={option} value={option}>{option.replace(/([A-Z])/g, ' $1').trim()}</option> : <option key={option.value} value={option.value}>{option.label}</option>)}</select></label> }
function Score({ label, value, onChange }: { label: string; value: number; onChange: (value: number) => void }) { return <div className="meta-label"><span>{label}</span><div className="grid grid-cols-5 gap-1.5">{[1,2,3,4,5].map(score => <button key={score} onClick={() => onChange(score)} className={`grid h-8 place-items-center rounded-md text-xs font-semibold ${score <= value ? 'bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300' : 'bg-slate-100 text-slate-400 dark:bg-slate-800'}`}>{score}</button>)}</div></div> }
function fromTopic(topic: TopicDetails): Draft { return { title: topic.title, documentJson: topic.documentJson, summary: topic.summary, commonMistakes: topic.commonMistakes, categoryId: topic.categoryId, tagIds: topic.tagIds, priority: topic.priority, status: topic.status, type: topic.type, confidence: topic.confidence, difficulty: topic.difficulty, isPinned: topic.isPinned } }
function fingerprint(draft: Draft) { return JSON.stringify(draft) }
