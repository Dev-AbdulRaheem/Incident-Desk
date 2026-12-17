import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { fetchIncidents, fetchStats } from '../api/incidents';
import { getErrorMessage } from '../api/client';
import Badge from '../components/Badge';
import { formatDate, formatHours } from '../utils/format';

const SEVERITY_ORDER = ['critical', 'high', 'medium', 'low'];

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [recent, setRecent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    document.title = 'Dashboard · IncidentDesk';
    let cancelled = false;
    setLoading(true);
    setError('');
    fetchStats()
      .then((data) => {
        if (cancelled) return;
        setStats(data);
        setLoading(false);
      })
      .catch((err) => {
        if (cancelled) return;
        setStats(null);
        setError(getErrorMessage(err));
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  useEffect(() => {
    let cancelled = false;
    setRecent(null);
    fetchIncidents({ sort: 'newest', page: 1, limit: 5 })
      .then((data) => {
        if (cancelled) return;
        setRecent(data.data || []);
      })
      .catch(() => {
        if (cancelled) return;
        setRecent([]);
      });
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  return (
    <section className="page">
      <header className="page-header">
        <div>
          <h1>Dashboard</h1>
          <p className="page-subtitle">A snapshot of the incidents your team is handling.</p>
        </div>
        <div className="page-header-actions">
          <Link className="btn" to="/incidents/new">Report incident</Link>
        </div>
      </header>

      {loading ? (
        <>
          <div className="skeleton-stats">
            {Array.from({ length: 6 }).map((_, index) => (
              <div key={index} className="skeleton skeleton-stat" />
            ))}
          </div>
          <div className="skeleton skeleton-block" />
        </>
      ) : null}

      {error ? (
        <div className="banner banner-error" role="alert">
          <p>{error}</p>
          <button type="button" className="btn btn-ghost" onClick={() => setAttempt((current) => current + 1)}>
            Try again
          </button>
        </div>
      ) : null}

      {stats ? (
        <>
          <div className="stats">
            <article className={stats.openCritical > 0 ? 'stat stat-alert' : 'stat'}>
              <p className="stat-label">Open critical</p>
              <p className="stat-value">{stats.openCritical}</p>
            </article>
            <article className="stat">
              <p className="stat-label">Total</p>
              <p className="stat-value">{stats.total}</p>
            </article>
            <article className="stat">
              <p className="stat-label">Open</p>
              <p className="stat-value">{stats.byStatus.open}</p>
            </article>
            <article className="stat">
              <p className="stat-label">Investigating</p>
              <p className="stat-value">{stats.byStatus.investigating}</p>
            </article>
            <article className="stat">
              <p className="stat-label">Resolved</p>
              <p className="stat-value">{stats.byStatus.resolved}</p>
            </article>
            <article className="stat">
              <p className="stat-label">Mean time to resolve</p>
              <p className="stat-value">{formatHours(stats.meanTimeToResolveHours)}</p>
            </article>
          </div>

          <section className="panel">
            <h2>Severity breakdown</h2>
            {stats.total === 0 ? (
              <p className="empty">No incidents yet. Report the first one.</p>
            ) : (
              <ul className="bars">
                {SEVERITY_ORDER.map((severity) => {
                  const count = stats.bySeverity[severity] || 0;
                  const width = Math.round((count / stats.total) * 100);
                  return (
                    <li key={severity}>
                      <div className="bar-label">
                        <Badge value={severity} />
                        <span>{count}</span>
                      </div>
                      <div className="bar-track" aria-hidden="true">
                        <div className={`bar-fill bar-${severity}`} style={{ width: `${width}%` }} />
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
            <p className="panel-footer">
              <Link to="/incidents">View all incidents</Link>
            </p>
          </section>

          {recent ? (
            <section className="panel">
              <div className="panel-head">
                <h2>Recent incidents</h2>
                <Link to="/incidents">View all</Link>
              </div>
              {recent.length === 0 ? (
                <p className="empty">Nothing reported yet.</p>
              ) : (
                <div className="table-wrap">
                  <table className="table">
                    <thead>
                      <tr>
                        <th>ID</th>
                        <th>Title</th>
                        <th>Severity</th>
                        <th>Status</th>
                        <th>Updated</th>
                      </tr>
                    </thead>
                    <tbody>
                      {recent.map((item) => (
                        <tr key={item._id}>
                          <td className="cell-id" data-label="ID">
                            <Link to={`/incidents/${item._id}`}>{item.incidentId}</Link>
                          </td>
                          <td className="cell-title" data-label="Title">
                            <Link to={`/incidents/${item._id}`}>{item.title}</Link>
                          </td>
                          <td data-label="Severity"><Badge value={item.severity} /></td>
                          <td data-label="Status"><Badge value={item.status} /></td>
                          <td className="cell-muted" data-label="Updated">
                            {formatDate(item.updatedAt || item.createdAt)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          ) : null}
        </>
      ) : null}
    </section>
  );
}
