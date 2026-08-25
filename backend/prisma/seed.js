const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

// Sample data in the exact ingestion schema described in the challenge brief,
// so you can sanity-check the /import endpoints locally before the real
// evaluation dataset is provided.
const postings = [
  {
    externalId: '1',
    postedFrom: new Date('2026-06-01'),
    postedTo: new Date('2026-06-30'),
    type: 'full-time',
    description: 'Senior Backend Engineer - Python, Bengaluru',
    role: 'Senior Backend Engineer - Python',
    location: 'Bengaluru',
    company: 'Acme Corp',
  },
  {
    externalId: '2',
    postedFrom: new Date('2026-06-10'),
    postedTo: new Date('2026-07-10'),
    type: 'contract',
    description: 'Data Platform Engineer - streaming pipelines',
    role: 'Data Platform Engineer',
    location: 'Remote',
    company: 'DataWorks',
  },
];

const drafts = [
  {
    externalId: '1',
    jobExternalId: '1',
    type: 'cover_letter',
    contents: "Dear Hiring Manager - I'm applying for the Senior Backend Engineer role...",
    status: 'draft',
  },
  {
    externalId: '2',
    jobExternalId: '1',
    type: 'follow_up_email',
    contents: 'Following up on my application from June 12...',
    status: 'sent',
  },
];

async function main() {
  const passwordHash = await bcrypt.hash('password123', 10);
  const user = await prisma.user.upsert({
    where: { email: 'demo@example.com' },
    update: {},
    create: {
      email: 'demo@example.com',
      passwordHash,
      name: 'Demo User',
      phoneNumber: '+10000000000',
    },
  });

  for (const p of postings) {
    await prisma.jobPosting.upsert({
      where: { externalId: p.externalId },
      update: {},
      create: p,
    });
  }

  const posting1 = await prisma.jobPosting.findUnique({ where: { externalId: '1' } });

  const application = await prisma.application.upsert({
    where: { id: '00000000-0000-0000-0000-000000000001' }, // stable id only works on first run
    update: {},
    create: {
      id: '00000000-0000-0000-0000-000000000001',
      userId: user.id,
      jobPostingId: posting1.id,
      status: 'Applied',
    },
  }).catch(async () => {
    // If that fixed id already exists under a different shape (re-seeding),
    // fall back to just finding it.
    return prisma.application.findFirst({ where: { userId: user.id, jobPostingId: posting1.id } });
  });

  for (const d of drafts) {
    const posting = await prisma.jobPosting.findUnique({ where: { externalId: d.jobExternalId } });
    await prisma.draft.upsert({
      where: { externalId: d.externalId },
      update: {},
      create: {
        externalId: d.externalId,
        jobPostingId: posting.id,
        applicationId: application.id,
        type: d.type,
        contents: d.contents,
        status: d.status,
      },
    });
  }

  console.log('Seed complete. Demo login: demo@example.com / password123');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
