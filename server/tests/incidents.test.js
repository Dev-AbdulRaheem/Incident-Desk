const request = require('supertest');
const app = require('../app');
const { startTestDb, clearTestDb, stopTestDb } = require('./db');

function payload(overrides) {
  return {
    title: 'Checkout error on Visa',
    description: 'Customers see an error at payment.',
    service: 'payments-api',
    severity: 'high',
    reporter: 'Priya Shah',
    assignee: 'Alex Chen',
    ...overrides
  };
}

async function createIncident(overrides) {
  const res = await request(app).post('/api/incidents').send(payload(overrides));
  return res;
}

beforeAll(startTestDb);
afterEach(clearTestDb);
afterAll(stopTestDb);

describe('POST /api/incidents', () => {
  test('returns 400 when the body is invalid', async () => {
    const missing = await request(app).post('/api/incidents').send({});
    expect(missing.status).toBe(400);
    expect(missing.body.message).toBe('Validation failed');
    expect(missing.body.errors.length).toBeGreaterThan(0);
    expect(missing.body.errors.some((item) => item.field === 'title')).toBe(true);

    const shortTitle = await createIncident({ title: 'ab' });
    expect(shortTitle.status).toBe(400);
    expect(shortTitle.body.errors.some((item) => item.field === 'title')).toBe(true);
  });

  test('creates an open incident with the next INC id', async () => {
    const first = await createIncident();
    const second = await createIncident({ title: 'Search results are stale' });

    expect(first.status).toBe(201);
    expect(first.body.incidentId).toBe('INC-0001');
    expect(first.body.status).toBe('open');
    expect(first.body.updates).toHaveLength(1);
    expect(first.body.updates[0].message).toBe('Incident reported.');

    expect(second.status).toBe(201);
    expect(second.body.incidentId).toBe('INC-0002');
  });
});

describe('status changes', () => {
  test('returns 400 for an illegal transition and does not change the incident', async () => {
    const created = await createIncident();
    const res = await request(app)
      .patch(`/api/incidents/${created.body._id}/status`)
      .send({ status: 'resolved', author: 'Alex Chen' });

    expect(res.status).toBe(400);
    expect(res.body.message).toBe('Cannot change status from open to resolved');
    expect(res.body.errors[0].field).toBe('status');

    const fetched = await request(app).get(`/api/incidents/${created.body._id}`);
    expect(fetched.body.status).toBe('open');
    expect(fetched.body.updates).toHaveLength(1);
  });

  test('walks the legal lifecycle and records each change', async () => {
    const created = await createIncident();
    const id = created.body._id;

    const investigating = await request(app)
      .patch(`/api/incidents/${id}/status`)
      .send({ status: 'investigating', author: 'Alex Chen', message: 'Looking at the gateway logs.' });
    expect(investigating.status).toBe(200);
    expect(investigating.body.status).toBe('investigating');
    expect(investigating.body.updates).toHaveLength(2);
    expect(investigating.body.updates[1].type).toBe('status_change');
    expect(investigating.body.updates[1].fromStatus).toBe('open');
    expect(investigating.body.updates[1].toStatus).toBe('investigating');

    const resolved = await request(app)
      .patch(`/api/incidents/${id}/status`)
      .send({ status: 'resolved', author: 'Alex Chen' });
    expect(resolved.status).toBe(200);
    expect(resolved.body.status).toBe('resolved');
    expect(resolved.body.resolvedAt).toBeTruthy();

    const reopened = await request(app)
      .patch(`/api/incidents/${id}/status`)
      .send({ status: 'open', author: 'Priya Shah' });
    expect(reopened.status).toBe(200);
    expect(reopened.body.status).toBe('open');
    expect(reopened.body.resolvedAt).toBeNull();

    const skip = await request(app)
      .patch(`/api/incidents/${id}/status`)
      .send({ status: 'resolved', author: 'Priya Shah' });
    expect(skip.status).toBe(400);
  });

  test('PUT edits details and leaves status alone', async () => {
    const created = await createIncident();
    const id = created.body._id;
    await request(app)
      .patch(`/api/incidents/${id}/status`)
      .send({ status: 'investigating', author: 'Alex Chen' });

    const updated = await request(app).put(`/api/incidents/${id}`).send({
      title: 'Checkout error on Visa cards',
      description: 'Customers see an error at payment.',
      service: 'checkout-web',
      severity: 'critical',
      assignee: '',
      status: 'resolved'
    });

    expect(updated.status).toBe(200);
    expect(updated.body.title).toBe('Checkout error on Visa cards');
    expect(updated.body.service).toBe('checkout-web');
    expect(updated.body.severity).toBe('critical');
    expect(updated.body.assignee).toBe('');
    expect(updated.body.status).toBe('investigating');
  });
});

