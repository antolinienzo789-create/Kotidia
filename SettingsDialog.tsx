import { useEffect, useState, type ReactNode } from 'react'
import { Download, Upload } from 'lucide-react'
import Dialog from './Dialog'
import Select from './Select'
import { useSettings } from '../settings'
import { useFocus } from '../focus'
import { useStore } from '../store'
import { CAPACITY_OPTIONS, FOCUS_OPTIONS } from '../constants'

type Props = {
  open: boolean
  onClose: () => void
  onExport: () => void
  onImport: () => void
}

function Row({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 py-2.5">
      <div className="min-w-0">
        <p className="text-sm">{label}</p>
        {hint && <p className="text-xs text-slate-400">{hint}</p>}
      </div>
      {children}
    </div>
  )
}

function Title({ children }: { children: ReactNode }) {
  return (
    <h3 className="mb-1 text-xs font-medium uppercase tracking-widest text-slate-400">{children}</h3>
  )
}

const BUTTON =
  'flex h-9 items-center gap-1.5 rounded-soft border border-line px-3 text-sm font-medium text-slate-700 transition hover:bg-slate-50 active:scale-[0.97]'

export default function SettingsDialog({ open, onClose, onExport, onImport }: Props) {
  const name = useSettings((s) => s.name)
  const setName = useSettings((s) => s.setName)
  const focusMin = useFocus((s) => s.focusMin)
  const setFocusMin = useFocus((s) => s.setFocusMin)
  const capacity = useStore((s) => s.capacity)
  const setCapacity = useStore((s) => s.setCapacity)
  const [armed, setArmed] = useState(false)

  // Le bouton d'effacement se « désarme » tout seul au bout de 4 secondes
  useEffect(() => {
    if (!armed) return
    const timer = setTimeout(() => setArmed(false), 4000)
    return () => clearTimeout(timer)
  }, [armed])

  const reset = () => {
    if (!armed) {
      setArmed(true)
      return
    }
    localStorage.removeItem('jourly-data')
    localStorage.removeItem('jourly-focus')
    localStorage.removeItem('jourly-settings')
    location.reload()
  }

  return (
    <Dialog open={open} onClose={onClose} title="Paramètres">
      <div className="space-y-5">
        <section>
          <Title>Profil</Title>
          <Row label="Prénom" hint="Affiché dans votre message d’accueil">
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={24}
              placeholder="Votre prénom"
              className="h-9 w-44 rounded-soft border border-line bg-white px-3 text-sm placeholder:text-slate-400 focus:border-brand-500"
            />
          </Row>
        </section>

        <section className="divide-y divide-line">
          <Title>Journée</Title>
          <Row label="Durée d’un focus">
            <Select
              label="Durée d’un focus"
              className="w-28"
              align="right"
              value={String(focusMin)}
              onChange={(v) => setFocusMin(Number(v))}
              options={FOCUS_OPTIONS}
            />
          </Row>
          <Row label="Capacité de la journée" hint="Sert à calculer la charge du jour">
            <Select
              label="Capacité de la journée"
              className="w-28"
              align="right"
              value={String(capacity)}
              onChange={(v) => setCapacity(Number(v))}
              options={CAPACITY_OPTIONS}
            />
          </Row>
        </section>

        <section>
          <Title>Données</Title>
          <p className="mb-3 text-xs text-slate-500">
            Vos données sont enregistrées sur cet appareil. Exportez-les régulièrement pour en
            garder une copie ou les transférer.
          </p>
          <div className="flex flex-wrap gap-2">
            <button onClick={onExport} className={BUTTON}>
              <Download className="size-4" />
              Exporter
            </button>
            <button onClick={onImport} className={BUTTON}>
              <Upload className="size-4" />
              Importer
            </button>
            <button
              onClick={reset}
              className={`flex h-9 items-center rounded-soft px-3 text-sm font-medium transition active:scale-[0.97] ${
                armed
                  ? 'bg-ink text-white'
                  : 'border border-line text-slate-500 hover:bg-slate-50 hover:text-ink'
              }`}
            >
              {armed ? 'Confirmer l’effacement' : 'Tout effacer'}
            </button>
          </div>
        </section>
      </div>
    </Dialog>
  )
}