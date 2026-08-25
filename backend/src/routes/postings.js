const express = require('express');
const { requireAuth } = require('../middleware/auth');
const { list, getOne, create, syncExternal } = require('../controllers/postingController');

const router = express.Router();
router.use(requireAuth);

router.get('/', list);
router.get('/:id', getOne);
router.post('/', create);
router.post('/sync-external', syncExternal);

module.exports = router;