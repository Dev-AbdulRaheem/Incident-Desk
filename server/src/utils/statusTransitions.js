const NEXT_STATUS = {
  open: ['investigating'],
  investigating: ['resolved'],
  resolved: ['open']
};

function getNextStatuses(current) {
  const next = NEXT_STATUS[current];
  if (!next) return [];
  return next.slice();
}

function canTransition(fromStatus, toStatus) {
  return getNextStatuses(fromStatus).includes(toStatus);
}

module.exports = {
  NEXT_STATUS,
  getNextStatuses,
  canTransition
};
