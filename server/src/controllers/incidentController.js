const Incident = require('../models/Incident');
const nextIncidentId = require('../utils/incidentId');
const escapeRegex = require('../utils/escapeRegex');
const { canTransition, getNextStatuses } = require('../utils/statusTransitions');
const { SEVERITIES, STATUSES } = require('../utils/constants');

function sendNotFound(res) {
  return res.status(404).json({
    message: 'Incident not found',
    errors: []
  });
}

function fillCounts(keys, groups) {
  const counts = {};
  keys.forEach((key) => {
    counts[key] = 0;
  });
  groups.forEach((group) => {
    counts[group._id] = group.count;
  });
  return counts;
}

function buildFilter({ status, severity, service, search }) {
  const filter = {};
  if (status) filter.status = status;
  if (severity) filter.severity = severity;
  if (service) filter.service = service;
  if (search) {
    const pattern = escapeRegex(search);
    filter.$or = [
      { title: { $regex: pattern, $options: 'i' } },
      { description: { $regex: pattern, $options: 'i' } }
    ];
  }
  return filter;
}

async function createIncident(req, res, next) {
  try {
    const incidentId = await nextIncidentId();
    const incident = await Incident.create({
      incidentId,
      title: req.body.title,
      description: req.body.description,
      service: req.body.service,
      severity: req.body.severity,
      status: 'open',
      reporter: req.body.reporter,
      assignee: req.body.assignee,
      resolvedAt: null,
      updates: [
        {
          type: 'comment',
          author: req.body.reporter,
          message: 'Incident reported.',
          createdAt: new Date()
        }
      ]
    });
    res.status(201).json(incident);
  } catch (err) {
    next(err);
  }
}

async function listIncidents(req, res, next) {
  try {
    const { status, severity, service, search, sort, page, limit } = req.query;
    const filter = buildFilter({ status, severity, service, search });
    const skip = (page - 1) * limit;
    const total = await Incident.countDocuments(filter);

    let data;
    if (sort === 'severity') {
      data = await Incident.aggregate([
        { $match: filter },
        {
          $addFields: {
            severityRank: {
              $switch: {
                branches: [
                  { case: { $eq: ['$severity', 'critical'] }, then: 4 },
                  { case: { $eq: ['$severity', 'high'] }, then: 3 },
                  { case: { $eq: ['$severity', 'medium'] }, then: 2 },
                  { case: { $eq: ['$severity', 'low'] }, then: 1 }
                ],
                default: 0
              }
            }
          }
        },
        { $sort: { severityRank: -1, createdAt: -1 } },
        { $skip: skip },
        { $limit: limit },
        { $project: { severityRank: 0 } }
      ]);
    } else {
      const direction = sort === 'oldest' ? 1 : -1;
      data = await Incident.find(filter).sort({ createdAt: direction }).skip(skip).limit(limit).lean();
    }

    res.json({
      data,
      page,
      limit,
      total,
      totalPages: total === 0 ? 0 : Math.ceil(total / limit)
    });
  } catch (err) {
    next(err);
  }
}

async function getStats(req, res, next) {
  try {
    const [total, openCritical, statusGroups, severityGroups, mttr] = await Promise.all([
      Incident.countDocuments(),
      Incident.countDocuments({ status: 'open', severity: 'critical' }),
      Incident.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
      Incident.aggregate([{ $group: { _id: '$severity', count: { $sum: 1 } } }]),
      Incident.aggregate([
        { $match: { status: 'resolved', resolvedAt: { $ne: null } } },
        {
          $group: {
            _id: null,
            avgMs: { $avg: { $subtract: ['$resolvedAt', '$createdAt'] } }
          }
        }
      ])
    ]);

    let meanTimeToResolveHours = null;
    if (mttr.length > 0 && mttr[0].avgMs != null) {
      meanTimeToResolveHours = Math.round((mttr[0].avgMs / 3600000) * 100) / 100;
    }

    res.json({
      total,
      byStatus: fillCounts(STATUSES, statusGroups),
      bySeverity: fillCounts(SEVERITIES, severityGroups),
      openCritical,
      meanTimeToResolveHours
    });
  } catch (err) {
    next(err);
  }
}

async function getIncident(req, res, next) {
  try {
    const incident = await Incident.findById(req.params.id).lean();
    if (!incident) {
      sendNotFound(res);
      return;
    }
    res.json(incident);
  } catch (err) {
    next(err);
  }
}

async function updateIncident(req, res, next) {
  try {
    const incident = await Incident.findById(req.params.id);
    if (!incident) {
      sendNotFound(res);
      return;
    }

    incident.title = req.body.title;
    incident.description = req.body.description;
    incident.service = req.body.service;
    incident.severity = req.body.severity;
    incident.assignee = req.body.assignee;
    await incident.save();
    res.json(incident);
  } catch (err) {
    next(err);
  }
}

async function updateStatus(req, res, next) {
  try {
    const incident = await Incident.findById(req.params.id);
    if (!incident) {
      sendNotFound(res);
      return;
    }

    const fromStatus = incident.status;
    const toStatus = req.body.status;
    if (!canTransition(fromStatus, toStatus)) {
      const allowed = getNextStatuses(fromStatus);
      res.status(400).json({
        message: `Cannot change status from ${fromStatus} to ${toStatus}`,
        errors: [
          {
            field: 'status',
            message: allowed.length
              ? `Status can only move to ${allowed.join(' or ')}`
              : 'This status cannot be changed'
          }
        ]
      });
      return;
    }

    const message = req.body.message
      ? req.body.message
      : `Status changed from ${fromStatus} to ${toStatus}`;

    incident.updates.push({
      type: 'status_change',
      author: req.body.author,
      message,
      fromStatus,
      toStatus,
      createdAt: new Date()
    });
    incident.status = toStatus;

    if (toStatus === 'resolved') {
      incident.resolvedAt = new Date();
    } else if (fromStatus === 'resolved') {
      incident.resolvedAt = null;
    }

    await incident.save();
    res.json(incident);
  } catch (err) {
    next(err);
  }
}

async function addUpdate(req, res, next) {
  try {
    const incident = await Incident.findById(req.params.id);
    if (!incident) {
      sendNotFound(res);
      return;
    }

    incident.updates.push({
      type: 'comment',
      author: req.body.author,
      message: req.body.message,
      createdAt: new Date()
    });
    await incident.save();
    res.json(incident);
  } catch (err) {
    next(err);
  }
}

async function deleteIncident(req, res, next) {
  try {
    const incident = await Incident.findByIdAndDelete(req.params.id);
    if (!incident) {
      sendNotFound(res);
      return;
    }
    res.json({ message: 'Incident deleted' });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  createIncident,
  listIncidents,
  getStats,
  getIncident,
  updateIncident,
  updateStatus,
  addUpdate,
  deleteIncident
};
