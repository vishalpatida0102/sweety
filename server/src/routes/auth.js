const express = require('express');
const authService = require('../services/authService');
const { requireAuth, requireRole } = require('../middleware/auth');

const router = express.Router();

// POST /api/auth/register  { name, email, password, role? }
router.post('/register', async (req, res) => {
  const result = await authService.register(req.body);
  res.status(201).json(result);
});

// POST /api/auth/login  { email, password }
router.post('/login', async (req, res) => {
  const result = await authService.login(req.body);
  res.json(result);
});

// GET /api/auth/me
router.get('/me', requireAuth, async (req, res) => {
  res.json({ user: await authService.getUser(req.user.id) });
});

// PUT /api/auth/me/doctor  { doctorEmail }  - patient links (or unlinks) their doctor
router.put('/me/doctor', requireAuth, requireRole('patient'), async (req, res) => {
  const user = await authService.setDoctor(req.user.id, req.body?.doctorEmail);
  res.json({ user });
});

module.exports = router;
