//  backend/routes/apiRoutes.js — All API routes

const express        = require('express');
const router         = express.Router();
const authMW         = require('../middleware/authMiddleware');

const authCtrl       = require('../controllers/authController');
const dashboardCtrl  = require('../controllers/dashboardController');
const questionsCtrl  = require('../controllers/questionsController');
const sessionsCtrl   = require('../controllers/sessionsController');
const aiCtrl         = require('../controllers/aiController');

// Lightweight per-IP limiter dedicated to the AI endpoints — separate from
// any other API limiting since these calls cost Groq API credits.
const aiRateLimitMap = new Map();
function aiRateLimit(req, res, next) {
  const key      = req.ip;
  const now      = Date.now();
  const windowMs = 60_000;
  const max      = 20;

  const entry = aiRateLimitMap.get(key) || { count: 0, resetAt: now + windowMs };
  if (now > entry.resetAt) {
    entry.count   = 0;
    entry.resetAt = now + windowMs;
  }
  entry.count += 1;
  aiRateLimitMap.set(key, entry);

  if (entry.count > max) {
    return res.status(429).json({ message: 'Too many AI requests. Please slow down.' });
  }
  next();
}

/* Public routes — no auth required */
router.post('/auth/register', authCtrl.register);
router.post('/auth/login',    authCtrl.login);
router.post('/auth/logout',   authCtrl.logout);
router.get('/leaderboard',    dashboardCtrl.getLeaderboard);  // guests can view leaderboard

/* AI proxy — public since guests can play too, but rate-limited per IP */
router.post('/ai/chat',     aiRateLimit, aiCtrl.chat);
router.post('/ai/complete', aiRateLimit, aiCtrl.complete);

/* Protected routes — JWT required */
router.use(authMW.verifyToken);

router.get('/dashboard/stats', dashboardCtrl.getStats);

/* Questions pool */
router.get('/questions',        questionsCtrl.getAll);
router.post('/questions',       questionsCtrl.create);
router.put('/questions/:id',    questionsCtrl.update);
router.delete('/questions/:id', questionsCtrl.remove);

/* Game sessions / score history */
router.get('/sessions',         sessionsCtrl.getAll);
router.post('/sessions',        sessionsCtrl.create);

module.exports = router;
