import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { TopicEditor } from './TopicEditor'

const content = JSON.stringify({
  type: 'doc',
  content: [{ type: 'paragraph', attrs: { blockId: '019faecc-cfe3-7742-a2c3-e63abc7d6425', direction: 'auto' }, content: [{ type: 'text', text: 'سلام ASP.NET' }] }],
})

describe('TopicEditor', () => {
  it('renders mixed-language structured content with its stable block identifier', async () => {
    const { container } = render(<TopicEditor content={content} onChange={() => undefined} />)
    await waitFor(() => expect(container.querySelector('[aria-label="Topic document editor"]')).not.toBeNull())
    const editor = container.querySelector('[aria-label="Topic document editor"]') as HTMLElement
    expect(editor).toHaveTextContent('سلام ASP.NET')
    expect(container.querySelector('[data-block-id="019faecc-cfe3-7742-a2c3-e63abc7d6425"]')).toBeVisible()
  })

  it('offers explicit direction controls and emits structured JSON', async () => {
    const onChange = vi.fn()
    const { container } = render(<TopicEditor content={content} onChange={onChange} />)
    const rtl = await screen.findByRole('button', { name: 'Right to left' })
    expect(rtl).toBeVisible()
    expect(screen.getByRole('button', { name: 'Automatic direction' })).toBeVisible()
    expect(screen.getByRole('button', { name: 'Left to right' })).toBeVisible()
    await userEvent.click(rtl)
    await waitFor(() => expect(onChange).toHaveBeenCalled())
    const emitted = JSON.parse(onChange.mock.calls.at(-1)?.[0] as string) as { type: string }
    expect(emitted.type).toBe('doc')
    expect(container.querySelector('p')).toHaveAttribute('dir', 'rtl')
  })
})
