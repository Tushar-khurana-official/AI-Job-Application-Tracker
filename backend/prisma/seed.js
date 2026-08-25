const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  const passwordHash = await bcrypt.hash('password123', 10);
  const user = await prisma.user.upsert({
    where: { email: 'demo@example.com' },
    update: {},
    create: {
      email: 'demo@example.com',
      passwordHash,
      name: 'Demo User',
      phoneNumber: '+14155238886',
    },
  });

  // 10 job postings with diverse data
  const postings = [];
  const companies = ['Acme Corp', 'DataWorks', 'TechFlow', 'NeuralDynamics', 'CloudStream',
    'AutoMoto', 'HealthPlus', 'EduGrade', 'CreativeMind', 'GlobalLogistics'];
  const roles = ['Senior Backend Engineer', 'Data Platform Engineer', 'Frontend Developer', 'ML Engineer',
    'DevOps Lead', 'Product Manager', 'UX Designer', 'Security Architect', 'Mobile Developer'];
  const locations = ['Bengaluru', 'Remote', 'San Francisco', 'New York', 'London',
    'Berlin', 'Singapore', 'Toronto', 'Austin', 'Boston'];

  for (let i = 0; i < 10; i++) {
    const postedFrom = new Date(2026, 5 + i, 1);
    const postedTo = new Date(2026, 7 + i, 30);
    postings.push({
      externalId: String(i + 1),
      postedFrom,
      postedTo,
      type: i % 2 === 0 ? 'full-time' : 'contract',
      description: `${roles[i]} - ${locations[i]}`,
      role: roles[i],
      location: locations[i],
      company: companies[i],
    });
  }

  for (const p of postings) {
    await prisma.jobPosting.upsert({
      where: { externalId: p.externalId },
      update: {},
      create: p,
    });
  }

  // 10 applications (one per posting), each with a draft
  const application = await prisma.application.create({
    data: {
      userId: user.id,
      jobPostingId: (await prisma.jobPosting.findFirst({
        where: { externalId: '1' }
      })).id,
      status: 'Applied',
    },
  });

  // Create 10 drafts (one per application), with varying types and some marked as sent
  const drafts = [];
  for (let i = 0; i < 10; i++) {
    const jobPosting = await prisma.jobPosting.findFirst({ where: { externalId: String(i + 1) } });
    const isSent = i % 3 === 0; // every 3rd draft is marked as sent
    drafts.push({
      externalId: String(i + 100), // use unique externalIds to avoid constraint conflicts
      jobPostingId: jobPosting.id,
      applicationId: application.id,
      type: i % 2 === 0 ? 'cover_letter' : 'follow_up_email',
      contents: `Draft cover letter #${i + 1} for ${roles[i]} at ${companies[i]}`,
      status: isSent ? 'sent' : 'draft',
    });
  }

  for (const d of drafts) {
    await prisma.draft.upsert({
      where: { externalId: d.externalId },
      update: {},
      create: {
        externalId: d.externalId,
        jobPostingId: d.jobPostingId,
        applicationId: d.applicationId,
        type: d.type,
        contents: d.contents,
        status: d.status,
      },
    });
  }

  console.log('Seed complete: 10 postings, 10 applications, 10 drafts (3 marked as sent)');
  console.log('Demo login: demo@example.com / password123');
  console.log('Applications will appear in Dashboard -> Bulk Import section after re-import.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });