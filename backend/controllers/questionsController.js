// ============================================================
//  backend/controllers/questionsController.js
// ============================================================
const db = require('../../database/dbConfig');

/* GET /api/questions?difficulty=easy */
exports.getAll = async (req, res, next) => {
  try {
    const { difficulty } = req.query;
    let query  = 'SELECT * FROM questions';
    const params = [];

    if (difficulty && ['easy', 'normal', 'hard'].includes(difficulty)) {
      query += ' WHERE difficulty = ?';
      params.push(difficulty);
    }
 
    query += ' ORDER BY RAND()';          // shuffle every request

    const [rows] = await db.query(query, params);
    res.json({ questions: rows });
  } catch (err) {
    next(err);
  }
};

/* POST /api/questions */
exports.create = async (req, res, next) => {
  try {
    const { difficulty, question, answer, hint, schema_html, points } = req.body;

    if (!difficulty || !question || !answer)
      return res.status(400).json({ message: 'difficulty, question, and answer are required.' });

    if (!['easy', 'normal', 'hard'].includes(difficulty))
      return res.status(400).json({ message: 'difficulty must be easy, normal, or hard.' });

    const [result] = await db.query(
      'INSERT INTO questions (difficulty, question, answer, hint, schema_html, points) VALUES (?, ?, ?, ?, ?, ?)',
      [difficulty, question, answer, hint || null, schema_html || null, points || 100]
    );

    res.status(201).json({ message: 'Question created.', id: result.insertId });
  } catch (err) {
    next(err);
  }
};

/* PUT /api/questions/:id */
exports.update = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { difficulty, question, answer, hint, schema_html, points } = req.body;

    const [result] = await db.query(
      'UPDATE questions SET difficulty=?, question=?, answer=?, hint=?, schema_html=?, points=? WHERE id=?',
      [difficulty, question, answer, hint || null, schema_html || null, points || 100, id]
    );

    if (result.affectedRows === 0)
      return res.status(404).json({ message: 'Question not found.' });

    res.json({ message: 'Question updated.' });
  } catch (err) {
    next(err);
  }
};

/* DELETE /api/questions/:id */
exports.remove = async (req, res, next) => {
  try {
    const { id } = req.params;
    const [result] = await db.query('DELETE FROM questions WHERE id = ?', [id]);

    if (result.affectedRows === 0)
      return res.status(404).json({ message: 'Question not found.' });

    res.json({ message: 'Question deleted.' });
  } catch (err) {
    next(err);
  }
};
