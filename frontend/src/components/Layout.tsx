import { ReactNode } from 'react'
import { Link, useLocation } from 'react-router-dom'

interface Props { children: ReactNode }

export default function Layout({ children }: Props) {
  const { pathname } = useLocation()

  const nav = (to: string) =>
    `header-nav-link ${pathname === to ? 'active' : ''}`

  return (
    <div className="app-layout">
      <header className="app-header">
        <div className="header-inner">
          <Link to="/" className="brand">
            🔒 ISO 27001 &amp; PCI DSS Assessment
          </Link>
          <nav className="header-nav">
            <Link to="/"         className={nav('/')}>Головна</Link>
            <Link to="/setup"    className={nav('/setup')}>Нове оцінювання</Link>
            <Link to="/history"  className={nav('/history')}>Історія</Link>
            <Link to="/glossary" className={nav('/glossary')}>Довідник термінів</Link>
          </nav>
        </div>
      </header>

      <main className="app-main">
        {children}
      </main>

      <footer className="app-footer">
        Система самооцінки відповідності ISO/IEC 27001:2022 та PCI DSS v4.0.1 ·{' '}
        Бакалаврська дипломна робота · Результати носять інформаційний характер
      </footer>
    </div>
  )
}
