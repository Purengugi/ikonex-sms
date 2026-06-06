const pool = require('../config/db');

const getGrade = async (client, totalScore) => {
  const result = await client.query(
    'SELECT grade, remarks FROM grading_scales WHERE $1 >= min_score AND $1 <= max_score LIMIT 1',
    [totalScore]
  );
  return result.rows[0] || { grade: 'N/A', remarks: 'Ungraded' };
};

const recordScore = async (req, res, next) => {
  try {
    const { student_id, subject_id, class_stream_id, exam_score, cat_score, term, academic_year, remarks } = req.body;

    if (!student_id || !subject_id || !class_stream_id) {
      return res.status(400).json({ success: false, message: 'student_id, subject_id, and class_stream_id are required' });
    }

    if (exam_score !== undefined && (exam_score < 0 || exam_score > 100)) {
      return res.status(400).json({ success: false, message: 'Exam score must be between 0 and 100' });
    }
    if (cat_score !== undefined && (cat_score < 0 || cat_score > 40)) {
      return res.status(400).json({ success: false, message: 'CAT score must be between 0 and 40' });
    }

    const duplicate = await pool.query(
      'SELECT id FROM assessments WHERE student_id = $1 AND subject_id = $2 AND term = $3 AND academic_year = $4',
      [student_id, subject_id, term || 'Term 1', academic_year || '2024/2025']
    );
    if (duplicate.rows.length) {
      return res.status(409).json({ success: false, message: 'Score already recorded. Use the update endpoint to modify it.' });
    }

    const result = await pool.query(`
      INSERT INTO assessments (student_id, subject_id, class_stream_id, exam_score, cat_score, term, academic_year, remarks)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *
    `, [student_id, subject_id, class_stream_id, exam_score || 0, cat_score || 0, term || 'Term 1', academic_year || '2024/2025', remarks || null]);

    res.status(201).json({ success: true, data: result.rows[0] });
  } catch (err) { next(err); }
};

const updateScore = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { exam_score, cat_score, remarks } = req.body;

    const assessment = await pool.query('SELECT id FROM assessments WHERE id = $1', [id]);
    if (!assessment.rows.length) return res.status(404).json({ success: false, message: 'Assessment record not found' });

    if (exam_score !== undefined && (exam_score < 0 || exam_score > 100)) {
      return res.status(400).json({ success: false, message: 'Exam score must be between 0 and 100' });
    }
    if (cat_score !== undefined && (cat_score < 0 || cat_score > 40)) {
      return res.status(400).json({ success: false, message: 'CAT score must be between 0 and 40' });
    }

    const result = await pool.query(`
      UPDATE assessments SET
        exam_score = COALESCE($1, exam_score),
        cat_score = COALESCE($2, cat_score),
        remarks = COALESCE($3, remarks),
        updated_at = NOW()
      WHERE id = $4 RETURNING *
    `, [exam_score, cat_score, remarks, id]);

    res.json({ success: true, data: result.rows[0] });
  } catch (err) { next(err); }
};

const getStudentResults = async (req, res, next) => {
  try {
    const { student_id } = req.params;
    const { term, academic_year } = req.query;

    const student = await pool.query(
      'SELECT s.*, cs.name AS stream_name FROM students s LEFT JOIN class_streams cs ON cs.id = s.class_stream_id WHERE s.id = $1',
      [student_id]
    );
    if (!student.rows.length) return res.status(404).json({ success: false, message: 'Student not found' });

    let query = `
      SELECT a.*, sub.name AS subject_name, sub.code AS subject_code,
             (a.exam_score + a.cat_score) AS total_score
      FROM assessments a
      JOIN subjects sub ON sub.id = a.subject_id
      WHERE a.student_id = $1
    `;
    const params = [student_id];
    let i = 2;
    if (term) { query += ` AND a.term = $${i++}`; params.push(term); }
    if (academic_year) { query += ` AND a.academic_year = $${i++}`; params.push(academic_year); }
    query += ' ORDER BY sub.name';

    const assessments = await pool.query(query, params);

    const client = await pool.connect();
    let totalMarks = 0, subjectCount = 0;
    const results = [];
    for (const a of assessments.rows) {
      const gradeInfo = await getGrade(client, Number(a.total_score));
      totalMarks += Number(a.total_score);
      subjectCount++;
      results.push({ ...a, ...gradeInfo });
    }
    client.release();

    const average = subjectCount > 0 ? (totalMarks / subjectCount).toFixed(2) : 0;
    const overallGradeRes = await pool.query(
      'SELECT grade, remarks FROM grading_scales WHERE $1 >= min_score AND $1 <= max_score LIMIT 1',
      [average]
    );
    const overallGrade = overallGradeRes.rows[0] || { grade: 'N/A', remarks: '' };

    res.json({
      success: true,
      data: {
        student: student.rows[0],
        results,
        summary: { total_marks: totalMarks.toFixed(2), average, overall_grade: overallGrade.grade, overall_remarks: overallGrade.remarks, subject_count: subjectCount }
      }
    });
  } catch (err) { next(err); }
};

