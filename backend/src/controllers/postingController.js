const { z } = require('zod');
const prisma = require('../prismaClient');
const { asyncHandler } = require('../utils/asyncHandler');
const { HttpError } = require('../middleware/errorHandler');
const { syncExternalPostings } = require('../services/externalJobsService');

const createSchema = z.object({
  description: z.string().min(1),
  company: z.string().optional(),
  role: z.string().optional(),
  location: z.string().optional(),
  type: z.string().optional(),
});

// GET /postings - list all job postings with application count and user's application
const list = asyncHandler(async (req, res) => {
  const postingIds = (
    await prisma.jobPosting.findMany({
      select: { id: true },
    })
  ).map((p) => p.id);

  const applications = await prisma.application.findMany({
    where: { userId: req.user.id, jobPostingId: { in: postingIds } },
    select: { id: true, status: true, jobPostingId: true },
  });

  const applicationMap = new Map();
  applications.forEach((a) => applicationMap.set(a.jobPostingId, { id: a.id, status: a.status }));

  const postings = await prisma.jobPosting.findMany({
    select: {
      id: true,
      company: true,
      role: true,
      location: true,
      type: true,
      description: true,
      postedFrom: true,
      postedTo: true,
      source: true,
      applyUrl: true,
      _count: {
        select: { applications: true },
      },
    },
    orderBy: { createdAt: 'desc' },
  });

  res.json(postings.map(p => ({
    ...p,
    applicationCount: p._count.applications,
    myApplication: applicationMap.get(p.id) || null,
  })));
});

// GET /postings/:id - full posting detail plus current user's application status
const getOne = asyncHandler(async (req, res) => {
  const postingId = req.params.id;

  const posting = await prisma.jobPosting.findUnique({
    where: { id: postingId },
    select: {
      id: true,
      company: true,
      role: true,
      location: true,
      type: true,
      description: true,
      postedFrom: true,
      postedTo: true,
      source: true,
      applyUrl: true,
    },
  });
  if (!posting) throw new HttpError(404, 'Job posting not found');

  // Get the current user's application for this posting, if any
  const application = await prisma.application.findFirst({
    where: { jobPostingId: postingId, userId: req.user.id },
    select: { id: true, status: true, applicationDate: true },
  });

  res.json({ ...posting, myApplication: application || null });
});

// POST /postings - create a single job posting from the UI
const create = asyncHandler(async (req, res) => {
  const parsed = createSchema.safeParse(req.body);
  if (!parsed.success) throw new HttpError(400, 'Invalid input', parsed.error.flatten());

  const { description, company, role, location, type } = parsed.data;

  const jobPosting = await prisma.jobPosting.create({
    data: {
      description,
      company,
      role,
      location,
      type,
    },
  });

  res.status(201).json(jobPosting);
});

// POST /postings/sync-external - sync external job postings from Remotive API
const syncExternal = asyncHandler(async (req, res) => {
  const result = await syncExternalPostings();
  res.json(result);
});

module.exports = { list, getOne, create, syncExternal };