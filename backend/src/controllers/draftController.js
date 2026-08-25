const { z } = require('zod');
const prisma = require('../prismaClient');
const { asyncHandler } = require('../utils/asyncHandler');
const { HttpError } = require('../middleware/errorHandler');
const { generateDraft } = require('../services/aiService');

const genSchema = z.object({
  type: z.enum(['cover_letter', 'follow_up_email']),
});

// POST /applications/:id/drafts - generate a new AI draft for this application
const generateDraftForApplication = asyncHandler(async (req, res) => {
  const parsed = genSchema.safeParse(req.body);
  if (!parsed.success) throw new HttpError(400, 'Invalid input', parsed.error.flatten());
  const { type } = parsed.data;

  const application = await prisma.application.findFirst({
    where: { id: req.params.id, userId: req.user.id },
    include: { jobPosting: true },
  });
  if (!application) throw new HttpError(404, 'Application not found');

  // Pull the user's most recent prior drafts (any application) of the same
  // type, to keep AI-generated tone/style consistent across letters.
  const priorDrafts = await prisma.draft.findMany({
    where: {
      type,
      application: { userId: req.user.id },
    },
    orderBy: { createdAt: 'desc' },
    take: 2,
  });

  const contents = await generateDraft({
    type,
    jobPosting: application.jobPosting,
    application,
    priorDrafts,
  });

  const draft = await prisma.draft.create({
    data: {
      jobPostingId: application.jobPostingId,
      applicationId: application.id,
      type,
      contents,
      status: 'draft',
    },
  });

  res.status(201).json(draft);
});

// PATCH /applications/:id/drafts/:draftId/sent - mark a draft as sent
const markDraftSent = asyncHandler(async (req, res) => {
  const draft = await prisma.draft.findFirst({
    where: {
      id: req.params.draftId,
      applicationId: req.params.id,
      application: { userId: req.user.id },
    },
  });
  if (!draft) throw new HttpError(404, 'Draft not found');

  const updated = await prisma.draft.update({
    where: { id: draft.id },
    data: { status: 'sent' },
  });

  res.json(updated);
});

module.exports = { generateDraftForApplication, markDraftSent };
