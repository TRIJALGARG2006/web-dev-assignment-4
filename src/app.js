const express = require('express');
const authRoutes = require('./routes/auth');
const noteRoutes = require('./routes/notes');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');

const createApp = () => {
  const app = express();

  app.use(express.json({ limit: '1mb' }));

  app.use((req, _res, next) => {
    console.log(`[http] ${req.method} ${req.originalUrl}`);
    next();
  });

  app.get('/health', (_req, res) => {
    res.status(200).json({
      status: 'ok',
      service: 'NodeSync Backend',
      author: 'Trijal Garg',
      rollNo: '2501010072',
      uptimeSeconds: Math.floor(process.uptime()),
    });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/notes', noteRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
};

module.exports = createApp;
