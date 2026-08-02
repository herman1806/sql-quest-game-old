//  backend/server.js — Express server entry point
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });

const express = require('express');
const cors    = require('cors');
const path    = require('path');
const routes  = require('./routes/apiRoutes');

const app  = express();
const PORT = process.env.PORT || 3000;

//Security headers (no extra deps)
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader(
    'Content-Security-Policy',
    "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data:; connect-src 'self';"
  );
  next();
});

//CORS
const allowedOrigins = (process.env.CLIENT_ORIGIN || '')
  .split(',')
  .map(o => o.trim())
  .filter(Boolean);

app.use(cors({
  origin: (origin, cb) => {
    // Allow requests with no origin (Postman, server-to-server, same-origin)
    if (!origin || allowedOrigins.length === 0 || allowedOrigins.includes('*')) {
      return cb(null, true);
    }
    if (allowedOrigins.includes(origin)) return cb(null, true);
    cb(new Error(`CORS: origin "${origin}" not allowed`));
  },
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true,
}));

//Body parsing
app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: false, limit: '10kb' }));

//Simple in-memory rate limiter (no extra deps)
const rateLimitMap = new Map();

function rateLimit({ windowMs = 60_000, max = 100, message = 'Too many requests, please try again later.' } = {}) {
  return (req, res, next) => {
    const key = req.ip;
    const now = Date.now();
    const entry = rateLimitMap.get(key) || { count: 0, resetAt: now + windowMs };

    if (now > entry.resetAt) {
      entry.count   = 0;
      entry.resetAt = now + windowMs;
    }

    entry.count += 1;
    rateLimitMap.set(key, entry);

    res.setHeader('X-RateLimit-Limit', max);
    res.setHeader('X-RateLimit-Remaining', Math.max(0, max - entry.count));
    res.setHeader('X-RateLimit-Reset', Math.ceil(entry.resetAt / 1000));

    if (entry.count > max) {
      return res.status(429).json({ message });
    }
    next();
  };
}

// Tight limit on auth endpoints
app.use('/api/auth', rateLimit({ windowMs: 15 * 60_000, max: 20, message: 'Too many auth attempts. Try again in 15 minutes.' }));
// General API limit
app.use('/api', rateLimit({ windowMs: 60_000, max: 120 }));

//Request logger (no morgan dep)
if (process.env.NODE_ENV !== 'test') {
  app.use((req, _res, next) => {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.path}`);
    next();
  });
}

//API routes
app.use('/api', routes);

//Health check
app.get('/health', (_req, res) => res.json({ status: 'ok', uptime: process.uptime() }));

//Serve frontend static files (AFTER api routes)
app.use(express.static(path.join(__dirname, '..'), {
  index: 'index.html',
  maxAge: process.env.NODE_ENV === 'production' ? '1d' : 0,
}));

// SPA catch-all — serve index.html for unmatched GET routes
app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api/')) return next();
  res.sendFile(path.join(__dirname, '..', 'index.html'));
});

//Global error handler
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, _next) => {
  if (err.message && err.message.startsWith('CORS:')) {
    return res.status(403).json({ message: err.message });
  }
  const status = err.status || err.statusCode || 500;
  const message =
    process.env.NODE_ENV === 'production' && status === 500
      ? 'Internal server error.'
      : err.message || 'Internal server error.';

  console.error(`[ERROR] ${status} — ${err.message}`);
  if (status === 500) console.error(err.stack);

  res.status(status).json({ message });
});

//Start
const server = app.listen(PORT, () => {
  console.log(`

      SQL Quest Game  —  v1.0.0
      Server running in [${(process.env.NODE_ENV || 'development').padEnd(11)}] mode

      Access Points:
      Home:        http://localhost:${PORT}/
      Login:       http://localhost:${PORT}/login
      Game:        http://localhost:${PORT}/game
      Dashboard:   http://localhost:${PORT}/dashboard

      API Base:    http://localhost:${PORT}/api
      Health:      http://localhost:${PORT}/health
  `);
});

module.exports = { app, server };