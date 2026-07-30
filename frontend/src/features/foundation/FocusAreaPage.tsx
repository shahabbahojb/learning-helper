import { Link } from 'react-router'
import { ArrowRight, BrainCircuit, MessageSquareCode, Palette } from 'lucide-react'
import { Button } from '../../components/ui/Button'

const content = {
  review: { icon: BrainCircuit, kicker: 'Retention', title: 'Daily Review', description: 'A focused queue will bring back topics at the moment they are most useful to revisit.', action: 'Prepare topics for review' },
  interview: { icon: MessageSquareCode, kicker: 'Practice', title: 'Interview Preparation', description: 'Questions, answers, mistakes, and confidence ratings will live beside the knowledge they test.', action: 'Capture interview topics' },
  drawings: { icon: Palette, kicker: 'Visual thinking', title: 'Drawings', description: 'Editable diagrams and Pencil annotations will connect architecture sketches directly to your notes.', action: 'Open your topics' },
}

export function FocusAreaPage({ area }: { area: keyof typeof content }) {
  const item = content[area]
  const Icon = item.icon
  return <div className="grid min-h-full place-items-center p-6"><div className="surface-card max-w-xl p-8 text-center sm:p-12"><div className="mx-auto mb-5 grid size-14 place-items-center rounded-2xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-300"><Icon className="size-6" /></div><p className="section-kicker">{item.kicker}</p><h1 className="mt-2 text-3xl font-semibold tracking-tight">{item.title}</h1><p className="mx-auto mt-3 max-w-md text-sm leading-7 text-slate-500">{item.description}</p><Link to="/topics"><Button className="mt-7">{item.action}<ArrowRight className="size-4" /></Button></Link></div></div>
}
