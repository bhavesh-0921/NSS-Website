const env = require('./config/env');
const { connectDB } = require('./config/db');
const app = require('./app');
const { seedIfEmpty } = require('./seed/seed');

(async () => {
  await connectDB();
  await seedIfEmpty(); // seeds demo data on first boot (in-memory dev DB)
  app.listen(env.PORT, () => {
    console.log(`[api] NSS MMMUT API listening on http://localhost:${env.PORT}`);
  });
})().catch((e) => {
  console.error('Fatal startup error:', e);
  process.exit(1);
});
