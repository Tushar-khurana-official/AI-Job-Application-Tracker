require('dotenv').config();
const { Worker } = require('bullmq');
const prisma = require('../prismaClient');
const { connection } = require('../services/queue');
const { sendNudge } = require('../services/twilioService');

/**
 * Runs as a SEPARATE PROCESS from the API server (`npm run worker`).
 * Processes delayed nudge jobs enqueued by services/queue.js.
 */
const worker = new Worker(
  'nudge-queue',
  async (job) => {
    const { applicationId } = job.data;

    const application = await prisma.application.findUnique({
      where: { id: applicationId },
      include: { user: true, jobPosting: true },
    });

    if (!application) {
      console.log(`[nudge] Application ${applicationId} no longer exists — skipping.`);
      return;
    }

    // Only nudge if the application is still stuck on "Applied" — if the
    // user has moved to Interview/Offer/Reject, there's nothing to nudge about.
    if (application.status !== 'Applied') {
      console.log(
        `[nudge] Application ${applicationId} status is "${application.status}" — skipping nudge.`
      );
      // Still log the nudge check result
      await prisma.nudgeLog.create({
        data: {
          applicationId,
          message: `Skipped nudge: application status is "${application.status}"`,
        },
      });
      return;
    }

    if (!application.user.phoneNumber) {
      console.log(`[nudge] User ${application.user.id} has no phone number on file — skipping.`);
      await prisma.nudgeLog.create({
        data: {
          applicationId,
          message: `Skipped nudge: user has no phone number on file`,
        },
      });
      return;
    }

    const message = `Still no response from ${application.jobPosting.company || 'that company'} for the ${
      application.jobPosting.role || 'role'
    } you applied for? Want a follow-up draft?`;

    await sendNudge(application.user.phoneNumber, message);
    console.log(`[nudge] Sent nudge for application ${applicationId}`);

    // Log the nudge that was sent
    await prisma.nudgeLog.create({
      data: {
        applicationId,
        message: 'Nudge SMS sent via Twilio',
      },
    });
  },
  { connection }
);

worker.on('failed', (job, err) => {
  console.error(`[nudge] Job ${job?.id} failed:`, err.message);
});

console.log('Nudge worker started, waiting for jobs...');