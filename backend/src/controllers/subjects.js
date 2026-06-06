const pool = require('../config/db');

const getAllSubjects = async (req, res, next) => {
  try {
    const result = await pool.query('SELECT * FROM subjects ORDER BY name');
    res.json({ success: true, data: result.rows });
  } catch (err) { next(err); }
};

const getSubjectById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const subject = await pool.query('SELECT * FROM subjects WHERE id = $1', [id]);
    if (!subject.rows.length) return res.status(404).json({ success: false, message: 'Subject not found' });

    const streams = await pool.query(`
      SELECT cs.* FROM class_streams cs
      JOIN stream_subjects ss ON ss.class_stream_id = cs.id
      WHERE ss.subject_id = $1 ORDER BY cs.name
    `, [id]);

    res.json({ success: true, data: { ...subject.rows[0], streams: streams.rows } });
  } catch (err) { next(err); }
};

const createSubject = async (req, res, next) => {
  try {
    const { name, code, description } = req.body;
    if (!name || !code) return res.status(400).json({ success: false, message: 'Name and code are required' });

    const exists = await pool.query('SELECT id FROM subjects WHERE code = $1', [code.toUpperCase()]);
    if (exists.rows.length) return res.status(409).json({ success: false, message: 'A subject with this code already exists' });

    const result = await pool.query(
      'INSERT INTO subjects (name, code, description) VALUES ($1, $2, $3) RETURNING *',
      [name.trim(), code.toUpperCase().trim(), description || null]
    );
    res.status(201).json({ success: true, data: result.rows[0] });
  } catch (err) { next(err); }
};

const updateSubject = async (req, res, next) => {
  try {
    const { id } = req.params;
    const subject = await pool.query('SELECT id FROM subjects WHERE id = $1', [id]);
    if (!subject.rows.length) return res.status(404).json({ success: false, message: 'Subject not found' });

    const { name, code, description } = req.body;
    if (code) {
      const conflict = await pool.query('SELECT id FROM subjects WHERE code = $1 AND id != $2', [code.toUpperCase(), id]);
      if (conflict.rows.length) return res.status(409).json({ success: false, message: 'A subject with this code already exists' });
    }

    const result = await pool.query(`
      UPDATE subjects SET
        name = COALESCE($1, name),
        code = COALESCE($2, code),
        description = COALESCE($3, description),
        updated_at = NOW()
      WHERE id = $4 RETURNING *
    `, [name, code ? code.toUpperCase() : null, description, id]);

    res.json({ success: true, data: result.rows[0] });
  } catch (err) { next(err); }
};

const deleteSubject = async (req, res, next) => {
  try {
    const { id } = req.params;
    const subject = await pool.query('SELECT id FROM subjects WHERE id = $1', [id]);
    if (!subject.rows.length) return res.status(404).json({ success: false, message: 'Subject not found' });

    await pool.query('DELETE FROM subjects WHERE id = $1', [id]);
    res.json({ success: true, message: 'Subject deleted successfully' });
  } catch (err) { next(err); }
};

const assignSubjectToStream = async (req, res, next) => {
  try {
    const { stream_id, subject_id } = req.body;
    if (!stream_id || !subject_id) return res.status(400).json({ success: false, message: 'stream_id and subject_id are required' });

    const stream = await pool.query('SELECT id FROM class_streams WHERE id = $1', [stream_id]);
    if (!stream.rows.length) return res.status(404).json({ success: false, message: 'Stream not found' });

    const subject = await pool.query('SELECT id FROM subjects WHERE id = $1', [subject_id]);
    if (!subject.rows.length) return res.status(404).json({ success: false, message: 'Subject not found' });

    const exists = await pool.query(
      'SELECT id FROM stream_subjects WHERE class_stream_id = $1 AND subject_id = $2', [stream_id, subject_id]
    );
    if (exists.rows.length) return res.status(409).json({ success: false, message: 'Subject already assigned to this stream' });

    const result = await pool.query(
      'INSERT INTO stream_subjects (class_stream_id, subject_id) VALUES ($1, $2) RETURNING *',
      [stream_id, subject_id]
    );
    res.status(201).json({ success: true, data: result.rows[0] });
  } catch (err) { next(err); }
};

const removeSubjectFromStream = async (req, res, next) => {
  try {
    const { stream_id, subject_id } = req.params;
    await pool.query('DELETE FROM stream_subjects WHERE class_stream_id = $1 AND subject_id = $2', [stream_id, subject_id]);
    res.json({ success: true, message: 'Subject removed from stream' });
  } catch (err) { next(err); }
};

module.exports = { getAllSubjects, getSubjectById, createSubject, updateSubject, deleteSubject, assignSubjectToStream, removeSubjectFromStream };
