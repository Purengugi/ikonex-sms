'use client';
import AuthGuard from '@/components/AuthGuard';
import Sidebar from '@/components/Sidebar';
import { PageLoader, EmptyState, ErrorState } from '@/components/States';
import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import { ClassStream, Student, StudentResult, ClassResult } from '@/lib/types';
import { useState } from 'react';
import { FileDown, User } from 'lucide-react';
import toast from 'react-hot-toast';

function ResultsPageInner() {
  const [mode, setMode] = useState<'student' | 'class'>('class');
  const [selectedStream, setSelectedStream] = useState('');
  const [selectedStudent, setSelectedStudent] = useState('');
  const [selectedTerm, setSelectedTerm] = useState('Term 1');

  const { data: streams } = useQuery<ClassStream[]>({ queryKey: ['streams'], queryFn: async () => (await api.get('/streams')).data.data });
  const { data: students } = useQuery<Student[]>({ queryKey: ['students'], queryFn: async () => (await api.get('/students')).data.data });

  const { data: classResult, isLoading: classLoading, error: classError } = useQuery<ClassResult>({
    queryKey: ['results-class', selectedStream, selectedTerm],
    enabled: mode === 'class' && !!selectedStream,
    queryFn: async () => (await api.get(`/assessments/class/${selectedStream}?term=${selectedTerm}&academic_year=2024/2025`)).data.data,
  });

  const { data: studentResult, isLoading: studentLoading, error: studentError } = useQuery<StudentResult>({
    queryKey: ['results-student', selectedStudent, selectedTerm],
    enabled: mode === 'student' && !!selectedStudent,
    queryFn: async () => (await api.get(`/assessments/student/${selectedStudent}?term=${selectedTerm}&academic_year=2024/2025`)).data.data,
  });

  const downloadReport = async (url: string, filename: string) => {
    try {
      const response = await api.get(url, { responseType: 'blob' });
      const blob = new Blob([response.data], { type: 'application/pdf' });
      const objectUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = objectUrl;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(objectUrl);
    } catch {
      toast.error('Failed to download report. Please try again.');
    }
  };

  const gradeColor = (grade: string) => {
    const map: Record<string, string> = { A: '#dcfce7', B: '#dbeafe', C: '#fef9c3', D: '#fed7aa', E: '#f3e8ff', F: '#fee2e2' };
    return map[grade] || '#f3f4f6';
  };

  const gradeText = (grade: string) => {
    const map: Record<string, string> = { A: '#166534', B: '#1e40af', C: '#854d0e', D: '#7c2d12', E: '#581c87', F: '#991b1b' };
    return map[grade] || '#374151';
  };

  const streamName = streams?.find(s => s.id === Number(selectedStream))?.name || 'class';

  return (
    <div style={{ display: 'flex', minHeight: '100vh' }}>
      <Sidebar />
      <main style={{ flex: 1, padding: '32px 36px', overflowY: 'auto' }}>
        <div style={{ marginBottom: 24 }}>
          <h1 style={{ fontSize: 22, fontWeight: 700, color: 'var(--ink)', marginBottom: 4 }}>Results & Reports</h1>
          <p style={{ fontSize: 13, color: 'var(--muted)' }}>View performance summaries and download PDF reports</p>
        </div>

        <div style={{ display: 'flex', gap: 0, marginBottom: 20, border: '1px solid var(--border)', borderRadius: 8, overflow: 'hidden', width: 'fit-content' }}>
          {(['class', 'student'] as const).map(m => (
            <button key={m} onClick={() => setMode(m)} style={{
              padding: '8px 20px', fontSize: 13, fontWeight: 500, border: 'none', cursor: 'pointer',
              background: mode === m ? 'var(--navy)' : 'white',
              color: mode === m ? 'white' : 'var(--muted)',
              transition: 'all 0.15s',
              textTransform: 'capitalize'
            }}>{m} Results</button>
          ))}
        </div>

        <div style={{ display: 'flex', gap: 10, marginBottom: 20 }}>
          {mode === 'class' ? (
            <select className="input-field" style={{ width: 200 }} value={selectedStream} onChange={e => setSelectedStream(e.target.value)}>
              <option value="">Select stream...</option>
              {streams?.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          ) : (
            <select className="input-field" style={{ width: 280 }} value={selectedStudent} onChange={e => setSelectedStudent(e.target.value)}>
              <option value="">Select student...</option>
              {students?.map(s => <option key={s.id} value={s.id}>{s.first_name} {s.last_name} - {s.admission_number}</option>)}
            </select>
          )}
          <select className="input-field" style={{ width: 140 }} value={selectedTerm} onChange={e => setSelectedTerm(e.target.value)}>
            <option value="Term 1">Term 1</option>
            <option value="Term 2">Term 2</option>
            <option value="Term 3">Term 3</option>
          </select>
        </div>

        {mode === 'class' && (
          <>
            {!selectedStream && <div className="card"><EmptyState message="Select a class stream" description="Choose a stream to view class rankings" /></div>}
            {classLoading && <PageLoader />}
            {classError && <ErrorState message="Failed to load class results" />}
            {classResult && (
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                  <div style={{ fontSize: 13, fontWeight: 600 }}>{classResult.stream.name} - {selectedTerm} Rankings</div>
                  <button className="btn-primary" style={{ fontSize: 12 }}
                    onClick={() => downloadReport(
                      `/reports/class/${selectedStream}?term=${encodeURIComponent(selectedTerm)}&academic_year=2024/2025`,
                      `${streamName}_${selectedTerm.replace(' ', '_')}_report.pdf`
                    )}>
                    <FileDown size={14} /> Download PDF Report
                  </button>
                </div>
                <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
                  <table>
                    <thead>
                      <tr>
                        <th>Rank</th>
                        <th>Student</th>
                        <th>Subjects</th>
                        <th>Total Marks</th>
                        <th>Average</th>
                        <th>Grade</th>
                        <th>Remarks</th>
                        <th></th>
                      </tr>
                    </thead>
                    <tbody>
                      {classResult.students.map(s => (
                        <tr key={s.student_id}>
                          <td>
                            <span style={{
                              display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                              width: 26, height: 26, borderRadius: 6,
                              background: s.position === 1 ? '#fbbf24' : s.position === 2 ? '#9ca3af' : s.position === 3 ? '#b45309' : 'var(--sand)',
                              color: s.position <= 3 ? 'white' : 'var(--ink)',
                              fontSize: 11, fontWeight: 700
                            }}>{s.position}</span>
                          </td>
                          <td>
                            <div style={{ fontWeight: 500 }}>{s.first_name} {s.last_name}</div>
                            <div style={{ fontSize: 11, color: 'var(--muted)' }}>{s.admission_number}</div>
                          </td>
                          <td>{s.subject_count}</td>
                          <td style={{ fontWeight: 600 }}>{Number(s.total_marks).toFixed(1)}</td>
                          <td>{s.average}%</td>
                          <td>
                            <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 28, height: 28, borderRadius: 6, fontWeight: 700, fontSize: 13, background: gradeColor(s.grade), color: gradeText(s.grade) }}>{s.grade}</span>
                          </td>
                          <td style={{ color: 'var(--muted)', fontSize: 12 }}>{s.remarks}</td>
                          <td>
                            <button className="btn-ghost" style={{ fontSize: 11, padding: '4px 8px', display: 'flex', alignItems: 'center', gap: 4 }}
                              onClick={() => downloadReport(
                                `/reports/student/${s.student_id}?term=${encodeURIComponent(selectedTerm)}&academic_year=2024/2025`,
                                `${s.first_name}_${s.last_name}_report_card.pdf`
                              )}>
                              <FileDown size={11} /> Card
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </>
        )}

        {mode === 'student' && (
          <>
            {!selectedStudent && <div className="card"><EmptyState message="Select a student" description="Choose a student to view their individual performance" /></div>}
            {studentLoading && <PageLoader />}
            {studentError && <ErrorState message="Failed to load student results" />}
            {studentResult && (
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                  <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
                    <div style={{ width: 44, height: 44, background: 'var(--navy)', borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <User size={20} color="white" />
                    </div>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: 15 }}>{studentResult.student.first_name} {studentResult.student.last_name}</div>
                      <div style={{ fontSize: 12, color: 'var(--muted)' }}>{studentResult.student.admission_number} · {studentResult.student.stream_name}</div>
                    </div>
                  </div>
                  <button className="btn-primary" style={{ fontSize: 12 }}
                    onClick={() => downloadReport(
                      `/reports/student/${selectedStudent}?term=${encodeURIComponent(selectedTerm)}&academic_year=2024/2025`,
                      `${studentResult.student.first_name}_${studentResult.student.last_name}_report_card.pdf`
                    )}>
                    <FileDown size={14} /> Download Report Card
                  </button>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 12, marginBottom: 20 }}>
                  {[
                    { label: 'Total Marks', value: studentResult.summary.total_marks },
                    { label: 'Average', value: `${studentResult.summary.average}%` },
                    { label: 'Overall Grade', value: studentResult.summary.overall_grade },
                    { label: 'Subjects', value: studentResult.summary.subject_count },
                  ].map(stat => (
                    <div key={stat.label} className="stat-card" style={{ padding: 16 }}>
                      <div style={{ fontSize: 10, fontWeight: 600, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 6 }}>{stat.label}</div>
                      <div style={{ fontSize: 22, fontWeight: 700 }}>{stat.value}</div>
                    </div>
                  ))}
                </div>

                <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
                  <table>
                    <thead>
                      <tr>
                        <th>Subject</th>
                        <th>Exam (100)</th>
                        <th>CAT (40)</th>
                        <th>Total (140)</th>
                        <th>Grade</th>
                      </tr>
                    </thead>
                    <tbody>
                      {studentResult.results.map(r => (
                        <tr key={r.id}>
                          <td style={{ fontWeight: 500 }}>
                            <span className="font-mono" style={{ fontSize: 11, color: 'var(--muted)', marginRight: 6 }}>{r.subject_code}</span>
                            {r.subject_name}
                          </td>
                          <td>{Number(r.exam_score).toFixed(1)}</td>
                          <td>{Number(r.cat_score).toFixed(1)}</td>
                          <td style={{ fontWeight: 600 }}>{Number(r.total_score).toFixed(1)}</td>
                          <td>
                            <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 28, height: 28, borderRadius: 6, fontWeight: 700, fontSize: 13, background: gradeColor(r.grade || ''), color: gradeText(r.grade || '') }}>{r.grade || '-'}</span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}

export default function ResultsPage() { return <AuthGuard><ResultsPageInner /></AuthGuard>; }
