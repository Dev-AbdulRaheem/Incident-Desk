const path = require('path');

require('dotenv').config({ path: path.join(__dirname, '../../.env') });

const mongoose = require('mongoose');
const connectDB = require('../config/db');
const Incident = require('../models/Incident');
const Counter = require('../models/Counter');
const { canTransition } = require('../utils/statusTransitions');

function hoursAgo(hours) {
  return new Date(Date.now() - hours * 60 * 60 * 1000);
}

function comment(author, message, hours) {
  return { type: 'comment', author, message, hoursAgo: hours };
}

function statusChange(author, message, hours, fromStatus, toStatus) {
  return { type: 'status_change', author, message, hoursAgo: hours, fromStatus, toStatus };
}

const incidents = [
  {
    incidentId: 'INC-0001',
    title: 'Visa charges failing at checkout',
    description:
      'Customers paying with Visa see a generic error after submit. Mastercard still works. This started after the 06:40 payments-api deploy. The error rate on POST /charges is about 18%.',
    service: 'payments-api',
    severity: 'critical',
    status: 'open',
    reporter: 'Priya Shah',
    assignee: 'Alex Chen',
    createdHoursAgo: 3,
    resolvedHoursAgo: null,
    updates: [
      comment('Priya Shah', 'Incident reported.', 3),
      comment('Alex Chen', 'Reproduced with a Visa test card. Gateway timeouts started after the 06:40 deploy.', 1)
    ]
  },
  {
    incidentId: 'INC-0002',
    title: 'Login latency above 2 seconds',
    description:
      'p95 login time jumped from 200ms to 2.4s. Password checks are fine. The session write to Redis is slow, and support already has about 30 tickets.',
    service: 'auth-service',
    severity: 'high',
    status: 'investigating',
    reporter: 'Jordan Lee',
    assignee: 'Sam Okonkwo',
    createdHoursAgo: 10,
    resolvedHoursAgo: null,
    updates: [
      comment('Jordan Lee', 'Incident reported.', 10),
      statusChange('Jordan Lee', 'Redis CPU is pinned on the session node. Failing over to the replica.', 8, 'open', 'investigating'),
      comment('Sam Okonkwo', 'Replica is healthier. Watching p95 before we resolve.', 4)
    ]
  },
  {
    incidentId: 'INC-0003',
    title: 'Order emails delayed by 30 minutes',
    description:
      'Receipt emails are sitting in the queue. The worker pool was scaled to zero during the last deploy and did not scale back up.',
    service: 'notifications',
    severity: 'medium',
    status: 'resolved',
    reporter: 'Riley Patel',
    assignee: 'Morgan Diaz',
    createdHoursAgo: 50,
    resolvedHoursAgo: 30,
    updates: [
      comment('Riley Patel', 'Incident reported.', 50),
      statusChange('Riley Patel', 'Scaling the worker back up and checking the queue depth.', 46, 'open', 'investigating'),
      comment('Morgan Diaz', 'Queue drained from 12,000 to 400.', 40),
      statusChange('Morgan Diaz', 'Workers are at the normal count. New receipts arrive within a minute.', 30, 'investigating', 'resolved')
    ]
  },
  {
    incidentId: 'INC-0004',
    title: 'Empty search shows the wrong illustration',
    description:
      'The empty state on the search page still shows the old illustration from the March brand pack. The copy is correct. No customer impact beyond looking off.',
    service: 'search-api',
    severity: 'low',
    status: 'open',
    reporter: 'Morgan Diaz',
    assignee: '',
    createdHoursAgo: 20,
    resolvedHoursAgo: null,
    updates: [
      comment('Morgan Diaz', 'Incident reported.', 20),
      comment('Morgan Diaz', 'Design sent the new asset. Waiting on a small frontend patch.', 18)
    ]
  },
  {
    incidentId: 'INC-0005',
    title: 'Nightly invoice job stuck on batch 40',
    description:
      'The 01:00 UTC invoice run has not finished. Accounts after batch 40 were not invoiced, so finance cannot send today\'s statements.',
    service: 'billing-worker',
    severity: 'critical',
    status: 'investigating',
    reporter: 'Alex Chen',
    assignee: 'Priya Shah',
    createdHoursAgo: 6,
    resolvedHoursAgo: null,
    updates: [
      comment('Alex Chen', 'Incident reported.', 6),
      statusChange('Priya Shah', 'A customer with a null tax region throws, and the batch does not skip it.', 5, 'open', 'investigating'),
      comment('Priya Shah', 'Patched the null check in a branch. Re-running batch 40 only.', 2)
    ]
  },
  {
    incidentId: 'INC-0006',
    title: 'Cart total is one cent high with a coupon',
    description:
      'Stacking a 10% coupon with free shipping shows a total one cent higher than the order service. Customers notice the difference at payment.',
    service: 'checkout-web',
    severity: 'high',
    status: 'resolved',
    reporter: 'Sam Okonkwo',
    assignee: 'Jordan Lee',
    createdHoursAgo: 80,
    resolvedHoursAgo: 70,
    updates: [
      comment('Sam Okonkwo', 'Incident reported.', 80),
      statusChange('Jordan Lee', 'The web client rounds each line, then the API rounds the total. We will round only the total.', 76, 'open', 'investigating'),
      statusChange('Jordan Lee', 'Fix is live. Compared 200 recent carts and the totals match the API.', 70, 'investigating', 'resolved')
    ]
  },
  {
    incidentId: 'INC-0007',
    title: 'Webhook retries flooding the alerts channel',
    description:
      'The partner webhook returns 409 for duplicates, and our alerter treats every 409 as a failure. The on-call channel has been noisy since yesterday. Charges themselves succeed.',
    service: 'payments-api',
    severity: 'medium',
    status: 'open',
    reporter: 'Jordan Lee',
    assignee: '',
    createdHoursAgo: 15,
    resolvedHoursAgo: null,
    updates: [comment('Jordan Lee', 'Incident reported.', 15)]
  },
  {
    incidentId: 'INC-0008',
    title: 'Password reset email says username',
    description:
      'The reset template still says "username" instead of "email". The link works. Support asked for the copy fix before the campus hiring event.',
    service: 'auth-service',
    severity: 'low',
    status: 'resolved',
    reporter: 'Riley Patel',
    assignee: 'Riley Patel',
    createdHoursAgo: 26,
    resolvedHoursAgo: 20,
    updates: [
      comment('Riley Patel', 'Incident reported.', 26),
      statusChange('Riley Patel', 'Copy change is a template-only deploy.', 24, 'open', 'investigating'),
      statusChange('Riley Patel', 'New wording is in production. Sent a test reset to a staff account.', 20, 'investigating', 'resolved')
    ]
  },
  {
    incidentId: 'INC-0009',
    title: 'iOS push tokens rejected after certificate rotation',
    description:
      'About 40% of iOS push sends fail with BadDeviceToken since the 04:00 certificate rotation. Android is unaffected. The mobile team is confirming the new certificate bundle.',
    service: 'notifications',
    severity: 'high',
    status: 'open',
    reporter: 'Morgan Diaz',
    assignee: 'Alex Chen',
    createdHoursAgo: 5,
    resolvedHoursAgo: null,
    updates: [
      comment('Morgan Diaz', 'Incident reported.', 5),
      comment('Alex Chen', 'The new certificate is on the nodes, but two workers still have the old file cached.', 3)
    ]
  },
  {
    incidentId: 'INC-0010',
    title: 'Product index lagging after deploy',
    description:
      'New products do not appear in search for about 20 minutes. The indexer is healthy, but the alias swap is waiting on a lock left by the failed 09:00 run.',
    service: 'search-api',
    severity: 'medium',
    status: 'investigating',
    reporter: 'Priya Shah',
    assignee: 'Sam Okonkwo',
    createdHoursAgo: 9,
    resolvedHoursAgo: null,
    updates: [
      comment('Priya Shah', 'Incident reported.', 9),
      statusChange('Sam Okonkwo', 'Cleared the stale lock. The next swap is running now.', 7, 'open', 'investigating'),
      comment('Sam Okonkwo', 'Index age is down to 4 minutes. Watching one more cycle.', 6)
    ]
  },
  {
    incidentId: 'INC-0011',
    title: 'CSV export header says ammount',
    description:
      'The finance CSV spells "amount" wrong in the header row. The values are correct. Finance flagged it before month-end close.',
    service: 'billing-worker',
    severity: 'low',
    status: 'open',
    reporter: 'Sam Okonkwo',
    assignee: '',
    createdHoursAgo: 30,
    resolvedHoursAgo: null,
    updates: [comment('Sam Okonkwo', 'Incident reported.', 30)]
  },
  {
    incidentId: 'INC-0012',
    title: 'Guest checkout returns 500 with a sample',
    description:
      'Logged-out customers with a free sample in the cart hit a 500 on POST /checkout. Logged-in checkout works. The revenue drop was visible within ten minutes.',
    service: 'checkout-web',
    severity: 'critical',
    status: 'resolved',
    reporter: 'Jordan Lee',
    assignee: 'Riley Patel',
    createdHoursAgo: 120,
    resolvedHoursAgo: 100,
    updates: [
      comment('Jordan Lee', 'Incident reported.', 120),
      statusChange('Riley Patel', 'The sample line has no price list id, and the guest path does not default it.', 118, 'open', 'investigating'),
      comment('Riley Patel', 'Fix is on the canary nodes. Guest checkout with a sample succeeds there.', 110),
      statusChange('Riley Patel', 'Canary promoted. The 500 rate on POST /checkout is back to baseline.', 100, 'investigating', 'resolved')
    ]
  },
  {
    incidentId: 'INC-0013',
    title: 'Refund calls time out after 15 seconds',
    description:
      'POST /refunds sometimes hangs until the gateway times out. The charge is refunded at the gateway, but our record stays pending, so support may issue a second refund.',
    service: 'payments-api',
    severity: 'high',
    status: 'investigating',
    reporter: 'Alex Chen',
    assignee: 'Priya Shah',
    createdHoursAgo: 12,
    resolvedHoursAgo: null,
    updates: [
      comment('Alex Chen', 'Incident reported.', 12),
      statusChange('Priya Shah', 'Adding a shorter client timeout and an idempotency check so a retry cannot double refund.', 11, 'open', 'investigating'),
      comment('Alex Chen', 'Timeout is in staging. Replaying this morning\'s pending refunds next.', 6)
    ]
  },
  {
    incidentId: 'INC-0014',
    title: 'Safari drops the session cookie',
    description:
      'Safari users are logged out on refresh. The cookie was set without Secure on the cross-site auth subdomain. Chrome is fine.',
    service: 'auth-service',
    severity: 'medium',
    status: 'resolved',
    reporter: 'Morgan Diaz',
    assignee: 'Jordan Lee',
    createdHoursAgo: 15,
    resolvedHoursAgo: 5,
    updates: [
      comment('Morgan Diaz', 'Incident reported.', 15),
      statusChange('Jordan Lee', 'Reproduced on Safari 17. The cookie is dropped because it is not marked Secure.', 12, 'open', 'investigating'),
      statusChange('Jordan Lee', 'Cookie flags updated. Verified the session stays put on Safari and Chrome.', 5, 'investigating', 'resolved')
    ]
  },
  {
    incidentId: 'INC-0015',
    title: 'Daily digest email sent twice',
    description:
      'A small set of users received two digest emails this morning. The scheduler ran on two nodes because the leader lock expired early.',
    service: 'notifications',
    severity: 'low',
    status: 'investigating',
    reporter: 'Riley Patel',
    assignee: 'Jordan Lee',
    createdHoursAgo: 7,
    resolvedHoursAgo: null,
    updates: [
      comment('Riley Patel', 'Incident reported.', 7),
      statusChange('Jordan Lee', 'The leader lock TTL was shorter than the job. Increasing it and checking who already got a digest.', 6, 'open', 'investigating'),
      comment('Riley Patel', 'No third send so far. Drafting the list of duplicated recipients.', 5)
    ]
  }
];

