import { criticalityLabel } from '../utils/formatters'

interface Props {
  level: string
  prefix?: string
}

export default function GapBadge({ level, prefix }: Props) {
  const cls =
    level === 'critical' ? 'badge-critical' :
    level === 'high'     ? 'badge-high'     :
    level === 'medium'   ? 'badge-medium'   :
    level === 'low'      ? 'badge-low'      : 'badge-gray'

  return (
    <span className={`badge ${cls}`}>
      {prefix}{criticalityLabel(level)}
    </span>
  )
}
