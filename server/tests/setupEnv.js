// Runs before every test file: use the test database (see TEST_DATABASE_URL).
process.env.NODE_ENV = 'test';
require('dotenv').config();
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-secret';
