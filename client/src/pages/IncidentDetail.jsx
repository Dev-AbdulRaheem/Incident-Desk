import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { addIncidentUpdate, deleteIncident, fetchIncident, updateIncident, updateIncidentStatus } from '../api/incidents';
import { getErrorMessage, getFieldErrors } from '../api/client';
import Badge from '../components/Badge';
import Field from '../components/Field';
import { NEXT_STATUS, SEVERITIES, SEVERITY_LABEL, STATUS_ACTION, STATUS_LABEL } from '../utils/constants';
import { formatDate } from '../utils/format';
import { validateIncidentFields } from '../utils/validateIncident';

function toForm(incident) {
  return {
    title: incident.title,
    description: incident.description,
    service: incident.service,
    severity: incident.severity,
    assignee: incident.assignee || ''
  };
}

export default function IncidentDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [incident, setIncident] = useState(null);
  const [form, setForm] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [author, setAuthor] = useState('');
  const [statusMessage, setStatusMessage] = useState('');
  const [comment, setComment] = useState('');
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');
    setIncident(null);
    fetchIncident(id)
      .then((data) => {
        if (cancelled) return;
        setIncident(data);
        setForm(toForm(data));
        document.title = `${data.incidentId} · IncidentDesk`;
        setLoading(false);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(getErrorMessage(err));
        document.title = 'Incident · IncidentDesk';
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [id]);

  function setField(name, value) {
    setForm((current) => ({ ...current, [name]: value }));
  }

  async function onSave(event) {
    event.preventDefault();
    setActionError('');
    setNotice('');
    const localErrors = validateIncidentFields(
      { ...form, reporter: incident.reporter },
      { requireReporter: false }
    );
    setFieldErrors(localErrors);
    if (Object.keys(localErrors).length > 0) return;

    setBusy(true);
    try {
      const updated = await updateIncident(id, {
        title: form.title.trim(),
        description: form.description.trim(),
        service: form.service.trim(),
        severity: form.severity,
        assignee: form.assignee.trim()
      });
      setIncident(updated);
      setForm(toForm(updated));
      setNotice('Details saved.');
    } catch (err) {
      setActionError(getErrorMessage(err));
      setFieldErrors(getFieldErrors(err));
    } finally {
      setBusy(false);
    }
  }

  async function onStatus(nextStatus) {
    setActionError('');
    setNotice('');
    if (!author.trim()) {
      setActionError('Enter your name before changing status.');
      return;
    }
    setBusy(true);
    try {
      const updated = await updateIncidentStatus(id, {
        status: nextStatus,
        author: author.trim(),
        message: statusMessage.trim() || undefined
      });
      setIncident(updated);
      setStatusMessage('');
      setNotice('Status updated.');
    } catch (err) {
      setActionError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  async function onComment(event) {
    event.preventDefault();
    setActionError('');
    setNotice('');
    if (!author.trim()) {
      setActionError('Enter your name before adding a comment.');
      return;
    }
    if (!comment.trim()) {
      setActionError('Write a comment before submitting.');
      return;
    }
    setBusy(true);
    try {
      const updated = await addIncidentUpdate(id, {
        author: author.trim(),
        message: comment.trim()
      });
      setIncident(updated);
      setComment('');
      setNotice('Comment added.');
    } catch (err) {
      setActionError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  async function onDelete() {
    setActionError('');
    setBusy(true);
    try {
      await deleteIncident(id);
      navigate('/incidents');
    } catch (err) {
      setActionError(getErrorMessage(err));
      setBusy(false);
    }
  }

  if (loading) {
    return (
      <section className="page">
        <div className="skeleton skeleton-tag" />
        <div className="skeleton skeleton-title" />
        <div className="detail">
          <div className="detail-main">
            <div className="skeleton skeleton-block" />
            <div className="skeleton skeleton-block" />
          </div>
          <div className="detail-side">
            <div className="skeleton skeleton-block" />
          </div>
        </div>
      </section>
    );
  }

  if (error || !incident || !form) {
    return (
      <section className="page">
        <section className="panel">
          <h2>Incident unavailable</h2>
          <p className="banner banner-error" role="alert" style={{ marginTop: 12 }}>
            {error || 'Incident not found'}
          </p>
          <p className="panel-footer">
            <Link to="/incidents">Back to incidents</Link>
          </p>
        </section>
      </section>
    );
  }

  const nextStatuses = NEXT_STATUS[incident.status] || [];

  return (
    <section className="page">
      <p className="crumb">
        <Link to="/incidents">Incidents</Link>
      </p>

      <header className="page-header">
        <div>
          <span className="cell-id">{incident.incidentId}</span>
          <h1 className="detail-title">{incident.title}</h1>
          <div className="incident-badges detail-badges">
            <Badge value={incident.severity} />
            <Badge value={incident.status} />
          </div>
        </div>
      </header>

      {notice ? <p className="banner banner-ok" role="status">{notice}</p> : null}
      {actionError ? <p className="banner banner-error" role="alert">{actionError}</p> : null}

      <div className="detail">
        <div className="detail-main">
          <section className="panel">
            <h2>Description</h2>
            <p className="prose detail-prose">{incident.description}</p>
          </section>

          <form className="panel form-grid" noValidate onSubmit={onSave}>
            <h2>Edit details</h2>
            <Field label="Title" htmlFor="edit-title" error={fieldErrors.title}>
              <input id="edit-title" value={form.title} onChange={(event) => setField('title', event.target.value)} maxLength={100} />
            </Field>
            <Field label="Description" htmlFor="edit-description" error={fieldErrors.description}>
              <textarea
                id="edit-description"
                rows={5}
                value={form.description}
                onChange={(event) => setField('description', event.target.value)}
                maxLength={2000}
              />
            </Field>
            <Field label="Service" htmlFor="edit-service" error={fieldErrors.service}>
              <input id="edit-service" value={form.service} onChange={(event) => setField('service', event.target.value)} maxLength={80} />
            </Field>
            <Field label="Severity" htmlFor="edit-severity" error={fieldErrors.severity}>
              <select id="edit-severity" value={form.severity} onChange={(event) => setField('severity', event.target.value)}>
                {SEVERITIES.map((item) => (
                  <option key={item} value={item}>{SEVERITY_LABEL[item]}</option>
                ))}
              </select>
            </Field>
            <Field label="Assignee" htmlFor="edit-assignee" error={fieldErrors.assignee} hint="Leave blank to mark this unassigned">
              <input id="edit-assignee" value={form.assignee} onChange={(event) => setField('assignee', event.target.value)} maxLength={100} />
            </Field>
            <div className="form-actions">
              <button type="submit" className="btn" disabled={busy}>Save details</button>
            </div>
          </form>

          <section className="panel">
            <h2>Timeline</h2>
            {incident.updates.length === 0 ? <p className="empty">No updates yet.</p> : (
              <ol className="timeline">
                {incident.updates.map((item) => (
                  <li
                    key={item._id}
                    className={
                      item.type === 'status_change'
                        ? 'timeline-item timeline-item--status'
                        : 'timeline-item timeline-item--comment'
                    }
                  >
                    <p className="timeline-kicker">
                      {item.type === 'status_change' ? 'Status change' : 'Comment'}
                      {' · '}
                      {item.author}
                      {' · '}
                      {formatDate(item.createdAt)}
                    </p>
                    {item.type === 'status_change' ? (
                      <p className="timeline-change">
                        {STATUS_LABEL[item.fromStatus] || item.fromStatus}
                        {' → '}
                        {STATUS_LABEL[item.toStatus] || item.toStatus}
                      </p>
                    ) : null}
                    {item.message ? <p className="timeline-message">{item.message}</p> : null}
                  </li>
                ))}
              </ol>
            )}

            <form className="comment-form" noValidate onSubmit={onComment}>
              <Field label="Add a comment" htmlFor="comment">
                <textarea
                  id="comment"
                  rows={3}
                  value={comment}
                  onChange={(event) => setComment(event.target.value)}
                  maxLength={1000}
                  placeholder="What did you find?"
                />
              </Field>
              <div className="form-actions">
                <button type="submit" className="btn" disabled={busy}>Add comment</button>
              </div>
            </form>
          </section>
        </div>

        <aside className="detail-side">
          <section className="panel">
            <h2>Properties</h2>
            <dl className="props-list">
              <div className="props-row">
                <dt>Status</dt>
                <dd><Badge value={incident.status} /></dd>
              </div>
              <div className="props-row">
                <dt>Severity</dt>
                <dd><Badge value={incident.severity} /></dd>
              </div>
              <div className="props-row">
                <dt>Service</dt>
                <dd>{incident.service}</dd>
              </div>
              <div className="props-row">
                <dt>Reporter</dt>
                <dd>{incident.reporter}</dd>
              </div>
              <div className="props-row">
                <dt>Assignee</dt>
                <dd>{incident.assignee || 'Unassigned'}</dd>
              </div>
              <div className="props-row">
                <dt>Opened</dt>
                <dd>{formatDate(incident.createdAt)}</dd>
              </div>
              <div className="props-row">
                <dt>Resolved</dt>
                <dd>{formatDate(incident.resolvedAt)}</dd>
              </div>
              <div className="props-row">
                <dt>Updated</dt>
                <dd>{formatDate(incident.updatedAt)}</dd>
              </div>
            </dl>
          </section>

          <section className="panel">
            <h2>Update status</h2>
            <p className="hint">
              Only the next legal step is shown. The server checks the same rule.
            </p>
            <div className="form-grid">
              <Field label="Your name" htmlFor="author">
                <input id="author" value={author} onChange={(event) => setAuthor(event.target.value)} maxLength={100} />
              </Field>
              <Field label="Note" htmlFor="status-message" hint="Optional. Saved on the timeline with the status change.">
                <input
                  id="status-message"
                  value={statusMessage}
                  onChange={(event) => setStatusMessage(event.target.value)}
                  maxLength={1000}
                />
              </Field>
              <div className="button-row">
                {nextStatuses.map((status) => (
                  <button key={status} type="button" className="btn" disabled={busy} onClick={() => onStatus(status)}>
                    {STATUS_ACTION[status] || STATUS_LABEL[status]}
                  </button>
                ))}
              </div>
            </div>
          </section>

          <section className="panel danger-zone">
            <h2>Delete incident</h2>
            <p>Removes this incident and its timeline. This cannot be undone.</p>
            {confirmingDelete ? (
              <div className="confirm">
                <p>Delete {incident.incidentId}?</p>
                <div className="button-row">
                  <button type="button" className="btn btn-danger" disabled={busy} onClick={onDelete}>Delete</button>
                  <button type="button" className="btn btn-ghost" disabled={busy} onClick={() => setConfirmingDelete(false)}>Cancel</button>
                </div>
              </div>
            ) : (
              <div className="button-row">
                <button type="button" className="btn btn-danger" onClick={() => setConfirmingDelete(true)}>Delete incident</button>
              </div>
            )}
          </section>
        </aside>
      </div>
    </section>
  );
}
