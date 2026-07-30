import { useEffect } from 'react'
import { EditorContent, useEditor } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import TextAlign from '@tiptap/extension-text-align'
import Placeholder from '@tiptap/extension-placeholder'
import { AlignCenter, AlignLeft, AlignRight, Bold, Heading1, Heading2, Italic, List, ListOrdered, Pilcrow, Redo2, UnderlineIcon, Undo2 } from 'lucide-react'
import { Button } from '../../components/ui/Button'
import { cn } from '../../lib/cn'
import { BlockMetadata } from './BlockMetadata'

interface TopicEditorProps { content: string; onChange: (json: string) => void }

export function TopicEditor({ content, onChange }: TopicEditorProps) {
  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({ heading: { levels: [1, 2, 3] } }),
      TextAlign.configure({ types: ['heading', 'paragraph'] }),
      Placeholder.configure({ placeholder: 'Start writing. Type in English or فارسی — each block finds its own direction.' }),
      BlockMetadata,
    ],
    content: safeParse(content),
    editorProps: { attributes: { class: 'knowledge-editor', 'aria-label': 'Topic document editor', spellcheck: 'true' } },
    onUpdate: ({ editor: current }) => onChange(JSON.stringify(current.getJSON())),
  })

  useEffect(() => () => editor?.destroy(), [editor])
  if (!editor) return <div className="min-h-72 animate-pulse rounded-xl bg-slate-50 dark:bg-slate-900" />

  function setDirection(direction: 'auto' | 'ltr' | 'rtl') {
    const type = editor!.state.selection.$from.parent.type.name
    if (['paragraph', 'heading', 'blockquote'].includes(type)) editor!.chain().focus().updateAttributes(type, { direction }).run()
  }

  return <div className="editor-frame">
    <div className="editor-toolbar" role="toolbar" aria-label="Text formatting">
      <Tool active={editor.isActive('paragraph')} label="Paragraph" onClick={() => editor.chain().focus().setParagraph().run()}><Pilcrow /></Tool>
      <Tool active={editor.isActive('heading', { level: 1 })} label="Heading 1" onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}><Heading1 /></Tool>
      <Tool active={editor.isActive('heading', { level: 2 })} label="Heading 2" onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}><Heading2 /></Tool>
      <span className="toolbar-divider" />
      <Tool active={editor.isActive('bold')} label="Bold" onClick={() => editor.chain().focus().toggleBold().run()}><Bold /></Tool>
      <Tool active={editor.isActive('italic')} label="Italic" onClick={() => editor.chain().focus().toggleItalic().run()}><Italic /></Tool>
      <Tool active={editor.isActive('underline')} label="Underline" onClick={() => editor.chain().focus().toggleUnderline().run()}><UnderlineIcon /></Tool>
      <span className="toolbar-divider" />
      <Tool active={editor.isActive('bulletList')} label="Bullet list" onClick={() => editor.chain().focus().toggleBulletList().run()}><List /></Tool>
      <Tool active={editor.isActive('orderedList')} label="Ordered list" onClick={() => editor.chain().focus().toggleOrderedList().run()}><ListOrdered /></Tool>
      <span className="toolbar-divider" />
      <Tool label="Left to right" onClick={() => setDirection('ltr')}><AlignLeft /></Tool>
      <Tool label="Automatic direction" onClick={() => setDirection('auto')}><AlignCenter /></Tool>
      <Tool label="Right to left" onClick={() => setDirection('rtl')}><AlignRight /></Tool>
      <span className="ms-auto flex"><Tool label="Undo" disabled={!editor.can().undo()} onClick={() => editor.chain().focus().undo().run()}><Undo2 /></Tool><Tool label="Redo" disabled={!editor.can().redo()} onClick={() => editor.chain().focus().redo().run()}><Redo2 /></Tool></span>
    </div>
    <EditorContent editor={editor} />
  </div>
}

function Tool({ active, label, onClick, disabled, children }: React.PropsWithChildren<{ active?: boolean; label: string; onClick: () => void; disabled?: boolean }>) {
  return <Button type="button" variant="ghost" size="icon" title={label} aria-label={label} aria-pressed={active} disabled={disabled} onClick={onClick} className={cn('size-8 min-h-8 rounded-md text-slate-500 [&_svg]:size-4', active && 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300')}>{children}</Button>
}

function safeParse(content: string) {
  try { return JSON.parse(content) as object }
  catch { return { type: 'doc', content: [{ type: 'paragraph', attrs: { blockId: crypto.randomUUID(), direction: 'auto' } }] } }
}
