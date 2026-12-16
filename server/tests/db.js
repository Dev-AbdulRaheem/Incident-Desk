const { MongoMemoryServer } = require('mongodb-memory-server');
const mongoose = require('mongoose');

let mongo;

async function startTestDb() {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
}

async function clearTestDb() {
  const collections = mongoose.connection.collections;
  const names = Object.keys(collections);
  for (const name of names) {
    await collections[name].deleteMany({});
  }
}

async function stopTestDb() {
  await mongoose.disconnect();
  if (mongo) {
    await mongo.stop();
  }
}

module.exports = { startTestDb, clearTestDb, stopTestDb };
