const Counter = require('../models/Counter');

async function incrementCounter() {
  return Counter.findOneAndUpdate(
    { _id: 'incident' },
    { $inc: { seq: 1 } },
    { new: true, upsert: true }
  );
}

async function nextIncidentId() {
  let counter;
  try {
    counter = await incrementCounter();
  } catch (err) {
    // Two creates at the same moment can both try to insert the counter.
    // The loser gets a duplicate-key error; a second increment is safe.
    if (err.code !== 11000) throw err;
    counter = await incrementCounter();
  }

  const seq = String(counter.seq).padStart(4, '0');
  return `INC-${seq}`;
}

module.exports = nextIncidentId;
