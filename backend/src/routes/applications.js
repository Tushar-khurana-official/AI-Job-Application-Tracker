const express = require('express');
const { requireAuth } = require('../middleware/auth');
const {
  list,
  getOne,
  create,
  updateStatus,
  remove,
} = require('../controllers/applicationController');
const { generateDraftForApplication, markDraftSent } = require('../controllers/draftController');

const router = express.Router();
router.use(requireAuth);

router.get('/', list);
router.post('/', create);
router.get('/:id', getOne);
router.patch('/:id/status', updateStatus);
router.delete('/:id', remove);

// Nested under an application, since drafts are generated in context of one.
router.post('/:id/drafts', generateDraftForApplication);
router.patch('/:id/drafts/:draftId/sent', markDraftSent);

module.exports = router;
