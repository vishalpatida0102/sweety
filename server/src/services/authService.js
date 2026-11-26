const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const db = require('../db');
const config = require('../config');
const AppError = require('../utils/AppError');

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD_LENGTH = 8;
const ROLES = ['patient', 'doctor'];

const USER_COLUMNS = 'id, name, email, role, doctor_id AS "doctorId"';

function validateRegistration({ name, email, password, role }) {
  const errors = {};
  if (!name || !String(name).trim()) errors.name = 'Please enter your name.';
  else if (String(name).trim().length > 100) errors.name = 'Name must be 100 characters or fewer.';

  if (!email || !EMAIL_PATTERN.test(String(email).trim())) {
    errors.email = 'Please enter a valid email address.';
  }
  if (!password || String(password).length < MIN_PASSWORD_LENGTH) {
    errors.password = `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`;
  }
  if (role !== undefined && !ROLES.includes(role)) {
    errors.role = 'Role must be patient or doctor.';
  }
  return errors;
}

function createToken(user) {
  return jwt.sign({ sub: user.id, role: user.role }, config.jwtSecret, {
    expiresIn: config.jwtExpiresIn,
  });
}

async function register(input = {}) {
  const errors = validateRegistration(input);
  if (Object.keys(errors).length > 0) {
    throw new AppError(400, Object.values(errors)[0], errors);
  }

  const name = String(input.name).trim();
  const email = String(input.email).trim().toLowerCase();
  const role = input.role || 'patient';

  const existing = await db.query('SELECT 1 FROM users WHERE email = $1', [email]);
  if (existing.rowCount > 0) {
    const message = 'An account with this email already exists.';
    throw new AppError(409, message, { email: message });
  }

  const passwordHash = await bcrypt.hash(String(input.password), config.bcryptRounds);
  const { rows } = await db.query(
    `INSERT INTO users (name, email, password_hash, role)
     VALUES ($1, $2, $3, $4) RETURNING ${USER_COLUMNS}`,
    [name, email, passwordHash, role]
  );
  const user = rows[0];
  return { user, token: createToken(user) };
}

async function login({ email, password } = {}) {
  const invalid = new AppError(401, 'Invalid email or password.');
  if (!email || !password) throw invalid;

  const { rows } = await db.query(
    `SELECT ${USER_COLUMNS}, password_hash FROM users WHERE email = $1`,
    [String(email).trim().toLowerCase()]
  );
  const found = rows[0];
  // Same message whether the email or the password is wrong, so emails cannot be guessed.
  if (!found || !(await bcrypt.compare(String(password), found.password_hash))) throw invalid;

  const { password_hash: _hash, ...user } = found;
  return { user, token: createToken(user) };
}

async function getUser(id) {
  const { rows } = await db.query(
    `SELECT u.id, u.name, u.email, u.role, u.doctor_id AS "doctorId",
            d.name AS "doctorName", d.email AS "doctorEmail"
       FROM users u LEFT JOIN users d ON d.id = u.doctor_id
      WHERE u.id = $1`,
    [id]
  );
  if (rows.length === 0) throw new AppError(401, 'Your account no longer exists.');
  return rows[0];
}

/** A patient chooses which doctor can see their reports (empty email = remove). */
async function setDoctor(patientId, doctorEmail) {
  let doctorId = null;
  if (doctorEmail && String(doctorEmail).trim()) {
    const { rows } = await db.query(`SELECT id FROM users WHERE email = $1 AND role = 'doctor'`, [
      String(doctorEmail).trim().toLowerCase(),
    ]);
    if (rows.length === 0) {
      const message = 'No doctor account found with this email.';
      throw new AppError(404, message, { doctorEmail: message });
    }
    doctorId = rows[0].id;
  }
  await db.query('UPDATE users SET doctor_id = $1 WHERE id = $2', [doctorId, patientId]);
  return getUser(patientId);
}

module.exports = { register, login, getUser, setDoctor, validateRegistration };
