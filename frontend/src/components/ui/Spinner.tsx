import { LoaderCircle } from 'lucide-react'

export function Spinner({ label = 'Loading' }: { label?: string }) {
  return <div className="flex min-h-44 items-center justify-center gap-3 text-sm text-slate-500" role="status"><LoaderCircle className="size-5 animate-spin" /><span>{label}</span></div>
}
