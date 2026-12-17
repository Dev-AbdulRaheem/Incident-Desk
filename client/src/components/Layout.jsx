import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';

const THEME_KEY = 'incidentdesk-theme';

function getStoredTheme() {
  try {
    const stored = localStorage.getItem(THEME_KEY);
    if (stored === 'light' || stored === 'dark') return stored;
  } catch (err) {
    /* localStorage unavailable — fall back to dark */
  }
  return 'dark';
}

function LogoMark({ className }) {
  return (
    <svg
      className={className}
      width="26"
      height="26"
      viewBox="0 0 26 26"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <rect x="1" y="1" width="24" height="24" rx="7" stroke="currentColor" strokeWidth="1.6" />
      <path
        d="M4.5 13h3.2l2.1-4.6 3 9.2 2.1-4.6h6.6"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

const icons = {
  dashboard: (
    <svg viewBox="0 0 16 16" fill="none" aria-hidden="true" focusable="false">
      <rect x="1.5" y="1.5" width="5.5" height="5.5" rx="1.5" stroke="currentColor" strokeWidth="1.4" />
      <rect x="9" y="1.5" width="5.5" height="5.5" rx="1.5" stroke="currentColor" strokeWidth="1.4" />
      <rect x="1.5" y="9" width="5.5" height="5.5" rx="1.5" stroke="currentColor" strokeWidth="1.4" />
      <rect x="9" y="9" width="5.5" height="5.5" rx="1.5" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  ),
  list: (
    <svg viewBox="0 0 16 16" fill="none" aria-hidden="true" focusable="false">
      <path d="M2 4h12M2 8h12M2 12h8" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  ),
  plus: (
    <svg viewBox="0 0 16 16" fill="none" aria-hidden="true" focusable="false">
      <path d="M8 3v10M3 8h10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  ),
  menu: (
    <svg viewBox="0 0 16 16" fill="none" aria-hidden="true" focusable="false">
      <path d="M2 4h12M2 8h12M2 12h12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  ),
  sun: (
    <svg viewBox="0 0 16 16" fill="none" aria-hidden="true" focusable="false">
      <circle cx="8" cy="8" r="3.2" stroke="currentColor" strokeWidth="1.4" />
      <path
        d="M8 1v1.6M8 13.4V15M1 8h1.6M13.4 8H15M3.1 3.1l1.1 1.1M11.8 11.8l1.1 1.1M12.9 3.1l-1.1 1.1M4.2 11.8l-1.1 1.1"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
    </svg>
  ),
  moon: (
    <svg viewBox="0 0 16 16" fill="none" aria-hidden="true" focusable="false">
      <path
        d="M13.3 9.6A5.6 5.6 0 0 1 6.4 2.7a5.6 5.6 0 1 0 6.9 6.9Z"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
    </svg>
  )
};

export default function Layout() {
  const { pathname } = useLocation();
  const [theme, setTheme] = useState(getStoredTheme);
  const [menuOpen, setMenuOpen] = useState(false);

  const onIncidents =
    pathname === '/incidents' ||
    (pathname.startsWith('/incidents/') && pathname !== '/incidents/new');

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch (err) {
      /* ignore persistence failures */
    }
  }, [theme]);

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  const navClass = ({ isActive }) => (isActive ? 'nav-link active' : 'nav-link');
  const nextTheme = theme === 'dark' ? 'light' : 'dark';

  return (
    <div className="app-shell">
      <aside className={menuOpen ? 'sidebar sidebar-open' : 'sidebar'} id="site-nav">
        <Link to="/" className="brand">
          <span className="logo">
            <LogoMark />
          </span>
          <span className="brand-text">
            <span className="brand-name">IncidentDesk</span>
            <span className="brand-tag">Production incidents</span>
          </span>
        </Link>
        <nav className="nav" aria-label="Primary">
          <NavLink to="/" end className={navClass}>
            <span className="nav-icon">{icons.dashboard}</span>
            Dashboard
          </NavLink>
          <Link
            to="/incidents"
            className={onIncidents ? 'nav-link active' : 'nav-link'}
            aria-current={onIncidents ? 'page' : undefined}
          >
            <span className="nav-icon">{icons.list}</span>
            Incidents
          </Link>
          <NavLink to="/incidents/new" className={navClass}>
            <span className="nav-icon">{icons.plus}</span>
            Report incident
          </NavLink>
        </nav>
      </aside>

      {menuOpen ? (
        <button
          type="button"
          className="sidebar-scrim"
          aria-label="Close navigation"
          onClick={() => setMenuOpen(false)}
        />
      ) : null}

      <div className="content">
        <header className="topbar">
          <button
            type="button"
            className="icon-btn menu-btn"
            aria-label="Open navigation"
            aria-expanded={menuOpen}
            aria-controls="site-nav"
            onClick={() => setMenuOpen((open) => !open)}
          >
            {icons.menu}
          </button>
          <Link to="/" className="topbar-brand">
            <span className="logo">
              <LogoMark />
            </span>
            IncidentDesk
          </Link>
          <div className="topbar-spacer" />
          <button
            type="button"
            className="icon-btn"
            aria-label={`Switch to ${nextTheme} theme`}
            title={`Switch to ${nextTheme} theme`}
            onClick={() => setTheme(nextTheme)}
          >
            {theme === 'dark' ? icons.sun : icons.moon}
          </button>
        </header>
        <main className="main">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
