import { formatScore, scoreClass } from '../utils/formatters'

interface Props {
  score: number | null | undefined
  label: string
  subtitle?: string
}

export default function ScoreCard({ score, label, subtitle }: Props) {
  return (
    <div className="score-card">
      {score != null ? (
        <div className={`score-value ${scoreClass(score)}`}>
          {formatScore(score)}
        </div>
      ) : (
        <div className="score-null">—</div>
      )}
      <div className="score-label">{label}</div>
      {subtitle && (
        <div className="text-sm text-muted" style={{ marginTop: 4 }}>
          {subtitle}
        </div>
      )}
    </div>
  )
}
