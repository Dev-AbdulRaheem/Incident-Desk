import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { createIncident } from '../api/incidents';
import { getErrorMessage, getFieldErrors } from '../api/client';
import Field from '../components/Field';
import { SEVERITIES, SEVERITY_LABEL } from '../utils/constants';
import { validateIncidentFields } from '../utils/validateIncident';

const EMPTY = {
  title: '',
  description: '',
  service: '',
  severity: '',
  reporter: '',
  assignee: ''
};

export default function NewIncident() {
  const navigate = useNavigate();
  const [form, setForm] = useState(EMPTY);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    document.title = 'Report incident · IncidentDesk';
  }, []);

  function setField(name, value) {
    setForm((current) => ({ ...current, [name]: value }));
  }

  async function onSubmit(event) {
    event.preventDefault();
    setFormError('');
    const localErrors = validateIncidentFields(form, { requireReporter: true });
    setFieldErrors(localErrors);
    if (Object.keys(localErrors).length > 0) return;

    setSaving(true);
    try {
      const created = await createIncident({
        title: form.title.trim(),
        description: form.description.trim(),
        service: form.service.trim(),
        severity: form.severity,
        reporter: form.reporter.trim(),
        assignee: form.assignee.trim()
      });
      navigate(`/incidents/${created._id}`);
    } catch (err) {
      setFormError(getErrorMessage(err));
      setFieldErrors(getFieldErrors(err));
      setSaving(false);
    }
  }

  return (
    <section className="page narrow">
      <header className="page-header">
        <div>
          <h1>Report an incident</h1>
          <p className="page-subtitle">New incidents start as open. You can move the status from the detail page.</p>
        </div>
      </header>

      {formError ? <p className="banner banner-error" role="alert">{formError}</p> : null}

      <form className="panel form-grid" noValidate onSubmit={onSubmit}>
        <Field label="Title" htmlFor="title" error={fieldErrors.title} hint="3–100 characters">
          <input
            id="title"
            value={form.title}
            onChange={(event) => setField('title', event.target.value)}
            maxLength={100}
            placeholder="Visa charges failing at checkout"
          />
        </Field>
        <Field label="Description" htmlFor="description" error={fieldErrors.description}>
          <textarea
            id="description"
            rows={6}
            value={form.description}
            onChange={(event) => setField('description', event.target.value)}
            maxLength={2000}
            placeholder="What happened, who is affected, and what you have tried."
          />
        </Field>
        <Field label="Service" htmlFor="service" error={fieldErrors.service} hint="The system that is failing, for example payments-api">
          <input
            id="service"
            value={form.service}
            onChange={(event) => setField('service', event.target.value)}
            maxLength={80}
            placeholder="payments-api"
          />
        </Field>
        <Field label="Severity" htmlFor="severity" error={fieldErrors.severity}>
          <select
            id="severity"
            value={form.severity}
            onChange={(event) => setField('severity', event.target.value)}
          >
            <option value="">Choose severity</option>
            {SEVERITIES.map((item) => (
              <option key={item} value={item}>{SEVERITY_LABEL[item]}</option>
            ))}
          </select>
        </Field>
        <Field label="Reporter" htmlFor="reporter" error={fieldErrors.reporter}>
          <input
            id="reporter"
            value={form.reporter}
            onChange={(event) => setField('reporter', event.target.value)}
            maxLength={100}
            placeholder="Your name"
          />
        </Field>
        <Field label="Assignee" htmlFor="assignee" error={fieldErrors.assignee} hint="Optional">
          <input
            id="assignee"
            value={form.assignee}
            onChange={(event) => setField('assignee', event.target.value)}
            maxLength={100}
            placeholder="Who is looking at this"
          />
        </Field>
        <div className="form-actions">
          <button type="submit" className="btn" disabled={saving}>
            {saving ? 'Saving…' : 'Create incident'}
          </button>
        </div>
      </form>
    </section>
  );
}
