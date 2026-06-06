require('dotenv').config();
const pool = require('./db');

const seed = async () => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const streams = [
      { name: 'Form 1A', description: 'Form One Stream A', year: '2024/2025' },
      { name: 'Form 1B', description: 'Form One Stream B', year: '2024/2025' },
      { name: 'Form 2A', description: 'Form Two Stream A', year: '2024/2025' },
    ];

    const streamIds = [];
    for (const s of streams) {
      const res = await client.query(
        `INSERT INTO class_streams (name, description, academic_year)
         VALUES ($1, $2, $3) ON CONFLICT (name) DO UPDATE SET description = EXCLUDED.description
         RETURNING id`,
        [s.name, s.description, s.year]
      );
      streamIds.push(res.rows[0].id);
    }

    const subjects = [
      { name: 'Mathematics', code: 'MATH' },
      { name: 'English Language', code: 'ENG' },
      { name: 'Kiswahili', code: 'KIS' },
      { name: 'Biology', code: 'BIO' },
      { name: 'Physics', code: 'PHY' },
      { name: 'Chemistry', code: 'CHEM' },
      { name: 'History', code: 'HIST' },
      { name: 'Geography', code: 'GEO' },
    ];

    const subjectIds = [];
    for (const sub of subjects) {
      const res = await client.query(
        `INSERT INTO subjects (name, code) VALUES ($1, $2)
         ON CONFLICT (code) DO UPDATE SET name = EXCLUDED.name RETURNING id`,
        [sub.name, sub.code]
      );
      subjectIds.push(res.rows[0].id);
    }

    for (const streamId of streamIds) {
      for (const subjectId of subjectIds) {
        await client.query(
          `INSERT INTO stream_subjects (class_stream_id, subject_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`,
          [streamId, subjectId]
        );
      }
    }

    const students = [
      { adm: 'ADM/2024/001', first: 'Alice', last: 'Wambui', gender: 'Female', streamIdx: 0 },
      { adm: 'ADM/2024/002', first: 'Brian', last: 'Otieno', gender: 'Male', streamIdx: 0 },
      { adm: 'ADM/2024/003', first: 'Catherine', last: 'Muthoni', gender: 'Female', streamIdx: 0 },
      { adm: 'ADM/2024/004', first: 'David', last: 'Kamau', gender: 'Male', streamIdx: 1 },
      { adm: 'ADM/2024/005', first: 'Esther', last: 'Achieng', gender: 'Female', streamIdx: 1 },
    ];

    const studentIds = [];
    for (const st of students) {
      const res = await client.query(
        `INSERT INTO students (admission_number, first_name, last_name, gender, class_stream_id, enrollment_date)
         VALUES ($1, $2, $3, $4, $5, $6) ON CONFLICT (admission_number) DO UPDATE SET first_name = EXCLUDED.first_name
         RETURNING id`,
        [st.adm, st.first, st.last, st.gender, streamIds[st.streamIdx], '2024-01-15']
      );
      studentIds.push({ id: res.rows[0].id, streamIdx: st.streamIdx });
    }

    for (const s of studentIds) {
      for (const subjectId of subjectIds) {
        const exam = Math.floor(Math.random() * 40 + 40);
        const cat = Math.floor(Math.random() * 20 + 15);
        await client.query(
          `INSERT INTO assessments (student_id, subject_id, class_stream_id, exam_score, cat_score, term, academic_year)
           VALUES ($1, $2, $3, $4, $5, $6, $7) ON CONFLICT DO NOTHING`,
          [s.id, subjectId, streamIds[s.streamIdx], exam, cat, 'Term 1', '2024/2025']
        );
      }
    }

    await client.query('COMMIT');
    console.log('Seed data inserted successfully.');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Seeding failed:', err.message);
    process.exit(1);
  } finally {
    client.release();
    await pool.end();
  }
};

seed();
