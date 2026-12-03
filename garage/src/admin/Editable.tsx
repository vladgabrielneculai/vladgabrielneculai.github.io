// Click-to-edit: in admin mode, text that comes from content.json can be clicked and typed
// over in place (with a dashed outline on hover); for visitors it is plain text.
import { createElement, type JSX } from 'react'
import { addItem, moveItem, removeItem, setValue, useAdmin } from './store'

type Path = (string | number)[]
export const useEditing = () => useAdmin((s) => s.on && !s.preview)

export function Editable({ path, value, as = 'span', className = '', multiline = false, label }: { path: Path; value: string; as?: keyof JSX.IntrinsicElements; className?: string; multiline?: boolean; label: string }) {
  const editing = useEditing()
  if (!editing) return createElement(as, { className: className || undefined }, value)
  return createElement(
    as,
    {
      // remounted when the value changes, so React never fights the browser over the text
      key: value,
      className: `${className} editable`,
      contentEditable: 'plaintext-only',
      suppressContentEditableWarning: true,
      role: 'textbox',
      'aria-label': label,
      'aria-multiline': multiline,
      'data-empty': value ? undefined : label,
      onClick: (e: React.MouseEvent) => e.stopPropagation(),
      onKeyDown: (e: React.KeyboardEvent<HTMLElement>) => {
        if (e.key === 'Enter' && !multiline) {
          e.preventDefault()
          e.currentTarget.blur()
        }
        if (e.key === 'Escape') {
          e.currentTarget.textContent = value
          e.currentTarget.blur()
        }
      },
      onBlur: (e: React.FocusEvent<HTMLElement>) => setValue(path, e.currentTarget.innerText.replace(/\n{3,}/g, '\n\n').trim()),
    },
    value,
  )
}

// Small controls shown next to list entries in admin mode: move up, move down, remove.
export function ItemTools({ path, label, className = '' }: { path: Path; label: string; className?: string }) {
  if (!useEditing()) return null
  return (
    <span className={`admin-tools ${className}`}>
      <button type="button" onClick={() => moveItem(path, -1)} aria-label={`Move ${label} up`}>
        ↑
      </button>
      <button type="button" onClick={() => moveItem(path, 1)} aria-label={`Move ${label} down`}>
        ↓
      </button>
      <button type="button" className="admin-remove" onClick={() => confirm(`Remove this ${label}?`) && removeItem(path)} aria-label={`Remove ${label}`}>
        ×
      </button>
    </span>
  )
}

export function AddButton({ path, item, children, at }: { path: Path; item: unknown; children: React.ReactNode; at?: number }) {
  if (!useEditing()) return null
  return (
    <button type="button" className="admin-add" onClick={() => addItem(path, item, at)}>
      + {children}
    </button>
  )
}
