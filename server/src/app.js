const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const cookieParser = require('cookie-parser');
const env = require('./config/env');
const { attachUser } = require('./middleware/auth');
const { notFound, errorHandler } = require('./middleware/error');

const app = express();
app.set('trust proxy', 1);
// Allow the configured UI origin(s). `*` reflect-any-origin; otherwise allow
// only the explicit host list. credentials:true is required for the auth cookie.
const corsOrigin = env.CLIENT_ORIGINS.includes('*')
  ? true
  : (origin, cb) => cb(null, origin && env.CLIENT_ORIGINS.includes(origin));
app.use(cors({ origin: corsOrigin, credentials: true }));
app.use(express.json({ limit: '6mb' }));
app.use(cookieParser());
if (env.NODE_ENV !== 'test') app.use(morgan('dev'));
app.use(attachUser);

app.get('/api/health', (_req, res) =>
  res.json({ ok: true, name: 'NSS MMMUT API', time: new Date().toISOString() })
);

app.use('/api/images', require('./routes/image.routes'));

app.use('/api/auth', require('./routes/auth.routes'));
app.use('/api', require('./routes/public.routes'));
app.use('/api/events', require('./routes/event.routes'));
app.use('/api/student', require('./routes/student.routes'));
app.use('/api/campaigns', require('./routes/campaign.routes'));
app.use('/api/contributions', require('./routes/contribution.routes'));
// Public AAYANSH'26 donation drive — pledges, payment confirmation and status
// lookup. No sign-in: the donor's own details on the form are the record.
app.use('/api/donations', require('./routes/donation.routes'));
app.use('/api/leaderboard', require('./routes/leaderboard.routes'));
app.use('/api/admin', require('./routes/admin.routes'));

app.use(notFound);
app.use(errorHandler);

module.exports = app;
