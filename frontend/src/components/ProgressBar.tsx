interface Props {
  value: number       // 0 – 100
  label?: string
  color?: string
}

function barColor(value: number): string {
  if (value >= 80) return 'var(--success)'
  if (value >= 60) return 'var(--info)'
  if (value >= 40) return 'var(--warning)'
  return 'var(--danger)'
}

export default function ProgressBar({ value, label, color }: Props) {
  const pct = Math.min(100, Math.max(0, value))
  const bg  = color ?? barColor(pct)
  return (
    <div>
      <div className="progress-wrap">
        <div
          className="progress-fill"
          style={{ width: `${pct}%`, background: bg }}
        />
      </div>
      {label && <div className="progress-label">{label}</div>}
    </div>
  )
}
