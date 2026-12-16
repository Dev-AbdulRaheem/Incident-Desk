const express = require('express');
const validate = require('../middleware/validate');
const schemas = require('../validators/incidentValidators');
const controller = require('../controllers/incidentController');

const router = express.Router();

// Registered before /:id so "stats" is not treated as an id.
router.get('/stats', controller.getStats);

router.get('/', validate({ query: schemas.listQuerySchema }), controller.listIncidents);
router.post('/', validate({ body: schemas.createSchema }), controller.createIncident);

router.get('/:id', validate({ params: schemas.idParamSchema }), controller.getIncident);
router.put(
  '/:id',
  validate({ params: schemas.idParamSchema, body: schemas.updateSchema }),
  controller.updateIncident
);
router.patch(
  '/:id/status',
  validate({ params: schemas.idParamSchema, body: schemas.statusSchema }),
  controller.updateStatus
);
router.post(
  '/:id/updates',
  validate({ params: schemas.idParamSchema, body: schemas.commentSchema }),
  controller.addUpdate
);
router.delete('/:id', validate({ params: schemas.idParamSchema }), controller.deleteIncident);

module.exports = router;
