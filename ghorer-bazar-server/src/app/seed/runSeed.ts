import mongoose from 'mongoose';
import path from 'path';
import fs from 'fs';
import config from '../config/index.js';
import { seedDatabaseIfEmpty } from './seedData.js';

async function main() {
  let memoryServer: any = null;
  let uri = config.database_url;
  if (!uri) {
    const { MongoMemoryServer } = await import('mongodb-memory-server');
    const dbPath = path.join(process.cwd(), '.local-mongo-data');
    fs.mkdirSync(dbPath, { recursive: true });
    memoryServer = await MongoMemoryServer.create({
      instance: { dbName: 'ghorer-bazar', dbPath, storageEngine: 'wiredTiger' },
    });
    uri = memoryServer.getUri();
  }
  await mongoose.connect(uri);
  await seedDatabaseIfEmpty();
  await mongoose.disconnect();
  if (memoryServer) await memoryServer.stop();
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
