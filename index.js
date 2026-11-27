const http = require('http');
const { Server } = require('socket.io');
const { env, validateEnv } = require('./src/config/env');
const { connectDatabase, disconnectDatabase } = require('./src/config/db');
const createApp = require('./src/app');
const { registerChatHandlers } = require('./src/sockets/chatSocket');

const bootstrap = async () => {
  validateEnv();
  await connectDatabase(env.mongoUri);

  const app = createApp();
  const httpServer = http.createServer(app);
  const io = new Server(httpServer, {
    cors: { origin: env.corsOrigin },
  });

  registerChatHandlers(io);

  httpServer.listen(env.port, () => {
    console.log(`[server] NodeSync running at http://localhost:${env.port}`);
  });

  const shutdown = async (signal) => {
    console.log(`[server] Received ${signal}, shutting down gracefully...`);
    httpServer.close(async () => {
      await disconnectDatabase();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
};

bootstrap().catch((err) => {
  console.error('[startup] Failed to start application:', err.message);
  process.exit(1);
});
