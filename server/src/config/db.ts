import mongoose from 'mongoose';
import { env } from './env.js';
import { logger } from './logger.js';

let memoryServer: { stop: () => Promise<boolean | void> } | null = null;

export async function connectDB(): Promise<void> {
  let uri = env.MONGODB_URI;

  if (env.USE_MEMORY_MONGO) {
    const pkg = 'mongodb-memory-server';
    const { MongoMemoryServer } = (await import(pkg)) as {
      MongoMemoryServer: {
        create: () => Promise<{ getUri: () => string; stop: () => Promise<boolean | void> }>;
      };
    };
    const mongod = await MongoMemoryServer.create();
    memoryServer = mongod;
    uri = mongod.getUri();
    logger.info({ uri }, 'Started in-memory MongoDB server for development');
  }

  mongoose.set('strictQuery', true);
  await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 8000,
  });

  logger.info('Connected to MongoDB');
}

export async function disconnectDB(): Promise<void> {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}
