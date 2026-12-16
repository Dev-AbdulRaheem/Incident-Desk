import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { fetchStats } from '../api/incidents';
import { getErrorMessage } from '../api/client';
import Badge from '../components/Badge';
import { formatHours } from '../utils/format';

const SEVERITY_ORDER = ['critical', 'high', 'medium', 'low'];

export default function Dashboard() {
  const [stats, setStats] = useState(null);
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

  return (
    <section>
      <header className="page-header">
        <div>
          <h1>Dashboard</h1>
          <p>A snapshot of the incidents your team is handling.</p>
        </div>
        <Link className="btn" to="/incidents/new">Report incident</Link>
      </header>

      {loading ? <p className="status-line">Loading dashboard…</p> : null}
      {error ? (
        <div className="banner banner-error" role="alert">
          <p>{error}</p>
          <button type="button" className="btn btn-ghost" onClick={() => setAttempt((current) => current + 1)}>Try again</button>
        </div>
      ) : null}

      {stats ? (
        <>
          <div className="cards">
            <article className="card">
              <p className="card-label">Total</p>
              <p className="card-value">{stats.total}</p>
            </article>
            <article className="card">
              <p className="card-label">Open</p>
              <p className="card-value">{stats.byStatus.open}</p>
            </article>
            <article className="card">
              <p className="card-label">Investigating</p>
              <p className="card-value">{stats.byStatus.investigating}</p>
            </article>
            <article className="card">
              <p className="card-label">Resolved</p>
              <p className="card-value">{stats.byStatus.resolved}</p>
            </article>
            <article className={stats.openCritical > 0 ? 'card card-alert' : 'card'}>
              <p className="card-label">Open critical</p>
              <p className="card-value">{stats.openCritical}</p>
            </article>
            <article className="card">
              <p className="card-label">Mean time to resolve</p>
              <p className="card-value">{formatHours(stats.meanTimeToResolveHours)}</p>
            </article>
          </div>

          <section className="panel">
            <h2>Severity</h2>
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
        </>
      ) : null}
    </section>
  );
}
