import { useRef, useState } from 'react'

type Props = {
  value: string
  onSave: (value: string) => void
  onClose: () => void
  className?: string
}

// Champ de renommage : Entrée ou clic ailleurs = enregistrer, Échap = annuler
export default function InlineEdit({ value, onSave, onClose, className = '' }: Props) {
  const [draft, setDraft] = useState(value)
  const finished = useRef(false)

  const finish = (save: boolean) => {
    if (finished.current) return
    finished.current = true
    const v = draft.trim()
    if (save && v && v !== value) onSave(v)
    onClose()
  }

  return (
    <input
      autoFocus
      value={draft}
      onChange={(e) => setDraft(e.target.value)}
      onFocus={(e) => e.currentTarget.select()}
      onBlur={() => finish(true)}
      onKeyDown={(e) => {
        if (e.key === 'Enter') finish(true)
        else if (e.key === 'Escape') finish(false)
      }}
      className={`h-7 min-w-0 rounded-soft border border-slate-300 bg-white px-2 text-sm focus:border-brand-500 ${className}`}
    />
  )
}