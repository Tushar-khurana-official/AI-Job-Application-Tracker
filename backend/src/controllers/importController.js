const { z } = require('zod');
const prisma = require('../prismaClient');
const { asyncHandler } = require('../utils/asyncHandler');
const { HttpError } = require('../middleware/errorHandler');

/**
 * Bulk import of job postings, in the exact ingestion schema:
 *   <id>, <from>, <to>, <type>, <description>
 * where <description> also embeds "Role - Location" style text, e.g.
 *   "Senior Backend Engineer - Python, Bengaluru"
 * We store the raw description as-is (never lose data) and best-effort
 * parse role/company/location out of it for display purposes.
 */

const postingRowSchema = z.object({
  id: z.union([z.string(), z.number()]),
  from: z.string(),
  to: z.string(),
  type: z.string(),
  description: z.string().min(1),
});

const postingsPayloadSchema = z.object({
  postings: z.array(postingRowSchema).min(1),
});

function parseDescription(description) {
  // Best-effort split on " - " : "Role - extra location/detail info"
  const parts = description.split(' - ');
  const role = parts[0]?.trim() || description.trim();
  const location = parts.length > 1 ? parts.slice(1).join(' - ').trim() : null;
  return { role, location };
}

const importPostings = asyncHandler(async (req, res) => {
  const parsed = postingsPayloadSchema.safeParse(req.body);
  if (!parsed.success) throw new HttpError(400, 'Invalid payload', parsed.error.flatten());

  const rows = parsed.data.postings;
  const failed = [];
  const validRecords = [];
  const seenIds = new Set();

  for (const row of rows) {
    const externalId = String(row.id);

    if (seenIds.has(externalId)) {
      failed.push({ row, reason: 'Duplicate id within this batch' });
      continue;
    }
    seenIds.add(externalId);

    const from = new Date(row.from);
    const to = new Date(row.to);
    if (isNaN(from.getTime()) || isNaN(to.getTime())) {
      failed.push({ row, reason: 'Invalid date format for from/to' });
      continue;
    }

    const { role, location } = parseDescription(row.description);

    validRecords.push({
      externalId,
      role,
      location,
      type: row.type,
      postedFrom: from,
      postedTo: to,
      description: row.description,
    });
  }

  // createMany is a single round-trip bulk insert (efficient at scale),
  // and skipDuplicates gracefully handles externalIds that already exist
  // in the DB from a prior import run, without failing the whole batch.
  let insertedCount = 0;
  if (validRecords.length > 0) {
    const result = await prisma.jobPosting.createMany({
      data: validRecords,
      skipDuplicates: true,
    });
    insertedCount = result.count;
  }

  res.status(207).json({
    inserted: insertedCount,
    attempted: rows.length,
    skippedAsDuplicate: validRecords.length - insertedCount,
    failed,
  });
});

/**
 * Bulk import of drafts, in the exact ingestion schema:
 *   <id>, <jobId>, <type>, <contents>, <status>
 * jobId refers to the JobPosting's externalId from the postings import above.
 * Each draft must resolve to an existing JobPosting or it's reported as failed
 * rather than silently dropped or crashing the whole batch.
 */

const draftRowSchema = z.object({
  id: z.union([z.string(), z.number()]),
  jobId: z.union([z.string(), z.number()]),
  type: z.enum(['cover_letter', 'follow_up_email']),
  contents: z.string().min(1),
  status: z.enum(['draft', 'sent']),
});

const draftsPayloadSchema = z.object({
  drafts: z.array(draftRowSchema).min(1),
});

const importDrafts = asyncHandler(async (req, res) => {
  const parsed = draftsPayloadSchema.safeParse(req.body);
  if (!parsed.success) throw new HttpError(400, 'Invalid payload', parsed.error.flatten());

  const rows = parsed.data.drafts;

  // Resolve all referenced jobIds -> JobPosting rows in ONE query (avoids N+1).
  const jobExternalIds = [...new Set(rows.map((r) => String(r.jobId)))];
  const postings = await prisma.jobPosting.findMany({
    where: { externalId: { in: jobExternalIds } },
  });
  const postingByExternalId = new Map(postings.map((p) => [p.externalId, p]));

  const failed = [];
  const validRecords = [];
  const seenIds = new Set();

  for (const row of rows) {
    const externalId = String(row.id);

    if (seenIds.has(externalId)) {
      failed.push({ row, reason: 'Duplicate id within this batch' });
      continue;
    }
    seenIds.add(externalId);

    const posting = postingByExternalId.get(String(row.jobId));
    if (!posting) {
      failed.push({ row, reason: `No JobPosting found with id ${row.jobId}` });
      continue;
    }

    validRecords.push({
      externalId,
      jobPostingId: posting.id,
      type: row.type,
      contents: row.contents,
      status: row.status,
    });
  }

  let insertedCount = 0;
  if (validRecords.length > 0) {
    const result = await prisma.draft.createMany({
      data: validRecords,
      skipDuplicates: true,
    });
    insertedCount = result.count;
  }

  res.status(207).json({
    inserted: insertedCount,
    attempted: rows.length,
    skippedAsDuplicate: validRecords.length - insertedCount,
    failed,
  });
});

module.exports = { importPostings, importDrafts };
