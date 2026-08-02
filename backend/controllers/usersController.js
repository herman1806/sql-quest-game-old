//  backend/controllers/usersController.js — Players/users
const db = require('../../database/dbConfig');

exports.getAll = async (req, res, next) => {
  try {
    const [rows] = await db.query(
      'SELECT id, username, high_score AS highScore, created_at AS createdAt FROM users ORDER BY high_score DESC'
    );
    res.json({ users: rows });
  } catch (err) { next(err); }
};

exports.getById = async (req, res, next) => {
  try {
    const [rows] = await db.query(
      'SELECT id, username, high_score AS highScore, created_at AS createdAt FROM users WHERE id = ?',
      [req.params.id]
    );
    if (rows.length === 0) return res.status(404).json({ message: 'User not found.' });
    res.json({ user: rows[0] });
  } catch (err) { next(err); }
};

exports.update = async (req, res, next) => {
  try {
    const { username } = req.body;
    if (!username) return res.status(400).json({ message: 'username is required.' });
    const [result] = await db.query('UPDATE users SET username=? WHERE id=?', [username, req.params.id]);
    if (result.affectedRows === 0) return res.status(404).json({ message: 'User not found.' });
    res.json({ message: 'User updated.' });
  } catch (err) { next(err); }
};

exports.remove = async (req, res, next) => {
  try {
    const [result] = await db.query('DELETE FROM users WHERE id = ?', [req.params.id]);
    if (result.affectedRows === 0) return res.status(404).json({ message: 'User not found.' });
    res.json({ message: 'User deleted.' });
  } catch (err) { next(err); }
};
