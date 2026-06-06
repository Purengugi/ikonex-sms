# Ikonex Academy - Student Management System

A full-stack web-based Student Management System built for Ikonex Academy.  
Handles class stream management, student registration, subject management, score recording, results processing, and PDF report generation.

---

## Technology Stack

| Layer      | Technology                              |
|------------|-----------------------------------------|
| Frontend   | Next.js 15 (App Router), TypeScript, Tailwind CSS, TanStack Query |
| Backend    | Node.js, Express.js                     |
| Database   | PostgreSQL                              |
| PDF        | PDFKit                                  |
| Deployment | Vercel (frontend), Railway (backend + DB) |

---

## Project Structure

```
ikonex-sms/
├── backend/
│   ├── src/
│   │   ├── config/
│   │   │   ├── db.js          # PostgreSQL connection pool
│   │   │   ├── migrate.js     # Database schema migration
│   │   │   └── seed.js        # Sample data seeder
│   │   ├── controllers/
│   │   │   ├── streams.js     # Class stream CRUD
│   │   │   ├── students.js    # Student CRUD
│   │   │   ├── subjects.js    # Subject CRUD + stream assignment
│   │   │   ├── assessments.js # Score recording + results
│   │   │   └── reports.js     # PDF report generation
│   │   ├── middleware/
│   │   │   └── errorHandler.js
│   │   ├── routes/
│   │   │   └── index.js       # All API routes
│   │   └── index.js           # Express entry point
│   ├── .env.example
│   └── package.json
└── frontend/
    ├── app/
    │   ├── page.tsx            # Dashboard
    │   ├── streams/            # Class streams management
    │   ├── students/           # Student management
    │   ├── subjects/           # Subject management
    │   ├── assessments/        # Score entry
    │   ├── results/            # Results & PDF reports
    │   └── grading/            # Grading scale config
    ├── components/             # Shared UI components
    ├── lib/                    # API client + TypeScript types
    └── package.json
```

---

## Local Development Setup

### Prerequisites

- Node.js 18+
- PostgreSQL 14+
- Git

### 1. Clone the repository

```bash
git clone <your-repo-url>
cd ikonex-sms
```

### 2. Set up the database

Create a PostgreSQL database:

```sql
CREATE DATABASE ikonex_sms;
```

### 3. Configure the backend

```bash
cd backend
cp .env.example .env
```

Edit `.env`:

```env
PORT=5000
DATABASE_URL=postgresql://your_user:your_password@localhost:5432/ikonex_sms
NODE_ENV=development
FRONTEND_URL=http://localhost:3000
```

### 4. Run database migrations

```bash
npm install
npm run migrate
```

### 5. (Optional) Seed sample data

```bash
npm run seed
```

This creates 3 class streams, 8 subjects, 5 students, and sample assessment scores.

### 6. Start the backend

```bash
npm run dev
```

The API runs at `http://localhost:5000`.  
Health check: `GET http://localhost:5000/api/health`

### 7. Configure the frontend

```bash
cd ../frontend
cp .env.local.example .env.local
```

Edit `.env.local`:

```env
NEXT_PUBLIC_API_URL=http://localhost:5000/api
```

### 8. Start the frontend

```bash
npm install
npm run dev
```

The application runs at `http://localhost:3000`.

---

## Deployment Guide

### Backend - Railway

