require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const { loadDb, pingDatabase } = require('./db');

const authRoutes = require('./routes/auth');
const publicRoutes = require('./routes/public');
const memberRoutes = require('./routes/member');
const adminRoutes = require('./routes/admin');

const app = express();
const PORT = process.env.PORT || 4000;

const corsOriginRaw = (process.env.CORS_ORIGIN || '*').trim();
const corsOrigin =
  corsOriginRaw === '*'
    ? '*'
    : corsOriginRaw.split(',').map((s) => s.trim()).filter(Boolean);

app.use(helmet());
app.use(
  cors({
    origin: corsOrigin,
    credentials: false,
  })
);
app.use(express.json({ limit: '10mb' }));

// Ensure DB initializes & seeds on boot
loadDb();

app.get('/api/health', async (req, res) => {
  try {
    const dbStatus = await pingDatabase();
    res.json({
      status: 'ok',
      service: 'forge-iron-gym-api',
      db: dbStatus,
      uptimeSeconds: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    console.error('Healthcheck DB ping failed:', err.message);
    res.status(503).json({
      status: 'degraded',
      service: 'forge-iron-gym-api',
      error: 'Database heartbeat failed',
      timestamp: new Date().toISOString(),
    });
  }
});

app.use('/api/auth', authRoutes);
app.use('/api/public', publicRoutes);
app.use('/api/member', memberRoutes);
app.use('/api/admin', adminRoutes);

app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ error: 'Internal server error' });
});

app.listen(PORT, () => {
  console.log(`Forge & Iron API listening on port ${PORT}`);
});
