import mongoose from 'mongoose';

let mongod = null;

export const isDBConnected = () => mongoose.connection.readyState === 1;

export const connectDB = async () => {
  const uri = process.env.MONGODB_URI;

  // On Vercel serverless without an external MONGODB_URI, skip local DB/MemoryServer
  // so API endpoints respond immediately using seed data and live external APIs.
  if (process.env.VERCEL && !uri) {
    console.log('[Database] Serverless mode without MONGODB_URI — using live APIs and seed datasets.');
    return false;
  }

  const targetUri = uri || 'mongodb://127.0.0.1:27017/traverge';
  try {
    await mongoose.connect(targetUri, {
      serverSelectionTimeoutMS: 2000,
    });
    console.log(`[Database] MongoDB Connected to instance: ${mongoose.connection.host}`);
    return true;
  } catch (err) {
    if (process.env.VERCEL) {
      console.warn(`[Database] Serverless MongoDB unreachable (${err.message}). Using fallback datasets.`);
      return false;
    }

    console.warn(`[Database] Local MongoDB daemon not detected (${err.message}). Starting MongoMemoryServer...`);
    try {
      const { MongoMemoryServer } = await import('mongodb-memory-server');
      mongod = await MongoMemoryServer.create();
      const mongoUri = mongod.getUri();
      await mongoose.connect(mongoUri);
      console.log(`[Database] MongoMemoryServer connected at ${mongoUri}`);
      return true;
    } catch (fallbackErr) {
      console.error(`[Database] MongoMemoryServer notice: ${fallbackErr.message}`);
      return false;
    }
  }
};