1. Create a new project at [railway.app](https://railway.app)
2. Add a **PostgreSQL** plugin - Railway provides `DATABASE_URL` automatically
3. Connect your GitHub repository and select the `backend/` folder as root
4. Set environment variables:
   ```
   NODE_ENV=production
   FRONTEND_URL=https://your-frontend.vercel.app
   ```
5. Railway auto-deploys on push. After deploy, run migrations via Railway shell:
   ```bash
   npm run migrate
   npm run seed
   ```

### Frontend - Vercel

1. Import your repository at [vercel.com](https://vercel.com)
2. Set **Root Directory** to `frontend`
3. Set environment variable:
   ```
   NEXT_PUBLIC_API_URL=https://your-backend.railway.app/api
   ```
4. Deploy - Vercel builds and serves automatically.

---

## API Reference

### Class Streams
| Method | Endpoint              | Description              |
|--------|-----------------------|--------------------------|
| GET    | /api/streams          | List all streams         |
| POST   | /api/streams          | Create a stream          |
| GET    | /api/streams/:id      | Get single stream        |
| PUT    | /api/streams/:id      | Update stream            |
| DELETE | /api/streams/:id      | Delete stream            |

### Students
| Method | Endpoint                          | Description                    |
|--------|-----------------------------------|--------------------------------|
| GET    | /api/students                     | List students (with filters)   |
| POST   | /api/students                     | Register student               |
| GET    | /api/students/:id                 | Get student details            |
| PUT    | /api/students/:id                 | Update student                 |
| DELETE | /api/students/:id                 | Delete student                 |
| GET    | /api/streams/:stream_id/students  | Students by stream             |

### Subjects
| Method | Endpoint                                      | Description              |
|--------|-----------------------------------------------|--------------------------|
| GET    | /api/subjects                                 | List all subjects        |
| POST   | /api/subjects                                 | Create subject           |
| PUT    | /api/subjects/:id                             | Update subject           |
| DELETE | /api/subjects/:id                             | Delete subject           |
| POST   | /api/subjects/assign                          | Assign subject to stream |
| DELETE | /api/subjects/stream/:stream_id/subject/:id   | Remove from stream       |

### Assessments
| Method | Endpoint                           | Description              |
|--------|------------------------------------|--------------------------|
| POST   | /api/assessments                   | Record a score           |
| PUT    | /api/assessments/:id               | Update a score           |
| GET    | /api/assessments/student/:id       | Student results          |
| GET    | /api/assessments/class/:stream_id  | Class results + rankings |

### Reports (PDF)
| Method | Endpoint                          | Description              |
|--------|-----------------------------------|--------------------------|
| GET    | /api/reports/student/:id          | Student report card PDF  |
| GET    | /api/reports/class/:stream_id     | Class performance PDF    |

Query parameters for reports: `?term=Term+1&academic_year=2024/2025`

---

## System Usage Guide

### Step 1 - Create Class Streams
Navigate to **Class Streams** and click **New Stream**.  
Enter the name (e.g. `Form 1A`), optional description, and academic year.

### Step 2 - Add Subjects
Navigate to **Subjects** and create all subjects offered.  
After creating, use **Assign** to link each subject to relevant streams.

### Step 3 - Register Students
Navigate to **Students** and click **Register Student**.  
Assign each student to a class stream. Admission numbers must be unique.

### Step 4 - Record Assessment Scores
Navigate to **Assessments**, select a stream and term, then click **Record Score**.  
Enter the Exam score (0–100) and CAT score (0–40) per student per subject.  
The system prevents duplicate entries for the same student/subject/term combination.

### Step 5 - View Results and Download Reports
Navigate to **Results**.  
- **Class Results**: View ranked class performance, download the full class PDF report.  
- **Student Results**: Select an individual student to see subject breakdown, then download their personal Report Card PDF.

### Step 6 - Adjust Grading Scales
Navigate to **Grading Scales** to view or edit the boundaries used to assign grades (A–F).

---

## Grading System

| Grade | Score Range | Remarks      |
|-------|-------------|--------------|
| A     | 80 – 140    | Excellent    |
| B     | 70 – 79.99  | Very Good    |
| C     | 60 – 69.99  | Good         |
| D     | 50 – 59.99  | Average      |
| E     | 40 – 49.99  | Below Average|
| F     | 0  – 39.99  | Fail         |

Grades are configurable under **Grading Scales**.

---

## Key Design Decisions

- **PostgreSQL** was chosen for relational integrity between streams, students, subjects, and assessments.
- **Unique constraint** on `(student_id, subject_id, term, academic_year)` prevents duplicate score submissions at the database level.
- **PDFKit** generates server-side PDFs, ensuring consistent formatting regardless of client browser.
- **TanStack Query** handles client-side caching and background refetching, keeping the UI in sync.
- Grading scales are stored in the database and configurable, rather than hard-coded, to support changes per institution.
- Backend uses a **connection pool** (`pg.Pool`) rather than a single connection for production-grade concurrency.
