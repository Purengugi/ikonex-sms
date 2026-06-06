export interface ClassStream {
  id: number;
  name: string;
  description?: string;
  academic_year: string;
  student_count?: number;
  created_at: string;
  updated_at: string;
}

export interface Student {
  id: number;
  admission_number: string;
  first_name: string;
  last_name: string;
  date_of_birth?: string;
  gender?: 'Male' | 'Female';
  class_stream_id?: number;
  stream_name?: string;
  parent_name?: string;
  parent_phone?: string;
  parent_email?: string;
  address?: string;
  enrollment_date?: string;
  status: 'Active' | 'Inactive' | 'Transferred';
  created_at: string;
}

export interface Subject {
  id: number;
  name: string;
  code: string;
  description?: string;
  created_at: string;
}

export interface Assessment {
  id: number;
  student_id: number;
  subject_id: number;
  class_stream_id: number;
  exam_score: number;
  cat_score: number;
  total_score?: number;
  term: string;
  academic_year: string;
  remarks?: string;
  subject_name?: string;
  subject_code?: string;
  grade?: string;
}

export interface GradingScale {
  id: number;
  min_score: number;
  max_score: number;
  grade: string;
  remarks: string;
}

export interface StudentResult {
  student: Student;
  results: Assessment[];
  summary: {
    total_marks: string;
    average: string;
    overall_grade: string;
    overall_remarks: string;
    subject_count: number;
  };
}

export interface ClassResult {
  stream: ClassStream;
  students: {
    student_id: number;
    first_name: string;
    last_name: string;
    admission_number: string;
    subjects: Assessment[];
    total_marks: number;
    subject_count: number;
    average: string;
    grade: string;
    remarks: string;
    position: number;
  }[];
  total_students: number;
}
