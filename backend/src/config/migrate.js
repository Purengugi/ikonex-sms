require('dotenv').config();
const pool = require('./db');

const migrate = async () => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    await client.query(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        full_name VARCHAR(150) NOT NULL,
        email VARCHAR(150) NOT NULL UNIQUE,
        password_hash TEXT NOT NULL,
        role VARCHAR(20) DEFAULT 'admin' CHECK (role IN ('admin', 'teacher')),
        created_at TIMESTAMPTZ DEFAULT NOW()
      );
    `);

    const bcrypt = require('bcryptjs');
    const defaultHash = await bcrypt.hash('admin1234', 10);
    await client.query(`
      INSERT INTO users (full_name, email, password_hash, role)
      VALUES ('System Administrator', 'admin@ikonex.ac.ke', $1, 'admin')
      ON CONFLICT (email) DO NOTHING;
    `, [defaultHash]);

    await client.query(`
      CREATE TABLE IF NOT EXISTS class_streams (
        id SERIAL PRIMARY KEY,
        name VARCHAR(50) NOT NULL UNIQUE,
        description TEXT,
        academic_year VARCHAR(20) NOT NULL DEFAULT '2024/2025',
        created_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ DEFAULT NOW()
      );
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS students (
        id SERIAL PRIMARY KEY,
        admission_number VARCHAR(30) NOT NULL UNIQUE,
        first_name VARCHAR(100) NOT NULL,
        last_name VARCHAR(100) NOT NULL,
        date_of_birth DATE,
        gender VARCHAR(10) CHECK (gender IN ('Male', 'Female')),
        class_stream_id INTEGER REFERENCES class_streams(id) ON DELETE SET NULL,
        parent_name VARCHAR(200),
        parent_phone VARCHAR(20),
        parent_email VARCHAR(150),
        address TEXT,
        enrollment_date DATE DEFAULT CURRENT_DATE,
        status VARCHAR(20) DEFAULT 'Active' CHECK (status IN ('Active', 'Inactive', 'Transferred')),
        created_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ DEFAULT NOW()
      );
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS subjects (
        id SERIAL PRIMARY KEY,
        name VARCHAR(100) NOT NULL,
        code VARCHAR(20) NOT NULL UNIQUE,
        description TEXT,
        created_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ DEFAULT NOW()
      );
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS stream_subjects (
        id SERIAL PRIMARY KEY,
        class_stream_id INTEGER NOT NULL REFERENCES class_streams(id) ON DELETE CASCADE,
        subject_id INTEGER NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
        created_at TIMESTAMPTZ DEFAULT NOW(),
        UNIQUE(class_stream_id, subject_id)
      );
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS grading_scales (
        id SERIAL PRIMARY KEY,
        min_score NUMERIC(5,2) NOT NULL,
        max_score NUMERIC(5,2) NOT NULL,
        grade VARCHAR(5) NOT NULL,
        remarks VARCHAR(50),
        created_at TIMESTAMPTZ DEFAULT NOW()
      );
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS assessments (
        id SERIAL PRIMARY KEY,
        student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
        subject_id INTEGER NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
        class_stream_id INTEGER NOT NULL REFERENCES class_streams(id) ON DELETE CASCADE,
        exam_score NUMERIC(5,2) DEFAULT 0 CHECK (exam_score >= 0 AND exam_score <= 100),
        cat_score NUMERIC(5,2) DEFAULT 0 CHECK (cat_score >= 0 AND cat_score <= 40),
        term VARCHAR(20) NOT NULL DEFAULT 'Term 1',
        academic_year VARCHAR(20) NOT NULL DEFAULT '2024/2025',
        remarks TEXT,
        created_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ DEFAULT NOW(),
        UNIQUE(student_id, subject_id, term, academic_year)
      );
    `);

    await client.query(`
      INSERT INTO grading_scales (min_score, max_score, grade, remarks) VALUES
        (80, 100, 'A', 'Excellent'),
        (70, 79.99, 'B', 'Very Good'),
        (60, 69.99, 'C', 'Good'),
        (50, 59.99, 'D', 'Average'),
        (40, 49.99, 'E', 'Below Average'),
        (0, 39.99, 'F', 'Fail')
      ON CONFLICT DO NOTHING;
    `);

    await client.query('COMMIT');
    console.log('Migration completed successfully.');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Migration failed:', err.message);
    process.exit(1);
  } finally {
    client.release();
    await pool.end();
  }
};

migrate();