function checkStory(spec) {
  if (spec.updates.length === 0 || spec.updates[0].hoursAgo !== spec.createdHoursAgo) {
    throw new Error(`${spec.incidentId} must start with a report at createdHoursAgo`);
  }

  let cursor = 'open';
  spec.updates.forEach((update) => {
    if (update.type !== 'status_change') return;
    if (update.fromStatus !== cursor || !canTransition(update.fromStatus, update.toStatus)) {
      throw new Error(`${spec.incidentId} has an illegal status change`);
    }
    cursor = update.toStatus;
  });

  if (cursor !== spec.status) {
    throw new Error(`${spec.incidentId} status does not match its timeline`);
  }

  if (spec.status === 'resolved') {
    const lastChange = [...spec.updates].reverse().find((update) => update.type === 'status_change');
    if (!lastChange || lastChange.toStatus !== 'resolved' || lastChange.hoursAgo !== spec.resolvedHoursAgo) {
      throw new Error(`${spec.incidentId} resolvedAt does not match the timeline`);
    }
  } else if (spec.resolvedHoursAgo != null) {
    throw new Error(`${spec.incidentId} should not have resolvedHoursAgo`);
  }
}

async function seed() {
  incidents.forEach(checkStory);

  await Incident.deleteMany({});
  await Counter.deleteMany({});

  for (const spec of incidents) {
    const updates = spec.updates.map((update) => {
      const entry = {
        type: update.type,
        author: update.author,
        message: update.message,
        createdAt: hoursAgo(update.hoursAgo)
      };
      if (update.type === 'status_change') {
        entry.fromStatus = update.fromStatus;
        entry.toStatus = update.toStatus;
      }
      return entry;
    });

    const latestHours = Math.min(...spec.updates.map((update) => update.hoursAgo));
    const doc = await Incident.create({
      incidentId: spec.incidentId,
      title: spec.title,
      description: spec.description,
      service: spec.service,
      severity: spec.severity,
      status: spec.status,
      reporter: spec.reporter,
      assignee: spec.assignee,
      updates,
      resolvedAt: null
    });

    await Incident.updateOne(
      { _id: doc._id },
      {
        $set: {
          createdAt: hoursAgo(spec.createdHoursAgo),
          updatedAt: hoursAgo(latestHours),
          resolvedAt: spec.resolvedHoursAgo == null ? null : hoursAgo(spec.resolvedHoursAgo)
        }
      },
      { timestamps: false }
    );
  }

  await Counter.findOneAndUpdate(
    { _id: 'incident' },
    { $set: { seq: incidents.length } },
    { upsert: true }
  );
}

async function run() {
  await connectDB();
  try {
    await seed();
    const nextNumber = String(incidents.length + 1).padStart(4, '0');
    console.log(`Seeded ${incidents.length} incidents. Next id will be INC-${nextNumber}.`);
  } finally {
    await mongoose.disconnect();
  }
}

run().catch((err) => {
  console.error(err.message);
  mongoose.disconnect().finally(() => process.exit(1));
});
