import { useState, useMemo } from 'react'
import { Link } from 'react-router-dom'
import { GLOSSARY, type GlossaryCategory } from '../constants/securityTerms'

const ALL_CATEGORIES: GlossaryCategory[] = [
  'PCI DSS', 'ISO 27001', 'Технічний', 'Методологічний', 'Загальний',
]

export default function GlossaryPage() {
  const [query,    setQuery]    = useState('')
  const [category, setCategory] = useState<GlossaryCategory | ''>('')

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return GLOSSARY.filter(e => {
      if (category && e.category !== category) return false
      if (!q) return true
      return (
        e.term.toLowerCase().includes(q) ||
        (e.full ?? '').toLowerCase().includes(q) ||
        e.uk.toLowerCase().includes(q)
      )
    })
  }, [query, category])

  const catCount = useMemo(() =>
    Object.fromEntries(
      ALL_CATEGORIES.map(c => [c, GLOSSARY.filter(e => e.category === c).length])
    ),
    []
  )

  return (
    <div>
      <div className="breadcrumb">
        <Link to="/">Головна</Link>
        <span className="breadcrumb-sep">›</span>
        <span>Довідник термінів</span>
      </div>

      <div className="page-header">
        <h1 className="page-title">Довідник термінів</h1>
        <p className="page-subtitle">
          Скорочення, терміни та визначення ISO/IEC 27001 і PCI DSS ·{' '}
          {GLOSSARY.length} записів
        </p>
      </div>

      {/* Search */}
      <div className="card" style={{ marginBottom: 16, padding: '12px 16px', display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
        <input
          type="search"
          placeholder="Пошук за терміном, повною назвою або перекладом…"
          value={query}
          onChange={e => setQuery(e.target.value)}
          style={{
            flex: 1,
            minWidth: 220,
            padding: '7px 12px',
            border: '1px solid var(--gray-300)',
            borderRadius: 'var(--radius)',
            fontSize: 14,
            outline: 'none',
          }}
        />
        {query && (
          <button
            onClick={() => setQuery('')}
            style={{ background: 'none', border: 'none', cursor: 'pointer',
              color: 'var(--text-muted)', fontSize: 13 }}
          >
            ✕ Очистити
          </button>
        )}
      </div>

      {/* Category filter */}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 20 }}>
        <button
          onClick={() => setCategory('')}
          className={`btn btn-sm ${category === '' ? 'btn-primary' : 'btn-secondary'}`}
          style={{ fontSize: 12 }}
        >
          Всі ({GLOSSARY.length})
        </button>
        {ALL_CATEGORIES.map(c => (
          <button
            key={c}
            onClick={() => setCategory(c === category ? '' : c)}
            className={`btn btn-sm ${category === c ? 'btn-primary' : 'btn-secondary'}`}
            style={{ fontSize: 12 }}
          >
            {c} ({catCount[c]})
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="empty-state">
          <h3>Нічого не знайдено</h3>
          <p>Спробуйте інший пошуковий запит або скиньте фільтр категорії.</p>
        </div>
      ) : (
        <>
          {query || category ? (
            <p style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 12 }}>
              Знайдено: {filtered.length} з {GLOSSARY.length}
            </p>
          ) : null}
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th style={{ minWidth: 120 }}>Термін</th>
                  <th style={{ minWidth: 180 }}>Повна назва</th>
                  <th>Значення / Переклад</th>
                  <th style={{ minWidth: 110 }}>Категорія</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((e, i) => (
                  <tr key={i}>
                    <td>
                      <strong style={{ fontFamily: 'monospace', fontSize: 13 }}>
                        {e.term}
                      </strong>
                    </td>
                    <td style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                      {e.full ?? '—'}
                    </td>
                    <td style={{ fontSize: 14 }}>{e.uk}</td>
                    <td>
                      <span className={`badge ${categoryBadgeClass(e.category)}`}>
                        {e.category}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  )
}

function categoryBadgeClass(cat: GlossaryCategory): string {
  switch (cat) {
    case 'PCI DSS':        return 'badge-critical'
    case 'ISO 27001':      return 'badge-info'
    case 'Технічний':      return 'badge-gray'
    case 'Методологічний': return 'badge-gray'
    default:               return 'badge-gray'
  }
}
