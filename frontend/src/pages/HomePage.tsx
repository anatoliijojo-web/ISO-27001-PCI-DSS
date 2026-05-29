import { Link } from 'react-router-dom'

const features = [
  {
    icon: '📋',
    title: 'Структуроване анкетування',
    desc: '98 питань, охоплюють ключові вимоги ISO/IEC 27001:2022 та PCI DSS v4.0.1 по 32 доменах.',
  },
  {
    icon: '⚖️',
    title: 'Автоматичний скоринг',
    desc: 'Зважений розрахунок загального балу, балів ISO та PCI, деталізація по кожному домену.',
  },
  {
    icon: '🔍',
    title: 'Аналіз прогалин',
    desc: 'Виявлення критичних і некритичних прогалин відповідності з рекомендаціями щодо усунення.',
  },
  {
    icon: '🧭',
    title: 'Профіль організації',
    desc: 'Адаптація переліку питань до профілю: тип організації, наявність CDE, хмарне середовище тощо.',
  },
  {
    icon: '📊',
    title: 'Детальний звіт',
    desc: 'Повний звіт з рівнем готовності, доменними балами, переліком прогалин та рекомендаціями.',
  },
  {
    icon: '📁',
    title: 'Історія оцінювань',
    desc: 'Зберігання та перегляд попередніх сесій для відстеження прогресу в часі.',
  },
]

export default function HomePage() {
  return (
    <div>
      {/* Hero */}
      <div className="hero">
        <h1>Система самооцінки відповідності<br />ISO 27001 &amp; PCI DSS</h1>
        <p>
          Оцініть рівень інформаційної безпеки вашої організації відповідно до
          вимог ISO/IEC 27001:2022 та PCI DSS v4.0.1. Отримайте структурований
          звіт з рекомендаціями за лічені хвилини.
        </p>
        <div className="hero-actions">
          <Link to="/setup" className="btn btn-primary btn-lg">
            🚀 Розпочати оцінювання
          </Link>
          <Link to="/history" className="btn btn-outline btn-lg">
            📁 Переглянути історію
          </Link>
        </div>
      </div>

      {/* Disclaimer */}
      <div className="disclaimer">
        <div className="disclaimer-title">⚠️ Методологічне застереження</div>
        Результати цього інструменту формуються на основі декларативних відповідей користувача
        в межах анкетного самооцінювання. Вони не є офіційним підтвердженням відповідності
        ISO/IEC 27001:2022 або PCI DSS v4.0.1 та не замінюють сертифікаційний аудит,
        QSA-оцінювання або інструментальну технічну перевірку.
      </div>

      {/* Features */}
      <div className="features-grid">
        {features.map(f => (
          <div key={f.title} className="feature-card">
            <div className="feature-icon">{f.icon}</div>
            <div className="feature-title">{f.title}</div>
            <div className="feature-desc">{f.desc}</div>
          </div>
        ))}
      </div>

      {/* Quick start */}
      <div className="card" style={{ textAlign: 'center', marginTop: 8 }}>
        <h2 style={{ marginBottom: 12, fontSize: 20 }}>Як це працює</h2>
        <div style={{ display: 'flex', gap: 0, justifyContent: 'center', flexWrap: 'wrap' }}>
          {[
            ['1', 'Налаштуйте профіль', 'Введіть назву та оберіть тип організації і стандарт'],
            ['2', 'Дайте відповіді', 'Відповідайте на питання по доменах у зручному темпі'],
            ['3', 'Отримайте результат', 'Перегляньте бали, прогалини та рекомендації'],
          ].map(([n, t, d]) => (
            <div key={n} style={{ flex: 1, minWidth: 160, padding: '12px 20px' }}>
              <div style={{ fontSize: 28, fontWeight: 800, color: 'var(--primary)', marginBottom: 8 }}>{n}</div>
              <div style={{ fontWeight: 600, marginBottom: 4 }}>{t}</div>
              <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>{d}</div>
            </div>
          ))}
        </div>
        <div style={{ marginTop: 20 }}>
          <Link to="/setup" className="btn btn-primary">
            Розпочати →
          </Link>
        </div>
      </div>
    </div>
  )
}
