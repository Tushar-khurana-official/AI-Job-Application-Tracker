const { Queue } = require('bullmq');
const IORedis = require('ioredis');

const connection = new IORedis(process.env.REDIS_URL || 'redis://localhost:6379', {
  maxRetriesPerRequest: null, // required by BullMQ
});

const nudgeQueue = new Queue('nudge-queue', { connection });

/**
 * Enqueues a delayed nudge check for an application. The worker re-checks
 * the application's live status before actually sending anything, so if the
 * user has already moved past "Applied" by the time this fires, it's a no-op.
 */
async function scheduleNudge(applicationId) {
  const delay = Number(process.env.NUDGE_DELAY_MS || 7 * 24 * 60 * 60 * 1000);
  await nudgeQueue.add(
    'check-and-nudge',
    { applicationId },
    {
      delay,
      jobId: `nudge-${applicationId}`, // idempotent: re-adding won't duplicate
      removeOnComplete: true,
      removeOnFail: 100,
    }
  );
}

module.exports = { nudgeQueue, scheduleNudge, connection };
