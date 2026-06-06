const pool = require('../config/db');

const getAllStudents = async (req, res, next) => {
  try {
    const { stream_id, status, search } = req.query;
    let query = `
      SELECT s.*, cs.name AS stream_name
      FROM students s
      LEFT JOIN class_streams cs ON cs.id = s.class_stream_id
      WHERE 1=1
    `;
    const params = [];
    let i = 1;

    if (stream_id) { query += ` AND s.class_stream_id = $${i++}`; params.push(stream_id); }
    if (status) { query += ` AND s.status = $${i++}`; params.push(status); }
    if (search) {
      query += ` AND (s.first_name ILIKE $${i} OR s.last_name ILIKE $${i} OR s.admission_number ILIKE $${i})`;
      params.push(`%${search}%`); i++;
    }

    query += ' ORDER BY cs.name, s.last_name, s.first_name';
    const result = await pool.query(query, params);
    res.json({ success: true, data: result.rows });
  } catch (err) { next(err); }
};

const getStudentById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const student = await pool.query(`
      SELECT s.*, cs.name AS stream_name
      FROM students s
      LEFT JOIN class_streams cs ON cs.id = s.class_stream_id
      WHERE s.id = $1
    `, [id]);

    if (!student.rows.length) return res.status(404).json({ success: false, message: 'Student not found' });

    const assessments = await pool.query(`
      SELECT a.*, sub.name AS subject_name, sub.code AS subject_code,
             (a.exam_score + a.cat_score) AS total_score
      FROM assessments a
      JOIN subjects sub ON sub.id = a.subject_id
      WHERE a.student_id = $1
      ORDER BY sub.name
    `, [id]);

    res.json({ success: true, data: { ...student.rows[0], assessments: assessments.rows } });
  } catch (err) { next(err); }
};

const createStudent = async (req, res, next) => {
  try {
    const {
      admission_number, first_name, last_name, date_of_birth,
      gender, class_stream_id, parent_name, parent_phone,
      parent_email, address, enrollment_date, status
    } = req.body;

    if (!admission_number || !first_name || !last_name) {
      return res.status(400).json({ success: false, message: 'Admission number, first name, and last name are required' });
    }

    const exists = await pool.query('SELECT id FROM students WHERE admission_number = $1', [admission_number]);
    if (exists.rows.length) return res.status(409).json({ success: false, message: 'A student with this admission number already exists' });

    if (class_stream_id) {
      const stream = await pool.query('SELECT id FROM class_streams WHERE id = $1', [class_stream_id]);
      if (!stream.rows.length) return res.status(400).json({ success: false, message: 'Class stream not found' });
    }

    const result = await pool.query(`
      INSERT INTO students (admission_number, first_name, last_name, date_of_birth, gender,
        class_stream_id, parent_name, parent_phone, parent_email, address, enrollment_date, status)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) RETURNING *
    `, [
      admission_number.trim(), first_name.trim(), last_name.trim(),
      date_of_birth || null, gender || null, class_stream_id || null,
      parent_name || null, parent_phone || null, parent_email || null,
      address || null, enrollment_date || new Date().toISOString().split('T')[0],
      status || 'Active'
    ]);

    res.status(201).json({ success: true, data: result.rows[0] });
  } catch (err) { next(err); }
};

const updateStudent = async (req, res, next) => {
  try {
    const { id } = req.params;
    const student = await pool.query('SELECT id FROM students WHERE id = $1', [id]);
    if (!student.rows.length) return res.status(404).json({ success: false, message: 'Student not found' });

    const {
      first_name, last_name, date_of_birth, gender, class_stream_id,
      parent_name, parent_phone, parent_email, address, status
    } = req.body;

    const result = await pool.query(`
      UPDATE students SET
        first_name = COALESCE($1, first_name),
        last_name = COALESCE($2, last_name),
        date_of_birth = COALESCE($3, date_of_birth),
        gender = COALESCE($4, gender),
        class_stream_id = COALESCE($5, class_stream_id),
        parent_name = COALESCE($6, parent_name),
        parent_phone = COALESCE($7, parent_phone),
        parent_email = COALESCE($8, parent_email),
        address = COALESCE($9, address),
        status = COALESCE($10, status),
        updated_at = NOW()
      WHERE id = $11 RETURNING *
    `, [first_name, last_name, date_of_birth, gender, class_stream_id, parent_name, parent_phone, parent_email, address, status, id]);

    res.json({ success: true, data: result.rows[0] });
  } catch (err) { next(err); }
};

const deleteStudent = async (req, res, next) => {
  try {
    const { id } = req.params;
    const student = await pool.query('SELECT id FROM students WHERE id = $1', [id]);
    if (!student.rows.length) return res.status(404).json({ success: false, message: 'Student not found' });

    await pool.query('DELETE FROM students WHERE id = $1', [id]);
    res.json({ success: true, message: 'Student deleted successfully' });
  } catch (err) { next(err); }
};

const getStudentsByStream = async (req, res, next) => {
  try {
    const { stream_id } = req.params;
    const result = await pool.query(`
      SELECT s.*, cs.name AS stream_name
      FROM students s
      LEFT JOIN class_streams cs ON cs.id = s.class_stream_id
      WHERE s.class_stream_id = $1
      ORDER BY s.last_name, s.first_name
    `, [stream_id]);
    res.json({ success: true, data: result.rows });
  } catch (err) { next(err); }
};

module.exports = { getAllStudents, getStudentById, createStudent, updateStudent, deleteStudent, getStudentsByStream };
