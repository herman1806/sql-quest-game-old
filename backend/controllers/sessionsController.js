//  backend/controllers/sessionsController.js

const db = require('../../database/dbConfig');

/* GET /api/sessions — fetch calling user's session history */
exports.getAll = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const [rows] = await db.query(
      `SELECT id, score, difficulty, correct_count AS correctCount, total_questions AS totalQuestions, played_at AS playedAt
      FROM   game_sessions
      WHERE  user_id = ?
      ORDER  BY played_at DESC
      LIMIT  50`,
      [userId]
    );
    res.json({ sessions: rows });
  } catch (err) {
    next(err);
  }
};

/* POST /api/sessions — save a completed game */
exports.create = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { score, difficulty, correctCount, totalQuestions } = req.body;

    if (score === undefined || !difficulty)
      return res.status(400).json({ message: 'score and difficulty are required.' });

    if (!['easy', 'normal', 'hard'].includes(difficulty))
      return res.status(400).json({ message: 'difficulty must be easy, normal, or hard.' });

    // Save session
    const [result] = await db.query(
      `INSERT INTO game_sessions (user_id, score, difficulty, correct_count, total_questions) VALUES (?, ?, ?, ?, ?)`,
      [userId, score, difficulty, correctCount || 0, totalQuestions || 0]
    );

    // Update high score if this session beats it
    await db.query(
      'UPDATE users SET high_score = ? WHERE id = ? AND high_score < ?',
      [score, userId, score]
    );

    res.status(201).json({ message: 'Session saved.', id: result.insertId });
  } catch (err) {
    next(err);
  }
};