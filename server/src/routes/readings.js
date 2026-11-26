const express = require('express');
const readingService = require('../services/readingService');
const { requireAuth, requireRole } = require('../middleware/auth');
const { parseId, parsePagination, parseDateFilter } = require('../utils/requestHelpers');

const router = express.Router();

// Every reading route needs a logged-in patient; req.user.id scopes all queries.
router.use(requireAuth, requireRole('patient'));

// GET /api/readings?page=1&limit=20&from=YYYY-MM-DD&to=YYYY-MM-DD
router.get('/', async (req, res) => {
  const result = await readingService.listReadings(req.user.id, {
    ...parseDateFilter(req.query),
    ...parsePagination(req.query),
  });
  res.json(result);
});

// POST /api/readings  { date, slot, value }
router.post('/', async (req, res) => {
  const reading = await readingService.createReading(req.user.id, req.body);
  res.status(201).json({ reading });
});

router.get('/:id', async (req, res) => {
  const reading = await readingService.getReading(req.user.id, parseId(req.params.id, 'Reading'));
  res.json({ reading });
});

// PUT /api/readings/:id  { date, slot, value }
router.put('/:id', async (req, res) => {
  const id = parseId(req.params.id, 'Reading');
  const reading = await readingService.updateReading(req.user.id, id, req.body);
  res.json({ reading });
});

router.delete('/:id', async (req, res) => {
  await readingService.deleteReading(req.user.id, parseId(req.params.id, 'Reading'));
  res.status(204).end();
});

module.exports = router;
