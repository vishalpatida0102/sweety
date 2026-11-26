const express = require('express');
const cors = require('cors');
const config = require('./config');
const { SLOTS } = require('./utils/slots');
const { notFound, errorHandler } = require('./middleware/errorHandler');

const app = express();

app.use(cors({ origin: config.clientOrigin }));
app.use(express.json({ limit: '10kb' }));

app.get('/api/health', (req, res) => res.json({ status: 'ok' }));
app.get('/api/slots', (req, res) => res.json({ slots: SLOTS }));

app.use('/api/auth', require('./routes/auth'));
app.use('/api/readings', require('./routes/readings'));
app.use('/api/reports', require('./routes/reports'));
app.use('/api/doctor', require('./routes/doctor'));

// Express 5 forwards errors thrown in async handlers to here automatically.
app.use(notFound);
app.use(errorHandler);

module.exports = app;
