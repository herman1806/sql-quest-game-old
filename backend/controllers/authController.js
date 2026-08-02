//  backend/controllers/authController.js
const bcrypt = require('bcryptjs');
const jwt    = require('jsonwebtoken');
const db     = require('../../database/dbConfig');

const JWT_SECRET = process.env.JWT_SECRET;
const JWT_EXPIRY = process.env.JWT_EXPIRY || '7d';

if (!JWT_SECRET || JWT_SECRET === 'your_super_secret_key_here') {
  console.warn('[WARN] JWT_SECRET is not set or is the default placeholder. Set a strong secret in .env!');
}

function signToken(payload) {
  return jwt.sign(payload, JWT_SECRET || 'changeme_dev_only', { expiresIn: JWT_EXPIRY });
}

/* POST /api/auth/register */
exports.register = async (req, res, next) => {
  try {
    const { username, password } = req.body;
    if (!username || !password)
      return res.status(400).json({ message: 'Username and password are required.' });

    if (username.length < 3 || username.length > 20)
      return res.status(400).json({ message: 'Username must be 3–20 characters.' });

    if (!/^[a-zA-Z0-9_]+$/.test(username))
      return res.status(400).json({ message: 'Username may only contain letters, numbers, and underscores.' });

    if (password.length < 4)
      return res.status(400).json({ message: 'Password must be at least 4 characters.' });

    // Check if username is already taken
    const [existing] = await db.query('SELECT id FROM users WHERE username = ?', [username]);
    if (existing.length > 0)
      return res.status(409).json({ message: 'Username already taken.' });

    const hash  = await bcrypt.hash(password, 12);
    const [result] = await db.query(
      'INSERT INTO users (username, password) VALUES (?, ?)',
      [username, hash]
    );

    const token = signToken({ id: result.insertId, username });
    res.status(201).json({ token, username });
  } catch (err) {
    next(err);
  }
};

/* POST /api/auth/login */
exports.login = async (req, res, next) => {
  try {
    const { username, password } = req.body;
    if (!username || !password)
      return res.status(400).json({ message: 'Username and password are required.' });

    const [rows] = await db.query('SELECT * FROM users WHERE username = ?', [username]);
    if (rows.length === 0)
      return res.status(401).json({ message: 'Invalid username or password.' });

    const user  = rows[0];
    const match = await bcrypt.compare(password, user.password);
    if (!match)
      return res.status(401).json({ message: 'Invalid username or password.' });

    const token = signToken({ id: user.id, username: user.username });
    res.json({ token, username: user.username, highScore: user.high_score });
  } catch (err) {
    next(err);
  }
};

/* POST /api/auth/logout */
exports.logout = (_req, res) => {
  // JWT is stateless — the client drops the token.
  // Optionally implement a token blacklist here for tighter security.
  res.json({ message: 'Logged out.' });
};
