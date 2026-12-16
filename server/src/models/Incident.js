const mongoose = require('mongoose');
const { SEVERITIES, STATUSES } = require('../utils/constants');

const updateSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ['comment', 'status_change'],
      required: true
    },
    author: { type: String, required: true, trim: true, maxlength: 100 },
    message: { type: String, trim: true, maxlength: 1000, default: '' },
    fromStatus: { type: String, enum: STATUSES },
    toStatus: { type: String, enum: STATUSES },
    createdAt: { type: Date, default: Date.now }
  },
  { _id: true }
);

const incidentSchema = new mongoose.Schema(
  {
    incidentId: { type: String, required: true, unique: true },
    title: { type: String, required: true, trim: true, minlength: 3, maxlength: 100 },
    description: { type: String, required: true, trim: true, maxlength: 2000 },
    service: { type: String, required: true, trim: true, maxlength: 80 },
    severity: { type: String, enum: SEVERITIES, required: true },
    status: { type: String, enum: STATUSES, default: 'open' },
    reporter: { type: String, required: true, trim: true, maxlength: 100 },
    assignee: { type: String, trim: true, maxlength: 100, default: '' },
    updates: { type: [updateSchema], default: [] },
    resolvedAt: { type: Date, default: null }
  },
  { timestamps: true, versionKey: false }
);

incidentSchema.index({ status: 1 });
incidentSchema.index({ severity: 1 });
incidentSchema.index({ service: 1 });

module.exports = mongoose.model('Incident', incidentSchema);
