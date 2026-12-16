import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';

function linkClass(isActive) {
  return isActive ? 'active' : undefined;
}

export default function Layout() {
  const { pathname } = useLocation();
  const onIncidents =
    pathname === '/incidents' ||
    (pathname.startsWith('/incidents/') && pathname !== '/incidents/new');

  return (
    <div className="app-shell">
      <header className="topbar">
        <Link to="/" className="brand">
          <span className="logo" aria-hidden="true">ID</span>
          <span>
            <span className="brand-name">IncidentDesk</span>
            <span className="brand-tag">Production incidents, one timeline</span>
          </span>
        </Link>
        <nav>
          <NavLink to="/" end className={({ isActive }) => linkClass(isActive)}>
            Dashboard
          </NavLink>
          <Link to="/incidents" className={linkClass(onIncidents)} aria-current={onIncidents ? 'page' : undefined}>
            Incidents
          </Link>
          <NavLink
            to="/incidents/new"
            className={({ isActive }) => (isActive ? 'nav-cta active' : 'nav-cta')}
          >
            Report incident
          </NavLink>
        </nav>
      </header>
      <main>
        <Outlet />
      </main>
    </div>
  );
}
