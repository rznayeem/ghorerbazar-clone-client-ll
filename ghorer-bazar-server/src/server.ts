import mongoose from 'mongoose';
import path from 'path';
import fs from 'fs';
import app from './app.js';
import config from './app/config/index.js';
import { seedDatabaseIfEmpty } from './app/seed/seedData.js';

let memoryServer: any = null;

async function connectDatabase() {
  let uri = config.database_url;

  if (config.NODE_ENV === 'production') {
    if (!uri) {
      throw new Error('FATAL: DATABASE_URL must be configured when NODE_ENV=production');
    }
    if (config.jwt_access_secret.includes('change-in-production')) {
      throw new Error('FATAL: Set a strong custom JWT_ACCESS_SECRET in .env before running in production');
    }
  }

  if (!uri) {
    // Development convenience: auto-start persistent embedded MongoDB via mongodb-memory-server
    const { MongoMemoryServer } = await import('mongodb-memory-server');
    const dbPath = path.join(process.cwd(), '.local-mongo-data');
    fs.mkdirSync(dbPath, { recursive: true });
    memoryServer = await MongoMemoryServer.create({
      instance: {
        dbName: 'ghorer-bazar',
        dbPath,
        storageEngine: 'wiredTiger',
      },
    });
    uri = memoryServer.getUri();
    console.log(`[DB] Connected to persistent local embedded MongoDB (${dbPath})`);
  } else {
    console.log('[DB] Connecting to configured DATABASE_URL...');
  }

  await mongoose.connect(uri);
  console.log('[DB] Mongoose connected successfully');
}

async function bootstrap() {
  try {
    await connectDatabase();
    await seedDatabaseIfEmpty();

    const server = app.listen(config.port, () => {
      console.log(`🚀 Ghorer Bazar API Server running on http://localhost:${config.port}`);
    });

    const shutdown = async () => {
      server.close(async () => {
        await mongoose.disconnect();
        if (memoryServer) await memoryServer.stop();
        process.exit(0);
      });
    };

    process.on('SIGINT', shutdown);
    process.on('SIGTERM', shutdown);
  } catch (err) {
    console.error('[SERVER] Failed to start:', err);
    process.exit(1);
  }
}

bootstrap();
