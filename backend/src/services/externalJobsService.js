const prisma = require('../prismaClient');

async function syncExternalPostings() {
  const res = await fetch('https://remotive.com/api/remote-jobs?limit=20');
  if (!res.ok) {
    const text = await res.text();
    console.error(`Remotive API error: ${res.status} - ${text}`);
    throw new Error(`Remotive API error: ${res.status}`);
  }
  const data = await res.json();
  console.log(`Remotive sync: fetched ${data.jobs?.length || 0} jobs`);

  const jobs = data.jobs || [];
  let created = 0;

  for (const job of jobs) {
    const externalId = `remotive-${job.id}`;
    await prisma.jobPosting.upsert({
      where: { externalId },
      update: {
        company: job.company_name,
        role: job.title,
        location: job.candidate_required_location || 'Remote',
        type: job.job_type || 'full-time',
        description: job.description?.replace(/<[^>]+>/g, '').slice(0, 2000) || job.title,
        applyUrl: job.url,
        source: 'external',
      },
      create: {
        externalId,
        company: job.company_name,
        role: job.title,
        location: job.candidate_required_location || 'Remote',
        type: job.job_type || 'full-time',
        description: job.description?.replace(/<[^>]+>/g, '').slice(0, 2000) || job.title,
        applyUrl: job.url,
        source: 'external',
        postedFrom: job.publication_date ? new Date(job.publication_date) : new Date(),
        postedTo: null,
      },
    });
    created += 1;
  }

  return { synced: created };
}

module.exports = { syncExternalPostings };