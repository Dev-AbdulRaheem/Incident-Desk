const { z } = require('zod');
const { SEVERITIES, STATUSES } = require('../utils/constants');

const severityField = z.enum(SEVERITIES, {
  errorMap: () => ({ message: 'Severity must be low, medium, high, or critical' })
});

const statusField = z.enum(STATUSES, {
  errorMap: () => ({ message: 'Status must be open, investigating, or resolved' })
});

const titleField = z
  .string({ required_error: 'Title is required' })
  .trim()
  .min(3, 'Title must be 3–100 characters')
  .max(100, 'Title must be 3–100 characters');

const descriptionField = z
  .string({ required_error: 'Description is required' })
  .trim()
  .min(1, 'Description is required')
  .max(2000, 'Description must be 2000 characters or fewer');

const serviceField = z
  .string({ required_error: 'Service is required' })
  .trim()
  .min(1, 'Service is required')
  .max(80, 'Service must be 80 characters or fewer');

const reporterField = z
  .string({ required_error: 'Reporter is required' })
  .trim()
  .min(1, 'Reporter is required')
  .max(100, 'Reporter must be 100 characters or fewer');

const assigneeField = z
  .string()
  .trim()
  .max(100, 'Assignee must be 100 characters or fewer')
  .optional()
  .default('');

const authorField = z
  .string({ required_error: 'Author is required' })
  .trim()
  .min(1, 'Author is required')
  .max(100, 'Author must be 100 characters or fewer');

const createSchema = z.object({
  title: titleField,
  description: descriptionField,
  service: serviceField,
  severity: severityField,
  reporter: reporterField,
  assignee: assigneeField
});

const updateSchema = z.object({
  title: titleField,
  description: descriptionField,
  service: serviceField,
  severity: severityField,
  assignee: assigneeField
});

const statusSchema = z.object({
  status: statusField,
  author: authorField,
  message: z
    .string()
    .trim()
    .max(1000, 'Message must be 1000 characters or fewer')
    .optional()
});

const commentSchema = z.object({
  author: authorField,
  message: z
    .string({ required_error: 'Message is required' })
    .trim()
    .min(1, 'Message is required')
    .max(1000, 'Message must be 1000 characters or fewer')
});

const idParamSchema = z.object({
  id: z.string().regex(/^[a-fA-F0-9]{24}$/, 'Invalid id')
});

const listQuerySchema = z.object({
  status: statusField.optional(),
  severity: severityField.optional(),
  service: z.string().trim().min(1).max(80).optional(),
  search: z.string().trim().max(100).optional(),
  sort: z
    .enum(['newest', 'oldest', 'severity'], {
      errorMap: () => ({ message: 'Sort must be newest, oldest, or severity' })
    })
    .default('newest'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10)
});

module.exports = {
  createSchema,
  updateSchema,
  statusSchema,
  commentSchema,
  idParamSchema,
  listQuerySchema
};
