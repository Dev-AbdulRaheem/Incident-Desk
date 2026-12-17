import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { fetchIncidents } from '../api/incidents';
import { getErrorMessage } from '../api/client';
import Badge from '../components/Badge';
import { SEVERITIES, STATUSES, SEVERITY_LABEL, STATUS_LABEL } from '../utils/constants';
import { formatDate } from '../utils/format';

const searchIcon = (
  <svg viewBox="0 0 16 16" fill="none" aria-hidden="true" focusable="false">
    <circle cx="7" cy="7" r="4.5" stroke="currentColor" strokeWidth="1.4" />
    <path d="m10.6 10.6 3 3" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
  </svg>
);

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
    <section className="page">
      <header className="page-header">
        <div>
          <h1>Incidents</h1>
          <p className="page-subtitle">Filter the queue, then open an incident to update it.</p>
        </div>
        <div className="page-header-actions">
          <Link className="btn" to="/incidents/new">Report incident</Link>
        </div>
      </header>

      <form className="toolbar" role="search" onSubmit={onSearchSubmit}>
        <div className="toolbar-field toolbar-search">
          <label className="sr-only" htmlFor="filter-search">Search incidents</label>
          <span className="toolbar-icon" aria-hidden="true">{searchIcon}</span>
          <input
            id="filter-search"
            value={draftSearch}
            onChange={(event) => setDraftSearch(event.target.value)}
            placeholder="Search title or description"
          />
        </div>
        <div className="toolbar-field">
          <label className="sr-only" htmlFor="filter-status">Status</label>
          <select
            id="filter-status"
            value={status}
            onChange={(event) => {
              setStatus(event.target.value);
              setPage(1);
            }}
          >
            <option value="">All statuses</option>
            {STATUSES.map((item) => (
              <option key={item} value={item}>{STATUS_LABEL[item]}</option>
            ))}
          </select>
        </div>
        <div className="toolbar-field">
          <label className="sr-only" htmlFor="filter-severity">Severity</label>
          <select
            id="filter-severity"
            value={severity}
            onChange={(event) => {
              setSeverity(event.target.value);
              setPage(1);
            }}
          >
            <option value="">All severities</option>
            {SEVERITIES.map((item) => (
              <option key={item} value={item}>{SEVERITY_LABEL[item]}</option>
            ))}
          </select>
        </div>
        <div className="toolbar-field">
          <label className="sr-only" htmlFor="filter-sort">Sort</label>
          <select
            id="filter-sort"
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
        </div>
        <div className="toolbar-field">
          <label className="sr-only" htmlFor="filter-service">Service</label>
          <input
            id="filter-service"
            value={draftService}
            onChange={(event) => setDraftService(event.target.value)}
            placeholder="Service"
          />
        </div>
        <div className="toolbar-actions">
          <button type="submit" className="btn">Apply</button>
          <button type="button" className="btn btn-ghost" onClick={clearFilters}>Clear</button>
        </div>
        <p className="toolbar-hint">
          Service must match exactly. Search checks the title and description and ignores capitals.
        </p>
      </form>

      {loading ? (
        <div>
          {Array.from({ length: 6 }).map((_, index) => (
            <div key={index} className="skeleton skeleton-row" />
          ))}
        </div>
      ) : null}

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
          <div className="table-wrap">
            <table className="table incidents-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Title</th>
                  <th>Service</th>
                  <th>Severity</th>
                  <th>Status</th>
                  <th>Assignee</th>
                  <th>Updated</th>
                </tr>
              </thead>
              <tbody>
                {result.data.map((item) => (
                  <tr key={item._id}>
                    <td className="cell-id" data-label="ID">
                      <Link to={`/incidents/${item._id}`}>{item.incidentId}</Link>
                    </td>
                    <td className="cell-title" data-label="Title">
                      <Link to={`/incidents/${item._id}`}>{item.title}</Link>
                    </td>
                    <td className="cell-muted" data-label="Service">{item.service}</td>
                    <td data-label="Severity"><Badge value={item.severity} /></td>
                    <td data-label="Status"><Badge value={item.status} /></td>
                    <td className="cell-muted" data-label="Assignee">{item.assignee || 'Unassigned'}</td>
                    <td className="cell-muted" data-label="Updated">
                      {formatDate(item.updatedAt || item.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {result.totalPages > 1 ? (
            <div className="pager">
              <button
                type="button"
                className="btn btn-ghost"
                disabled={page <= 1 || loading}
                onClick={() => setPage((current) => current - 1)}
              >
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
