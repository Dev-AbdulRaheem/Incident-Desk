const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const incidentRoutes = require('./src/routes/incidentRoutes');
const notFound = require('./src/middleware/notFound');
const errorHandler = require('./src/middleware/errorHandler');

const app = express();

app.use(cors({ origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173' }));

if (process.env.NODE_ENV !== 'test') {
  app.use(morgan('dev'));
}

app.use(express.json());
app.use('/api/incidents', incidentRoutes);
app.use(notFound);
app.use(errorHandler);

module.exports = app;
