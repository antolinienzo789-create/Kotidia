import { useEffect, type RefObject } from 'react'

export function useClickOutside(
  ref: RefObject<HTMLElement | null>,
  active: boolean,
  onOutside: () => void,
  popupId?: string, // la liste déroulante est affichée dans un portail, hors de `ref`
) {
  useEffect(() => {
    if (!active) return
    const handler = (e: MouseEvent | TouchEvent) => {
      const target = e.target as Node
      if (ref.current?.contains(target)) return
      if (popupId && document.getElementById(popupId)?.contains(target)) return
      onOutside()
    }
    document.addEventListener('mousedown', handler)
    document.addEventListener('touchstart', handler)
    return () => {
      document.removeEventListener('mousedown', handler)
      document.removeEventListener('touchstart', handler)
    }
  }, [ref, active, onOutside, popupId])
}