const mongoose = require('mongoose');
const Incident = require('../models/Incident');
const Counter = require('../models/Counter');

async function connectDB() {
  const uri = process.env.MONGO_URI;
  if (!uri) {
    throw new Error('MONGO_URI is not set. Copy server/.env.example to server/.env.');
  }

  await mongoose.connect(uri);
  await Incident.init();
  await Counter.init();
}

module.exports = connectDB;
