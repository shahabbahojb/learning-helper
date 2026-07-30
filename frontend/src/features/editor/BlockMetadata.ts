import { Extension } from '@tiptap/core'
import { Plugin, PluginKey } from '@tiptap/pm/state'

export const BlockMetadata = Extension.create({
  name: 'blockMetadata',
  addGlobalAttributes() {
    return [{
      types: ['paragraph', 'heading', 'blockquote', 'bulletList', 'orderedList'],
      attributes: {
        blockId: {
          default: null,
          parseHTML: element => element.getAttribute('data-block-id'),
          renderHTML: attributes => attributes.blockId ? { 'data-block-id': attributes.blockId } : {},
        },
        direction: {
          default: 'auto',
          parseHTML: element => element.getAttribute('dir') ?? 'auto',
          renderHTML: attributes => ({ dir: ['ltr', 'rtl'].includes(attributes.direction) ? attributes.direction : 'auto' }),
        },
      },
    }]
  },
  addProseMirrorPlugins() {
    return [new Plugin({
      key: new PluginKey('stable-block-ids'),
      appendTransaction: (_transactions, _oldState, newState) => {
        let transaction = newState.tr
        let changed = false
        newState.doc.forEach((node, offset) => {
          if (node.isBlock && !node.attrs.blockId) {
            transaction = transaction.setNodeMarkup(offset, undefined, { ...node.attrs, blockId: crypto.randomUUID(), direction: node.attrs.direction ?? 'auto' })
            changed = true
          }
        })
        return changed ? transaction : null
      },
    })]
  },
})
