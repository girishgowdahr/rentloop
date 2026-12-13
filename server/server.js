import http from 'http';
import { Server as SocketIOServer } from 'socket.io';
import { createApp } from './app.js';
import { connectDB } from './config/db.js';
import { ensureDefaultCategories } from './config/ensureCategories.js';
import { ensureDemoUsers } from './config/ensureDemoUsers.js';
import { env, corsOriginHandler } from './config/env.js';
import { registerSocketHandlers } from './sockets/socketHandler.js';
import { setSocketIO } from './services/notificationService.js';

const startServer = async () => {
  try {
    await connectDB();
    console.log('Connected to MongoDB');
    await ensureDefaultCategories();
    await ensureDemoUsers();

    const app = createApp();
    const httpServer = http.createServer(app);

    const io = new SocketIOServer(httpServer, {
      cors: {
        origin: corsOriginHandler,
        credentials: true,
      },
    });

    setSocketIO(io);
    registerSocketHandlers(io);

    httpServer.listen(env.port, () => {
      console.log(`RentLoop server running on http://localhost:${env.port} (${env.nodeEnv})`);
    });
  } catch (err) {
    console.error('Failed to start RentLoop server:', err);
    process.exit(1);
  }
};

startServer();
