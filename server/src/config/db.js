const mongoose = require('mongoose');
const env = require('./env');

// In-memory DB (dev/demo): the server hosts it on a pinned port so that
// `npm run seed` / `npm run smoke` can connect to the SAME instance.
let memServer = null;

async function connectDB() {
  if (env.USE_MEMORY_DB || !env.MONGODB_URI) {
    if (env.NODE_ENV === 'production') {
      throw new Error('MONGODB_URI must be set in production (USE_MEMORY_DB is dev-only)');
    }
    const sharedUri = 'mongodb://127.0.0.1:27017/nss-mmmut?directConnection=true';
    try {
      await mongoose.connect(sharedUri, { serverSelectionTimeoutMS: 1500 });
      console.log('[db] Connected to shared in-memory MongoDB on :27017');
      return;
    } catch {
      const { MongoMemoryServer } = require('mongodb-memory-server');
      console.warn('[db] Starting in-memory MongoDB (dev only) — data resets on restart, run `npm run seed`.');
      memServer = await MongoMemoryServer.create({ instance: { port: 27017, ip: '127.0.0.1' } });
      await mongoose.connect('mongodb://127.0.0.1:27017/nss-mmmut?directConnection=true');
      console.log('[db] Connected to in-memory MongoDB on :27017');
      return;
    }
  }

  await mongoose.connect(env.MONGODB_URI);
  console.log(`[db] Connected to MongoDB (${mongoose.connection.name})`);
}

module.exports = { connectDB, mongoose };
