const pool = require('../config/db');

const getAllStreams = async (req, res, next) => {
  try {
    const result = await pool.query(`
      SELECT cs.*, COUNT(s.id)::int AS student_count
      FROM class_streams cs
      LEFT JOIN students s ON s.class_stream_id = cs.id AND s.status = 'Active'
      GROUP BY cs.id
      ORDER BY cs.name
    `);
    res.json({ success: true, data: result.rows });
  } catch (err) { next(err); }
};

const getStreamById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const stream = await pool.query('SELECT * FROM class_streams WHERE id = $1', [id]);
    if (!stream.rows.length) return res.status(404).json({ success: false, message: 'Stream not found' });

    const subjects = await pool.query(`
      SELECT sub.* FROM subjects sub
      JOIN stream_subjects ss ON ss.subject_id = sub.id
      WHERE ss.class_stream_id = $1 ORDER BY sub.name
    `, [id]);

    const students = await pool.query(`
      SELECT id, admission_number, first_name, last_name, gender, status
      FROM students WHERE class_stream_id = $1 ORDER BY last_name, first_name
    `, [id]);

    res.json({ success: true, data: { ...stream.rows[0], subjects: subjects.rows, students: students.rows } });
  } catch (err) { next(err); }
};

const createStream = async (req, res, next) => {
  try {
    const { name, description, academic_year } = req.body;
    if (!name) return res.status(400).json({ success: false, message: 'Stream name is required' });

    const exists = await pool.query('SELECT id FROM class_streams WHERE name = $1', [name]);
    if (exists.rows.length) return res.status(409).json({ success: false, message: 'A stream with this name already exists' });

    const result = await pool.query(
      `INSERT INTO class_streams (name, description, academic_year) VALUES ($1, $2, $3) RETURNING *`,
      [name.trim(), description || null, academic_year || '2024/2025']
    );
    res.status(201).json({ success: true, data: result.rows[0] });
  } catch (err) { next(err); }
};

const updateStream = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { name, description, academic_year } = req.body;

    const stream = await pool.query('SELECT id FROM class_streams WHERE id = $1', [id]);
    if (!stream.rows.length) return res.status(404).json({ success: false, message: 'Stream not found' });

    if (name) {
      const conflict = await pool.query('SELECT id FROM class_streams WHERE name = $1 AND id != $2', [name, id]);
      if (conflict.rows.length) return res.status(409).json({ success: false, message: 'A stream with this name already exists' });
    }

    const result = await pool.query(`
      UPDATE class_streams SET
        name = COALESCE($1, name),
        description = COALESCE($2, description),
        academic_year = COALESCE($3, academic_year),
        updated_at = NOW()
      WHERE id = $4 RETURNING *
    `, [name, description, academic_year, id]);

    res.json({ success: true, data: result.rows[0] });
  } catch (err) { next(err); }
};

const deleteStream = async (req, res, next) => {
  try {
    const { id } = req.params;
    const stream = await pool.query('SELECT id FROM class_streams WHERE id = $1', [id]);
    if (!stream.rows.length) return res.status(404).json({ success: false, message: 'Stream not found' });

    await pool.query('DELETE FROM class_streams WHERE id = $1', [id]);
    res.json({ success: true, message: 'Stream deleted successfully' });
  } catch (err) { next(err); }
};

module.exports = { getAllStreams, getStreamById, createStream, updateStream, deleteStream };
