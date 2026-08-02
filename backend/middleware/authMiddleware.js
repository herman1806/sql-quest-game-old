//  backend/middleware/authMiddleware.js — JWT guard
const jwt = require('jsonwebtoken');

exports.verifyToken = (req, res, next) => {
  const auth  = req.headers['authorization'] || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7) : null;

  if (!token) return res.status(401).json({ message: 'No token provided.' });

  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET || 'changeme');
    next();
  } catch {
    res.status(401).json({ message: 'Invalid or expired token.' });
  }
};