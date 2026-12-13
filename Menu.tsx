import { Fragment, useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import { useClickOutside } from './useClickOutside'
import Popover from './Popover'

export type MenuItem = {
  label: string
  icon?: LucideIcon
  onSelect: () => void
  danger?: boolean
  separatorBefore?: boolean
}

type Props = {
  items: MenuItem[]
  label: string
  children: ReactNode
  buttonClassName?: string
  className?: string
  align?: 'left' | 'right'
}

export default function Menu({
  items,
  label,
  children,
  buttonClassName = '',
  className = '',
  align = 'right',
}: Props) {
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const root = useRef<HTMLDivElement>(null)
  const button = useRef<HTMLButtonElement>(null)
  const id = useId()
  const menuId = `${id}-menu`
  useClickOutside(root, open, () => setOpen(false), menuId)

  const last = items.length - 1

  const show = (index = 0) => {
    setActive(index)
    setOpen(true)
  }

  const run = (i: number) => {
    setOpen(false)
    items[i].onSelect()
  }

  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (!open) {
      if (e.key === 'ArrowUp') {
        e.preventDefault()
        show(last)
      } else if (['ArrowDown', 'Enter', ' '].includes(e.key)) {
        e.preventDefault()
        show(0)
      }
      return
    }
    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault()
        setActive((i) => (i >= last ? 0 : i + 1))
        break
      case 'ArrowUp':
        e.preventDefault()
        setActive((i) => (i <= 0 ? last : i - 1))
        break
      case 'Home':
        e.preventDefault()
        setActive(0)
        break
      case 'End':
        e.preventDefault()
        setActive(last)
        break
      case 'Enter':
      case ' ':
        e.preventDefault()
        run(active)
        break
      case 'Escape':
        e.preventDefault()
        setOpen(false)
        break
      case 'Tab':
        setOpen(false)
        break
    }
  }

  return (
    <div ref={root} className={`relative inline-block ${className}`}>
      <button
        ref={button}
        type="button"
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        aria-activedescendant={open ? `${id}-${active}` : undefined}
        onClick={(e) => {
          // e.detail === 0 : clic généré par le clavier, déjà géré dans onKeyDown
          if (e.detail === 0) return
          if (open) setOpen(false)
          else show(0)
        }}
        onKeyDown={onKeyDown}
        className={buttonClassName}
      >
        {children}
      </button>

      <Popover open={open} anchor={button} align={align} id={menuId} role="menu" label={label}>
        {items.map((item, i) => (
          <Fragment key={item.label}>
            {item.separatorBefore && <li role="separator" className="my-1 h-px bg-line" />}
            <li
              id={`${id}-${i}`}
              role="menuitem"
              onMouseEnter={() => setActive(i)}
              onClick={() => run(i)}
              className={`flex cursor-pointer items-center gap-2.5 rounded-soft px-2 py-1.5 text-sm transition-colors ${
                item.danger ? 'text-danger' : 'text-slate-700'
              } ${i === active ? 'bg-slate-100' : ''}`}
            >
              {item.icon && <item.icon className="size-4 shrink-0" />}
              <span className="whitespace-nowrap">{item.label}</span>
            </li>
          </Fragment>
        ))}
      </Popover>
    </div>
  )
}