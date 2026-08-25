const express = require('express');
const prisma = require('../prismaClient');

const router = express.Router();

router.get('/', async (req, res) => {
  const logs = await prisma.nudgeLog.findMany({
    orderBy: { createdAt: 'desc' },
    take: 50,
    include: { application: { include: { user: true, jobPosting: true } } },
  });
  res.json(logs);
});

module.exports = router;