describe('PUT /api/incidents/:id', () => {
  test('updates the incident successfully', async () => {
    const created = await createIncident();
    const id = created.body._id;

    const res = await request(app).put(`/api/incidents/${id}`).send({
      title: 'New Title',
      description: 'New Description',
      service: 'checkout-web',
      severity: 'critical',
      assignee: 'Priya'
    });

    expect(res.status).toBe(200);
    expect(res.body.title).toBe('New Title');
    expect(res.body.description).toBe('New Description');
    expect(res.body.service).toBe('checkout-web');
    expect(res.body.severity).toBe('critical');
    expect(res.body.assignee).toBe('Priya');
    expect(res.body.status).toBe('open');

    // The change must be saved, not just echoed back
    const fetched = await request(app).get(`/api/incidents/${id}`);
    expect(fetched.body.title).toBe('New Title');
    expect(fetched.body.assignee).toBe('Priya');
  });

  test('returns 404 for an unknown id', async () => {
    const created = await createIncident();
    const res = await request(app).put(`/api/incidents/507f1f77bcf86cd799439011`).send({
      title: created.body.title,
      description: created.body.description,
      service: created.body.service,
      severity: created.body.severity,
      assignee: created.body.assignee
    });
    expect(res.status).toBe(404);
    expect(res.body.message).toBe('Incident not found');
    expect(res.body.errors).toEqual([]);
  });

  test('returns 400 for an empty title and leaves incident unchanged', async () => {
    const created = await createIncident();
    const id = created.body._id;

    const res = await request(app).put(`/api/incidents/${id}`).send({ title: '' });

    expect(res.status).toBe(400);
    expect(res.body.message).toBe('Validation failed');
    expect(res.body.errors.some((item) => item.field === 'title')).toBe(true);

    // Incident must remain unchanged
    const fetched = await request(app).get(`/api/incidents/${id}`);
    expect(fetched.body.title).toBe('Checkout error on Visa');
    expect(fetched.body.status).toBe('open');
  });
});

describe('GET /api/incidents', () => {
  test('filters by status, severity, service, and search', async () => {
    await createIncident({
      title: 'Visa charges failing',
      severity: 'critical',
      service: 'payments-api',
      description: 'A canarytoken phrase sits in this description.'
    });
    const second = await createIncident({
      title: 'Login is slow',
      severity: 'low',
      service: 'auth-service',
      description: 'Session writes are slow.'
    });
    await request(app)
      .patch(`/api/incidents/${second.body._id}/status`)
      .send({ status: 'investigating', author: 'Sam Okonkwo' });

    const byStatus = await request(app).get('/api/incidents').query({ status: 'open' });
    expect(byStatus.status).toBe(200);
    expect(byStatus.body.total).toBe(1);
    expect(byStatus.body.data).toHaveLength(1);
    expect(byStatus.body.data[0].status).toBe('open');
    expect(byStatus.body.page).toBe(1);
    expect(byStatus.body.limit).toBe(10);
    expect(byStatus.body.totalPages).toBe(1);

    const bySeverity = await request(app).get('/api/incidents').query({
      severity: 'low',
      service: 'auth-service'
    });
    expect(bySeverity.body.total).toBe(1);
    expect(bySeverity.body.data[0].service).toBe('auth-service');

    const bySearch = await request(app).get('/api/incidents').query({ search: 'CanaryToken' });
    expect(bySearch.body.total).toBe(1);
    expect(bySearch.body.data[0].title).toBe('Visa charges failing');
  });
});

describe('GET /api/incidents/:id', () => {
  test('returns 404 for an id that is not in the database', async () => {
    const res = await request(app).get('/api/incidents/507f1f77bcf86cd799439011');
    expect(res.status).toBe(404);
    expect(res.body).toEqual({ message: 'Incident not found', errors: [] });
  });

  test('returns 400 for a badly shaped id', async () => {
    const res = await request(app).get('/api/incidents/not-an-id');
    expect(res.status).toBe(400);
    expect(res.body.message).toBe('Validation failed');
    expect(res.body.errors[0].field).toBe('id');
  });
});

describe('GET /api/incidents/stats', () => {
  test('is not captured by the :id route', async () => {
    await createIncident({ severity: 'critical' });
    const res = await request(app).get('/api/incidents/stats');
    expect(res.status).toBe(200);
    expect(res.body.total).toBe(1);
    expect(res.body.openCritical).toBe(1);
    expect(res.body.byStatus.open).toBe(1);
    expect(res.body.bySeverity.critical).toBe(1);
    expect(res.body.meanTimeToResolveHours).toBeNull();
  });
});
