import type { Domain } from '../types'
import ProgressBar from './ProgressBar'
import { domainDisplayName } from '../utils/domainNames'

interface Props {
  domain: Domain
  total: number
  answered: number
  onClick: () => void
}

export default function DomainCard({ domain, total, answered, onClick }: Props) {
  const pct = total > 0 ? Math.round((answered / total) * 100) : 0
  const isComplete = answered === total && total > 0
  const isPartial  = answered > 0 && answered < total

  const cls = [
    'domain-card',
    isComplete ? 'domain-complete' : '',
    isPartial  ? 'domain-partial'  : '',
  ].filter(Boolean).join(' ')

  return (
    <div className={cls} onClick={onClick} role="button" tabIndex={0}
      onKeyDown={e => e.key === 'Enter' && onClick()}
    >
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 }}>
        <div className="domain-name">{domainDisplayName(domain.code, domain.name)}</div>
        <span className="domain-code">{domain.code}</span>
      </div>

      <ProgressBar value={pct} />

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span className="domain-progress-label">
          {answered} / {total} відповідей
        </span>
        {isComplete && <span style={{ fontSize: 14 }}>✅</span>}
      </div>
    </div>
  )
}
