import {
  useCallback,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from 'react'
import { createPortal } from 'react-dom'

type Props = {
  open: boolean
  anchor: RefObject<HTMLElement | null>
  align?: 'left' | 'right'
  id: string
  role: 'listbox' | 'menu'
  label: string
  children: ReactNode
}

type Pos = { top: number; left: number; minWidth: number; maxHeight: number; up: boolean }

/**
 * Liste flottante affichée dans <body> (jamais coupée par un conteneur).
 * Se place sous l'élément, ou au-dessus s'il manque de la place, et suit le défilement.
 */
export default function Popover({ open, anchor, align = 'left', id, role, label, children }: Props) {
  const ref = useRef<HTMLUListElement>(null)
  const [pos, setPos] = useState<Pos | null>(null)

  const place = useCallback(() => {
    const a = anchor.current
    const p = ref.current
    if (!a || !p) return
    const r = a.getBoundingClientRect()
    const gap = 4
    const margin = 8
    const width = Math.max(p.offsetWidth, r.width)
    const height = p.scrollHeight + 2
    const below = window.innerHeight - r.bottom - gap - margin
    const above = r.top - gap - margin
    const up = below < Math.min(height, 200) && above > below
    const space = Math.max(up ? above : below, 96)
    const top = up ? r.top - gap - Math.min(height, space) : r.bottom + gap
    const wanted = align === 'right' ? r.right - width : r.left
    const left = Math.max(margin, Math.min(wanted, window.innerWidth - width - margin))
    setPos({ top, left, minWidth: r.width, maxHeight: space, up })
  }, [anchor, align])

  useLayoutEffect(() => {
    if (!open) return
    place()
    window.addEventListener('resize', place)
    window.addEventListener('scroll', place, true)
    return () => {
      window.removeEventListener('resize', place)
      window.removeEventListener('scroll', place, true)
      setPos(null)
    }
  }, [open, place])

  if (!open) return null

  return createPortal(
    <ul
      ref={ref}
      id={id}
      role={role}
      aria-label={label}
      onMouseDown={(e) => e.preventDefault()}
      style={
        pos
          ? {
              top: pos.top,
              left: pos.left,
              minWidth: pos.minWidth,
              maxHeight: pos.maxHeight,
              transformOrigin: `${pos.up ? 'bottom' : 'top'} ${align}`,
            }
          : { top: 0, left: 0, visibility: 'hidden' }
      }
      className="fixed z-50 w-max animate-pop overflow-y-auto overscroll-contain rounded-soft border border-line bg-white p-1 shadow-[0_8px_24px_-8px_rgba(0,0,0,0.18)]"
    >
      {children}
    </ul>,
    document.body,
  )
}