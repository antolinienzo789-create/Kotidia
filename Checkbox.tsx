type Props = {
  checked: boolean
  onChange: () => void
  label: string
  size?: 'sm' | 'md'
}

export default function Checkbox({ checked, onChange, label, size = 'md' }: Props) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={label}
      onClick={onChange}
      className={`grid shrink-0 place-items-center rounded-soft border transition active:scale-90 ${
        size === 'md' ? 'size-4' : 'size-3.5'
      } ${
        checked
          ? 'border-brand-600 bg-brand-600'
          : 'border-slate-300 bg-white hover:border-slate-500'
      }`}
    >
      <svg
        viewBox="0 0 16 16"
        aria-hidden
        className="size-full p-[2px] text-white"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path
          d="M3.5 8.5l3 3 6-7"
          style={{
            strokeDasharray: 14,
            strokeDashoffset: checked ? 0 : 14,
            transition: 'stroke-dashoffset 240ms cubic-bezier(0.22, 1, 0.36, 1)',
          }}
        />
      </svg>
    </button>
  )
}