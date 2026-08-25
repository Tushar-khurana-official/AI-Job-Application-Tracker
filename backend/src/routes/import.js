const express = require('express');
const { requireAuth } = require('../middleware/auth');
const { importPostings, importDrafts } = require('../controllers/importController');

const router = express.Router();
router.use(requireAuth);

router.post('/postings', importPostings);
router.post('/drafts', importDrafts);

module.exports = router;