const getClassResults = async (req, res, next) => {
  try {
    const { stream_id } = req.params;
    const { subject_id, term, academic_year } = req.query;

    const stream = await pool.query('SELECT * FROM class_streams WHERE id = $1', [stream_id]);
    if (!stream.rows.length) return res.status(404).json({ success: false, message: 'Stream not found' });

    let query = `
      SELECT a.*, s.first_name, s.last_name, s.admission_number,
             sub.name AS subject_name, sub.code AS subject_code,
             (a.exam_score + a.cat_score) AS total_score
      FROM assessments a
      JOIN students s ON s.id = a.student_id
      JOIN subjects sub ON sub.id = a.subject_id
      WHERE a.class_stream_id = $1
    `;
    const params = [stream_id];
    let i = 2;
    if (subject_id) { query += ` AND a.subject_id = $${i++}`; params.push(subject_id); }
    if (term) { query += ` AND a.term = $${i++}`; params.push(term); }
    if (academic_year) { query += ` AND a.academic_year = $${i++}`; params.push(academic_year); }
    query += ' ORDER BY s.last_name, s.first_name, sub.name';

    const assessments = await pool.query(query, params);

    const studentMap = {};
    for (const a of assessments.rows) {
      if (!studentMap[a.student_id]) {
        studentMap[a.student_id] = {
          student_id: a.student_id, first_name: a.first_name, last_name: a.last_name,
          admission_number: a.admission_number, subjects: [], total_marks: 0, subject_count: 0
        };
      }
      const total = Number(a.total_score);
      studentMap[a.student_id].subjects.push({
        subject_id: a.subject_id, subject_name: a.subject_name, subject_code: a.subject_code,
        exam_score: a.exam_score, cat_score: a.cat_score, total_score: total
      });
      studentMap[a.student_id].total_marks += total;
      studentMap[a.student_id].subject_count++;
    }

    const client = await pool.connect();
    const studentResults = [];
    for (const sid in studentMap) {
      const st = studentMap[sid];
      const avg = st.subject_count > 0 ? (st.total_marks / st.subject_count).toFixed(2) : 0;
      const gradeInfo = await getGrade(client, Number(avg));
      studentResults.push({ ...st, average: avg, grade: gradeInfo.grade, remarks: gradeInfo.remarks });
    }
    client.release();

    studentResults.sort((a, b) => b.total_marks - a.total_marks);
    studentResults.forEach((s, idx) => { s.position = idx + 1; });

    res.json({ success: true, data: { stream: stream.rows[0], students: studentResults, total_students: studentResults.length } });
  } catch (err) { next(err); }
};

const getGradingScales = async (req, res, next) => {
  try {
    const result = await pool.query('SELECT * FROM grading_scales ORDER BY min_score DESC');
    res.json({ success: true, data: result.rows });
  } catch (err) { next(err); }
};

const updateGradingScale = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { min_score, max_score, grade, remarks } = req.body;
    const result = await pool.query(`
      UPDATE grading_scales SET
        min_score = COALESCE($1, min_score),
        max_score = COALESCE($2, max_score),
        grade = COALESCE($3, grade),
        remarks = COALESCE($4, remarks)
      WHERE id = $5 RETURNING *
    `, [min_score, max_score, grade, remarks, id]);
    if (!result.rows.length) return res.status(404).json({ success: false, message: 'Grade scale not found' });
    res.json({ success: true, data: result.rows[0] });
  } catch (err) { next(err); }
};

module.exports = { recordScore, updateScore, getStudentResults, getClassResults, getGradingScales, updateGradingScale };
