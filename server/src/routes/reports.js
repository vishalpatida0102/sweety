const express = require('express');
const reportService = require('../services/reportService');
const { requireAuth, requireRole } = require('../middleware/auth');
const { parseReportDate } = require('../utils/requestHelpers');

const router = express.Router();

// GET /api/reports?date=YYYY-MM-DD  -> { daily, monthToDate, monthly }
router.get('/', requireAuth, requireRole('patient'), async (req, res) => {
  const date = parseReportDate(req.query.date);
  res.json(await reportService.getReports(req.user.id, date));
});

module.exports = router;
