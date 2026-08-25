const prisma = require('../prismaClient');

/**
 * Transitions an application's status and records the change in StatusHistory
 * inside a single DB transaction, so the two never get out of sync.
 * This is what makes status transitions "persistent" rather than just an
 * overwritten field on Application.
 */
async function transitionStatus(applicationId, toStatus) {
  return prisma.$transaction(async (tx) => {
    const application = await tx.application.findUnique({ where: { id: applicationId } });
    if (!application) {
      const err = new Error('Application not found');
      err.status = 404;
      throw err;
    }

    const fromStatus = application.status;

    const updated = await tx.application.update({
      where: { id: applicationId },
      data: { status: toStatus },
    });

    await tx.statusHistory.create({
      data: {
        applicationId,
        fromStatus,
        toStatus,
      },
    });

    return updated;
  });
}

module.exports = { transitionStatus };
