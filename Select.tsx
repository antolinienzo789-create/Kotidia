import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { Check, ChevronDown } from 'lucide-react'
import { useClickOutside } from './useClickOutside'
import Popover from './Popover'

export type Option<T extends string> = {
  value: T
  label: string
  leading?: ReactNode
}

type Props<T extends string> = {
  value: T
  onChange: (value: T) => void
  options: Option<T>[]
  label: string
  variant?: 'field' | 'ghost'
  align?: 'left' | 'right'
  className?: string
}

const TRIGGER = {
  field:
    'h-9 border border-line bg-white px-2.5 text-sm text-slate-700 hover:border-slate-300 aria-expanded:border-brand-500',
  ghost:
    'h-7 border border-transparent px-2 text-xs text-slate-500 hover:bg-slate-100 aria-expanded:bg-slate-100',
}

export default function Select<T extends string>({
  value,
  onChange,
  options,
  label,
  variant = 'field',
  align = 'left',
  className = '',
}: Props<T>) {
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const root = useRef<HTMLDivElement>(null)
  const button = useRef<HTMLButtonElement>(null)
  const keyNav = useRef(false)
  const id = useId()
  const listId = `${id}-list`
  useClickOutside(root, open, () => setOpen(false), listId)

  const selected = options.find((o) => o.value === value) ?? options[0]
  const last = options.length - 1

  // Fait défiler la liste jusqu'à l'option active (clavier / ouverture)
  useEffect(() => {
    if (!open || !keyNav.current) return
    document.getElementById(`${id}-${active}`)?.scrollIntoView({ block: 'nearest' })
    keyNav.current = false
  }, [open, active, id])

  const show = () => {
    keyNav.current = true
    setActive(Math.max(0, options.findIndex((o) => o.value === value)))
    setOpen(true)
  }

  const choose = (i: number) => {
    onChange(options[i].value)
    setOpen(false)
  }

  const move = (next: (i: number) => number) => {
    keyNav.current = true
    setActive(next)
  }

  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (!open) {
      if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) {
        e.preventDefault()
        show()
      }
      return
    }
    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault()
        move((i) => (i >= last ? 0 : i + 1))
        break
      case 'ArrowUp':
        e.preventDefault()
        move((i) => (i <= 0 ? last : i - 1))
        break
      case 'Home':
        e.preventDefault()
        move(() => 0)
        break
      case 'End':
        e.preventDefault()
        move(() => last)
        break
      case 'Enter':
      case ' ':
        e.preventDefault()
        choose(active)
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
        role="combobox"
        aria-label={label}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-activedescendant={open ? `${id}-${active}` : undefined}
        onClick={(e) => {
          // e.detail === 0 : clic généré par le clavier, déjà géré dans onKeyDown
          if (e.detail === 0) return
          if (open) setOpen(false)
          else show()
        }}
        onKeyDown={onKeyDown}
        className={`flex w-full items-center justify-between gap-2 rounded-soft text-left transition active:scale-[0.98] ${TRIGGER[variant]}`}
      >
        <span className="flex min-w-0 items-center gap-2">
          {selected.leading}
          <span className="truncate">{selected.label}</span>
        </span>
        <ChevronDown
          className={`size-3.5 shrink-0 text-slate-400 transition-transform ${open ? 'rotate-180' : ''}`}
        />
      </button>

      <Popover open={open} anchor={button} align={align} id={listId} role="listbox" label={label}>
        {options.map((o, i) => (
          <li
            key={o.value}
            id={`${id}-${i}`}
            role="option"
            aria-selected={o.value === value}
            onMouseEnter={() => setActive(i)}
            onClick={() => choose(i)}
            className={`flex cursor-pointer items-center gap-2 rounded-soft px-2 py-1.5 text-sm transition-colors ${
              i === active ? 'bg-slate-100' : ''
            }`}
          >
            {o.leading}
            <span className="flex-1 whitespace-nowrap">{o.label}</span>
            {o.value === value && <Check className="size-3.5 text-brand-600" />}
          </li>
        ))}
      </Popover>
    </div>
  )
}