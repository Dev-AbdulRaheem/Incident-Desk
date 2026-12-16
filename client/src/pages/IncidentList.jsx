import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { fetchIncidents } from '../api/incidents';
import { getErrorMessage } from '../api/client';
import Badge from '../components/Badge';
import { SEVERITIES, STATUSES, SEVERITY_LABEL, STATUS_LABEL } from '../utils/constants';
import { formatDate } from '../utils/format';

export default function IncidentList() {
  const [status, setStatus] = useState('');
  const [severity, setSeverity] = useState('');
  const [sort, setSort] = useState('newest');
  const [service, setService] = useState('');
  const [search, setSearch] = useState('');
  const [draftService, setDraftService] = useState('');
  const [draftSearch, setDraftSearch] = useState('');
  const [page, setPage] = useState(1);
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    document.title = 'Incidents · IncidentDesk';
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');
    fetchIncidents({ status, severity, service, search, sort, page })
      .then((data) => {
        if (cancelled) return;
        setResult(data);
        setLoading(false);
      })
      .catch((err) => {
        if (cancelled) return;
        setResult(null);
        setError(getErrorMessage(err));
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [status, severity, service, search, sort, page, attempt]);

  function onSearchSubmit(event) {
    event.preventDefault();
    setService(draftService.trim());
    setSearch(draftSearch.trim());
    setPage(1);
  }

  function clearFilters() {
    setStatus('');
    setSeverity('');
    setSort('newest');
    setService('');
    setSearch('');
    setDraftService('');
    setDraftSearch('');
    setPage(1);
  }

  const filtersActive = Boolean(status || severity || service || search || sort !== 'newest');
  const start = result && result.total > 0 ? (result.page - 1) * result.limit + 1 : 0;
  const end = result ? Math.min(result.page * result.limit, result.total) : 0;

  return (
    <section>
      <header className="page-header">
        <div>
          <h1>Incidents</h1>
          <p>Filter the queue, then open an incident to update it.</p>
        </div>
        <Link className="btn" to="/incidents/new">Report incident</Link>
      </header>

      <form className="filters" onSubmit={onSearchSubmit}>
        <label>
          Status
          <select
            value={status}
            onChange={(event) => {
              setStatus(event.target.value);
              setPage(1);
            }}
          >
            <option value="">All</option>
            {STATUSES.map((item) => (
              <option key={item} value={item}>{STATUS_LABEL[item]}</option>
            ))}
          </select>
        </label>
        <label>
          Severity
          <select
            value={severity}
            onChange={(event) => {
              setSeverity(event.target.value);
              setPage(1);
            }}
          >
            <option value="">All</option>
            {SEVERITIES.map((item) => (
              <option key={item} value={item}>{SEVERITY_LABEL[item]}</option>
            ))}
          </select>
        </label>
        <label>
          Sort
          <select
            value={sort}
            onChange={(event) => {
              setSort(event.target.value);
              setPage(1);
            }}
          >
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
            <option value="severity">Severity</option>
          </select>
        </label>
        <label>
          Service
          <input
            value={draftService}
            onChange={(event) => setDraftService(event.target.value)}
            placeholder="payments-api"
          />
        </label>
        <label className="filter-search">
          Search
          <input
            value={draftSearch}
            onChange={(event) => setDraftSearch(event.target.value)}
            placeholder="Title or description"
          />
        </label>
        <div className="filter-actions">
          <button type="submit" className="btn">Apply</button>
          <button type="button" className="btn btn-ghost" onClick={clearFilters}>Clear</button>
        </div>
        <p className="hint filter-hint">Service must match exactly. Search checks the title and description and ignores capitals.</p>
      </form>

      {loading ? <p className="status-line">Loading incidents…</p> : null}
      {error ? (
        <div className="banner banner-error" role="alert">
          <p>{error}</p>
          <button type="button" className="btn btn-ghost" onClick={() => setAttempt((current) => current + 1)}>
            Try again
          </button>
        </div>
      ) : null}

      {result && result.total === 0 ? (
        <p className="empty">
          {filtersActive ? 'No incidents match these filters.' : 'No incidents yet.'}
        </p>
      ) : null}

      {result && result.data.length > 0 ? (
        <>
          <p className="status-line">Showing {start}–{end} of {result.total}</p>
          <div className="incident-list">
            {result.data.map((item) => (
              <Link key={item._id} to={`/incidents/${item._id}`} className="incident-row">
                <span className="incident-id">{item.incidentId}</span>
                <span className="incident-main">
                  <span className="incident-title">{item.title}</span>
                  <span className="incident-meta">
                    {item.service}
                    {' · '}
                    {item.assignee || 'Unassigned'}
                    {' · '}
                    {formatDate(item.createdAt)}
                  </span>
                </span>
                <span className="incident-badges">
                  <Badge value={item.severity} />
                  <Badge value={item.status} />
                </span>
              </Link>
            ))}
          </div>
          {result.totalPages > 1 ? (
            <div className="pager">
              <button type="button" className="btn btn-ghost" disabled={page <= 1 || loading} onClick={() => setPage((current) => current - 1)}>
                Previous
              </button>
              <span>Page {result.page} of {result.totalPages}</span>
              <button
                type="button"
                className="btn btn-ghost"
                disabled={page >= result.totalPages || loading}
                onClick={() => setPage((current) => current + 1)}
              >
                Next
              </button>
            </div>
          ) : null}
        </>
      ) : null}
    </section>
  );
}
