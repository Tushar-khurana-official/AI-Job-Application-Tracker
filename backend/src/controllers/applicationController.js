const { z } = require('zod');
const prisma = require('../prismaClient');
const { asyncHandler } = require('../utils/asyncHandler');
const { HttpError } = require('../middleware/errorHandler');
const { transitionStatus } = require('../services/statusService');
const { scheduleNudge } = require('../services/queue');

const createSchema = z.object({
  jobPostingId: z.string().uuid(),
  applicationDate: z.string().datetime().optional(),
});

const statusSchema = z.object({
  status: z.enum(['Applied', 'Interview', 'Offer', 'Reject']),
});

// GET /applications - list current user's applications
const list = asyncHandler(async (req, res) => {
  const applications = await prisma.application.findMany({
    where: { userId: req.user.id },
    include: { jobPosting: true },
    orderBy: { createdAt: 'desc' },
  });
  res.json(applications);
});

// GET /applications/:id - full detail incl. status history + drafts
const getOne = asyncHandler(async (req, res) => {
  const application = await prisma.application.findFirst({
    where: { id: req.params.id, userId: req.user.id },
    include: {
      jobPosting: true,
      statusHistory: { orderBy: { changedAt: 'asc' } },
      drafts: { orderBy: { createdAt: 'desc' } },
    },
  });

  if (!application) throw new HttpError(404, 'Application not found');
  res.json(application);
});

// POST /applications - create a new application for a job posting
const create = asyncHandler(async (req, res) => {
  const parsed = createSchema.safeParse(req.body);
  if (!parsed.success) throw new HttpError(400, 'Invalid input', parsed.error.flatten());

  const { jobPostingId, applicationDate } = parsed.data;

  const jobPosting = await prisma.jobPosting.findUnique({ where: { id: jobPostingId } });
  if (!jobPosting) throw new HttpError(404, 'Job posting not found');

  const application = await prisma.$transaction(async (tx) => {
    const app = await tx.application.create({
      data: {
        userId: req.user.id,
        jobPostingId,
        applicationDate: applicationDate ? new Date(applicationDate) : new Date(),
      },
    });

    // Record the initial state as history too, so the timeline always starts
    // from a real StatusHistory row rather than an implicit default.
    await tx.statusHistory.create({
      data: { applicationId: app.id, fromStatus: null, toStatus: app.status },
    });

    return app;
  });

  // Kick off the 7-day (configurable) nudge check for this application.
  await scheduleNudge(application.id);

  res.status(201).json(application);
});

// PATCH /applications/:id/status - transition status (writes StatusHistory too)
const updateStatus = asyncHandler(async (req, res) => {
  const parsed = statusSchema.safeParse(req.body);
  if (!parsed.success) throw new HttpError(400, 'Invalid input', parsed.error.flatten());

  const application = await prisma.application.findFirst({
    where: { id: req.params.id, userId: req.user.id },
  });
  if (!application) throw new HttpError(404, 'Application not found');

  const updated = await transitionStatus(application.id, parsed.data.status);
  res.json(updated);
});

// DELETE /applications/:id
const remove = asyncHandler(async (req, res) => {
  const application = await prisma.application.findFirst({
    where: { id: req.params.id, userId: req.user.id },
  });
  if (!application) throw new HttpError(404, 'Application not found');

  await prisma.application.delete({ where: { id: application.id } });
  res.status(204).send();
});

module.exports = { list, getOne, create, updateStatus, remove };
