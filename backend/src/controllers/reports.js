const pool = require('../config/db');
const PDFDocument = require('pdfkit');

const COLORS = {
  primary: '#1a1a2e',
  accent: '#c0392b',
  light: '#f5f5f0',
  mid: '#888',
  border: '#ddd',
};

const drawHorizontalLine = (doc, y, x1 = 50, x2 = 545) => {
  doc.moveTo(x1, y).lineTo(x2, y).strokeColor(COLORS.border).lineWidth(0.5).stroke();
};

const generateStudentReportCard = async (req, res, next) => {
  try {
    const { student_id } = req.params;
    const { term = 'Term 1', academic_year = '2024/2025' } = req.query;

    const studentRes = await pool.query(
      `SELECT s.*, cs.name AS stream_name FROM students s
       LEFT JOIN class_streams cs ON cs.id = s.class_stream_id WHERE s.id = $1`,
      [student_id]
    );
    if (!studentRes.rows.length) return res.status(404).json({ success: false, message: 'Student not found' });
    const student = studentRes.rows[0];

    const assessmentsRes = await pool.query(`
      SELECT a.exam_score, a.cat_score, (a.exam_score + a.cat_score) AS total_score,
             sub.name AS subject_name, sub.code AS subject_code
      FROM assessments a
      JOIN subjects sub ON sub.id = a.subject_id
      WHERE a.student_id = $1 AND a.term = $2 AND a.academic_year = $3
      ORDER BY sub.name
    `, [student_id, term, academic_year]);

    const assessments = assessmentsRes.rows;
    let totalMarks = 0;
    for (const a of assessments) { totalMarks += Number(a.total_score); }
    const average = assessments.length > 0 ? (totalMarks / assessments.length).toFixed(2) : 0;

    const gradeRes = await pool.query(
      'SELECT grade, remarks FROM grading_scales WHERE $1 >= min_score AND $1 <= max_score LIMIT 1',
      [average]
    );
    const overallGrade = gradeRes.rows[0] || { grade: 'N/A', remarks: '' };

    const subjectGrades = [];
    for (const a of assessments) {
      const g = await pool.query(
        'SELECT grade FROM grading_scales WHERE $1 >= min_score AND $1 <= max_score LIMIT 1',
        [Number(a.total_score)]
      );
      subjectGrades.push(g.rows[0]?.grade || 'N/A');
    }

    const classmatesRes = await pool.query(`
      SELECT s.id,
        SUM(a.exam_score + a.cat_score) AS total,
        COUNT(a.id) AS subject_count
      FROM students s
      JOIN assessments a ON a.student_id = s.id
      WHERE s.class_stream_id = $1 AND a.term = $2 AND a.academic_year = $3
      GROUP BY s.id
      ORDER BY total DESC
    `, [student.class_stream_id, term, academic_year]);

    let position = classmatesRes.rows.findIndex(r => r.id === student.id) + 1;
    if (position === 0) position = '-';

    const doc = new PDFDocument({ margin: 50, size: 'A4' });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="report_${student.admission_number}_${term.replace(' ', '_')}.pdf"`);
    doc.pipe(res);

    doc.rect(0, 0, doc.page.width, 110).fill(COLORS.primary);
    doc.fontSize(22).fillColor('white').font('Helvetica-Bold')
       .text('IKONEX ACADEMY', 50, 25, { align: 'center' });
    doc.fontSize(11).fillColor('#ccc').font('Helvetica')
       .text('Student Academic Report Card', 50, 55, { align: 'center' });
    doc.fontSize(10).fillColor('white')
       .text(`${term}  |  Academic Year: ${academic_year}`, 50, 75, { align: 'center' });

    let y = 130;
    doc.rect(50, y, 495, 75).fillAndStroke(COLORS.light, COLORS.border);
    doc.fillColor(COLORS.primary).font('Helvetica-Bold').fontSize(13)
       .text(`${student.first_name} ${student.last_name}`, 65, y + 10);
    doc.font('Helvetica').fontSize(10).fillColor(COLORS.mid)
       .text(`Admission No: ${student.admission_number}`, 65, y + 28)
       .text(`Class: ${student.stream_name || '-'}`, 65, y + 43)
       .text(`Gender: ${student.gender || '-'}`, 250, y + 28)
       .text(`Enrollment: ${student.enrollment_date ? new Date(student.enrollment_date).toLocaleDateString('en-KE') : '-'}`, 250, y + 43);

    y += 90;
    doc.rect(50, y, 495, 22).fill(COLORS.primary);
    const cols = [65, 230, 310, 380, 445, 500];
    doc.fillColor('white').font('Helvetica-Bold').fontSize(9);
    doc.text('Subject', cols[0], y + 6);
    doc.text('Exam (100)', cols[1], y + 6);
    doc.text('CAT (40)', cols[2], y + 6);
    doc.text('Total (140)', cols[3], y + 6);
    doc.text('Grade', cols[4], y + 6);

    y += 22;
    assessments.forEach((a, i) => {
      const bg = i % 2 === 0 ? 'white' : '#f9f9f6';
      doc.rect(50, y, 495, 20).fill(bg);
      doc.fillColor(COLORS.primary).font('Helvetica').fontSize(9);
      doc.text(a.subject_name, cols[0], y + 5, { width: 155 });
      doc.text(Number(a.exam_score).toFixed(1), cols[1], y + 5);
      doc.text(Number(a.cat_score).toFixed(1), cols[2], y + 5);
      doc.text(Number(a.total_score).toFixed(1), cols[3], y + 5);
      doc.font('Helvetica-Bold').text(subjectGrades[i], cols[4], y + 5);
      y += 20;
    });

    drawHorizontalLine(doc, y);
    y += 10;

    doc.rect(50, y, 495, 65).fillAndStroke('#f0f0eb', COLORS.border);
    doc.fillColor(COLORS.primary).font('Helvetica-Bold').fontSize(10);
    doc.text('SUMMARY', 65, y + 10);
    doc.font('Helvetica').fontSize(10).fillColor('#333');
    doc.text(`Total Marks: ${totalMarks.toFixed(1)}`, 65, y + 28);
    doc.text(`Average Score: ${average}%`, 220, y + 28);
    doc.text(`Overall Grade: ${overallGrade.grade} — ${overallGrade.remarks}`, 65, y + 44);
    doc.text(`Class Position: ${position} of ${classmatesRes.rows.length}`, 310, y + 44);

    y += 90;
    doc.rect(50, y, 495, 55).fillAndStroke(COLORS.light, COLORS.border);
    doc.font('Helvetica-Bold').fontSize(9).fillColor(COLORS.mid)
       .text('CLASS TEACHER REMARKS', 65, y + 10);
    doc.font('Helvetica').fontSize(9).fillColor(COLORS.mid)
       .text('Signature: _______________________________', 65, y + 28)
       .text('Date: ______________________', 320, y + 28);

    doc.fontSize(8).fillColor(COLORS.mid)
       .text('Ikonex Academy — Confidential Academic Record', 50, doc.page.height - 40, { align: 'center' });

    doc.end();
  } catch (err) { next(err); }
};

const generateClassReport = async (req, res, next) => {
  try {
    const { stream_id } = req.params;
    const { term = 'Term 1', academic_year = '2024/2025' } = req.query;

    const streamRes = await pool.query('SELECT * FROM class_streams WHERE id = $1', [stream_id]);
    if (!streamRes.rows.length) return res.status(404).json({ success: false, message: 'Stream not found' });
    const stream = streamRes.rows[0];

    const studentsRes = await pool.query(`
      SELECT s.id, s.first_name, s.last_name, s.admission_number,
             SUM(a.exam_score + a.cat_score) AS total_marks,
             COUNT(a.id)::int AS subject_count,
             AVG(a.exam_score + a.cat_score) AS average
      FROM students s
      JOIN assessments a ON a.student_id = s.id
      WHERE s.class_stream_id = $1 AND a.term = $2 AND a.academic_year = $3
      GROUP BY s.id, s.first_name, s.last_name, s.admission_number
      ORDER BY total_marks DESC
    `, [stream_id, term, academic_year]);

    const students = studentsRes.rows;

    const doc = new PDFDocument({ margin: 50, size: 'A4' });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="class_report_${stream.name.replace(' ', '_')}_${term.replace(' ', '_')}.pdf"`);
    doc.pipe(res);

    doc.rect(0, 0, doc.page.width, 110).fill(COLORS.primary);
    doc.fontSize(22).fillColor('white').font('Helvetica-Bold')
       .text('IKONEX ACADEMY', 50, 25, { align: 'center' });
    doc.fontSize(11).fillColor('#ccc').font('Helvetica')
       .text('Class Performance Report', 50, 55, { align: 'center' });
    doc.fontSize(10).fillColor('white')
       .text(`${stream.name}  |  ${term}  |  ${academic_year}`, 50, 75, { align: 'center' });

    let y = 130;
    doc.fillColor(COLORS.primary).font('Helvetica-Bold').fontSize(11)
       .text(`Stream: ${stream.name}`, 50, y);
    doc.font('Helvetica').fontSize(10).fillColor(COLORS.mid)
       .text(`Total Students: ${students.length}   |   Generated: ${new Date().toLocaleDateString('en-KE')}`, 50, y + 18);

    y += 45;
    doc.rect(50, y, 495, 22).fill(COLORS.primary);
    doc.fillColor('white').font('Helvetica-Bold').fontSize(9);
    doc.text('#', 60, y + 6);
    doc.text('Student Name', 80, y + 6);
    doc.text('Adm No', 250, y + 6);
    doc.text('Subjects', 330, y + 6);
    doc.text('Total Marks', 385, y + 6);
    doc.text('Average', 455, y + 6);
    doc.text('Grade', 510, y + 6);

    y += 22;
    for (let i = 0; i < students.length; i++) {
      const st = students[i];
      const avg = Number(st.average).toFixed(1);
      const gradeRes = await pool.query(
        'SELECT grade FROM grading_scales WHERE $1 >= min_score AND $1 <= max_score LIMIT 1',
        [Number(avg)]
      );
      const grade = gradeRes.rows[0]?.grade || 'N/A';

      const bg = i % 2 === 0 ? 'white' : '#f9f9f6';
      doc.rect(50, y, 495, 20).fill(bg);
      doc.fillColor(COLORS.primary).font('Helvetica').fontSize(9);
      doc.text(String(i + 1), 60, y + 5);
      doc.text(`${st.first_name} ${st.last_name}`, 80, y + 5, { width: 165 });
      doc.text(st.admission_number, 250, y + 5);
      doc.text(String(st.subject_count), 330, y + 5);
      doc.text(Number(st.total_marks).toFixed(1), 385, y + 5);
      doc.text(avg, 455, y + 5);
      doc.font('Helvetica-Bold').text(grade, 510, y + 5);
      y += 20;

      if (y > doc.page.height - 80) { doc.addPage(); y = 50; }
    }

    doc.fontSize(8).fillColor(COLORS.mid)
       .text('Ikonex Academy — Confidential Academic Record', 50, doc.page.height - 40, { align: 'center' });

    doc.end();
  } catch (err) { next(err); }
};

module.exports = { generateStudentReportCard, generateClassReport };
