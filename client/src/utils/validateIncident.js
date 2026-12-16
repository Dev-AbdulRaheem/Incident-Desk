import { SEVERITIES } from './constants';

export function validateIncidentFields(fields, options) {
  const errors = {};
  const title = fields.title.trim();
  const description = fields.description.trim();
  const service = fields.service.trim();
  const assignee = (fields.assignee || '').trim();

  if (title.length < 3 || title.length > 100) {
    errors.title = 'Title must be 3–100 characters';
  }
  if (!description) {
    errors.description = 'Description is required';
  } else if (description.length > 2000) {
    errors.description = 'Description must be 2000 characters or fewer';
  }
  if (!service) {
    errors.service = 'Service is required';
  } else if (service.length > 80) {
    errors.service = 'Service must be 80 characters or fewer';
  }
  if (!SEVERITIES.includes(fields.severity)) {
    errors.severity = 'Choose a severity';
  }
  if (options.requireReporter && !fields.reporter.trim()) {
    errors.reporter = 'Reporter is required';
  } else if (fields.reporter && fields.reporter.trim().length > 100) {
    errors.reporter = 'Reporter must be 100 characters or fewer';
  }
  if (assignee.length > 100) {
    errors.assignee = 'Assignee must be 100 characters or fewer';
  }

  return errors;
}
