// ── Score formatting ──────────────────────────────────────────────────────────

export function formatScore(score: number): string {
  return `${score.toFixed(1)}%`
}

/** Returns CSS class suffix for score colouring. */
export function scoreClass(score: number): string {
  if (score >= 80) return 'score-high'
  if (score >= 60) return 'score-moderate'
  if (score >= 40) return 'score-partial'
  return 'score-low'
}

// ── Labels ────────────────────────────────────────────────────────────────────

export function assessmentTypeLabel(type: string): string {
  const map: Record<string, string> = {
    ISO27001: 'ISO/IEC 27001:2022',
    PCI_DSS:  'PCI DSS v4.0.1',
    COMBINED: 'Комбінований (ISO + PCI DSS)',
  }
  return map[type] ?? type
}

export function organizationTypeLabel(type: string): string {
  const map: Record<string, string> = {
    small_business:      'Малий бізнес',
    medium_organization: 'Середня організація',
    ecommerce:           'Електронна комерція',
    fintech:             'Фінтех',
    service_provider:    'Постачальник послуг',
    educational_demo:    'Навчальне демо',
  }
  return map[type] ?? type
}

export function sessionStatusLabel(status: string): string {
  const map: Record<string, string> = {
    draft:       'Чернетка',
    in_progress: 'В процесі',
    completed:   'Завершено',
  }
  return map[status] ?? status
}

export function criticalityLabel(c: string): string {
  const map: Record<string, string> = {
    critical: 'Критичний',
    high:     'Високий',
    medium:   'Середній',
    low:      'Низький',
  }
  return map[c] ?? c
}

export function answerCodeLabel(code: string): string {
  const map: Record<string, string> = {
    implemented:           'Впроваджено',
    partially_implemented: 'Частково',
    not_implemented:       'Не впроваджено',
    not_applicable:        'Не застосовується',
    needs_expert_review:   'Потребує перевірки',
  }
  return map[code] ?? code
}

export function readinessLabel(level: string): string {
  const map: Record<string, string> = {
    High:     'Високий рівень',
    Moderate: 'Помірний рівень',
    Partial:  'Частковий рівень',
    Low:      'Низький рівень',
  }
  return map[level] ?? level
}

export function applicabilityLabel(status: string): string {
  const map: Record<string, string> = {
    applicable:     'Застосовне',
    not_applicable: 'Не застосовне',
    needs_review:   'Потребує перевірки',
  }
  return map[status] ?? status
}

// ── Date / time ───────────────────────────────────────────────────────────────

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('uk-UA', {
    day: '2-digit', month: '2-digit', year: 'numeric',
  })
}

export function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString('uk-UA', {
    day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  })
}
