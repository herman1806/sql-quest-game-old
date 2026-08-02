// ============================================================
//  backend/controllers/dashboardController.js
// ============================================================
const db = require('../../database/dbConfig');

/* GET /api/dashboard/stats */
exports.getStats = async (req, res, next) => {
  try {
    const [[{ totalUsers }]]      = await db.query('SELECT COUNT(*) AS totalUsers FROM users');
    const [[{ totalQuestions }]]  = await db.query('SELECT COUNT(*) AS totalQuestions FROM questions');
    const [[{ totalGamesPlayed }]] = await db.query('SELECT COUNT(*) AS totalGamesPlayed FROM game_sessions');
    const [[{ averageScore }]]    = await db.query('SELECT COALESCE(AVG(score), 0) AS averageScore FROM game_sessions');

    res.json({
      totalUsers,
      totalQuestions,
      totalGamesPlayed,
      averageScore: Math.round(averageScore),
    });
  } catch (err) {
    next(err);
  }
};

/* GET /api/leaderboard
   Ranked by cumulative points earned across every game a player has ever
   played (SUM of game_sessions.score), not just their single best run. */
exports.getLeaderboard = async (req, res, next) => {
  try {
    const [rows] = await db.query(
      `SELECT u.username, COALESCE(SUM(gs.score), 0) AS totalScore
      FROM   users u
      JOIN   game_sessions gs ON gs.user_id = u.id
      GROUP  BY u.id, u.username
      ORDER  BY totalScore DESC
      LIMIT  10`
    );
    res.json({ leaderboard: rows });
  } catch (err) {
    next(err);
  }
};
