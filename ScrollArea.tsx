import { useCallback, useEffect, useRef, type ReactNode } from 'react'

type Props = {
  children: ReactNode
  className?: string
  resetKey?: string // quand cette valeur change, on remonte en haut
}

export default function ScrollArea({ children, className = '', resetKey }: Props) {
  const ref = useRef<HTMLDivElement>(null)
  const inner = useRef<HTMLDivElement>(null)

  // Indique s'il reste du contenu au-dessus / en dessous (pour le fondu des bords)
  const update = useCallback(() => {
    const el = ref.current
    if (!el) return
    el.dataset.top = String(el.scrollTop > 4)
    el.dataset.bottom = String(el.scrollHeight - el.clientHeight - el.scrollTop > 4)
  }, [])

  useEffect(() => {
    update()
    const observer = new ResizeObserver(update)
    if (ref.current) observer.observe(ref.current)
    if (inner.current) observer.observe(inner.current)
    return () => observer.disconnect()
  }, [update])

  useEffect(() => {
    if (ref.current) ref.current.scrollTop = 0
  }, [resetKey])

  return (
    <div
      ref={ref}
      onScroll={update}
      data-top="false"
      data-bottom="false"
      className={`scroll-fade overflow-y-auto overscroll-contain ${className}`}
    >
      <div ref={inner}>{children}</div>
    </div>
  )
}