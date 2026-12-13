import Dialog from './Dialog'

const SHORTCUTS: [string, string][] = [
  ['N', 'Nouvelle tâche'],
  ['1 – 5', 'Changer de page'],
    ['B', 'Réduire ou agrandir la barre latérale'],
  ['Entrée', 'Valider un champ ou ajouter'],
  ['Échap', 'Fermer un menu, annuler une modification'],
  ['↑  ↓', 'Parcourir une liste déroulante ouverte'],
  ['Double-clic', 'Renommer une tâche ou une habitude'],
  ['?', 'Afficher cette fenêtre'],
]

export default function ShortcutsDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Dialog open={open} onClose={onClose} title="Raccourcis clavier">
      <ul className="divide-y divide-line">
        {SHORTCUTS.map(([keys, label]) => (
          <li key={label} className="flex items-center justify-between gap-4 py-2.5">
            <span className="text-sm text-slate-600">{label}</span>
            <kbd className="whitespace-nowrap rounded-soft border border-line bg-paper px-2 py-0.5 text-xs font-medium text-ink">
              {keys}
            </kbd>
          </li>
        ))}
      </ul>
    </Dialog>
  )
}