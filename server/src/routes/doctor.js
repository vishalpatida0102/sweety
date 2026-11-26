const express = require('express');
const db = require('../db');
const reportService = require('../services/reportService');
const AppError = require('../utils/AppError');
const { requireAuth, requireRole } = require('../middleware/auth');
const { parseId, parseReportDate } = require('../utils/requestHelpers');

const router = express.Router();

// Bonus: doctors can only read reports of patients assigned to them.
router.use(requireAuth, requireRole('doctor'));

// GET /api/doctor/patients
router.get('/patients', async (req, res) => {
  const { rows } = await db.query(
    `SELECT id, name, email FROM users
      WHERE doctor_id = $1 AND role = 'patient'
      ORDER BY name`,
    [req.user.id]
  );
  res.json({ patients: rows });
});

// GET /api/doctor/patients/:id/reports?date=YYYY-MM-DD
router.get('/patients/:id/reports', async (req, res) => {
  const patientId = parseId(req.params.id, 'Patient');
  const { rows } = await db.query(
    `SELECT id, name, email FROM users WHERE id = $1 AND doctor_id = $2 AND role = 'patient'`,
    [patientId, req.user.id]
  );
  // 404 (not 403) so a doctor cannot discover which ids exist.
  if (rows.length === 0) throw new AppError(404, 'Patient not found.');

  const date = parseReportDate(req.query.date);
  const reports = await reportService.getReports(patientId, date);
  res.json({ patient: rows[0], ...reports });
});

module.exports = router;
