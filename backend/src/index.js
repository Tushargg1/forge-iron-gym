require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const { initDb, pingDatabase } = require('./db');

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

// DB initializes inside startServer() before listening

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

async function startServer() {
  try {
    const info = await initDb();
    console.log(`Database ready (mode=${info.mode}, collections=${info.collections})`);
  } catch (err) {
    console.error('Database initialization failed:', err);
    process.exit(1);
  }
  app.listen(PORT, () => {
    console.log(`Forge & Iron API listening on port ${PORT}`);
  });
}

startServer();
