export const SEVERITIES = ['low', 'medium', 'high', 'critical'];
export const STATUSES = ['open', 'investigating', 'resolved'];

export const SEVERITY_LABEL = {
  low: 'Low',
  medium: 'Medium',
  high: 'High',
  critical: 'Critical'
};

export const STATUS_LABEL = {
  open: 'Open',
  investigating: 'Investigating',
  resolved: 'Resolved'
};

// Same map as server/src/utils/statusTransitions.js.
// Buttons use this list; the server still rejects anything else.
export const NEXT_STATUS = {
  open: ['investigating'],
  investigating: ['resolved'],
  resolved: ['open']
};

export const STATUS_ACTION = {
  investigating: 'Start investigating',
  resolved: 'Mark resolved',
  open: 'Reopen'
};
