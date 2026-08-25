const express = require('express');
const cors = require('cors');
const authRoutes = require('./routes/auth');
const applicationRoutes = require('./routes/applications');
const importRoutes = require('./routes/import');
const { errorHandler } = require('./middleware/errorHandler');

const app = express();

app.use(cors());
app.use(express.json({ limit: '5mb' })); // generous limit for bulk import payloads

app.get('/health', (req, res) => res.json({ status: 'ok' }));

app.use('/auth', authRoutes);
app.use('/applications', applicationRoutes);
app.use('/postings', require('./routes/postings'));
app.use('/import', importRoutes);
app.use('/nudge-logs', require('./routes/nudgeLogs'));

app.use((req, res) => res.status(404).json({ error: 'Not found' }));
app.use(errorHandler);

module.exports = app;
