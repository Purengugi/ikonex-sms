'use client';
import AuthGuard from '@/components/AuthGuard';
import Sidebar from '@/components/Sidebar';
import Modal from '@/components/Modal';
import { PageLoader, EmptyState, ErrorState } from '@/components/States';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { ClassStream, Student, Subject, Assessment } from '@/lib/types';
import { useState } from 'react';
import toast from 'react-hot-toast';
import { Plus, Pencil } from 'lucide-react';

const emptyForm = {
  student_id: '', subject_id: '', class_stream_id: '',
  exam_score: '', cat_score: '', term: 'Term 1', academic_year: '2024/2025', remarks: ''
};

function AssessmentsPageInner() {
  const qc = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Assessment | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [filterStream, setFilterStream] = useState('');
  const [filterTerm, setFilterTerm] = useState('Term 1');

  const { data: streams } = useQuery<ClassStream[]>({ queryKey: ['streams'], queryFn: async () => (await api.get('/streams')).data.data });
  const { data: students } = useQuery<Student[]>({ queryKey: ['students'], queryFn: async () => (await api.get('/students')).data.data });
  const { data: subjects } = useQuery<Subject[]>({ queryKey: ['subjects'], queryFn: async () => (await api.get('/subjects')).data.data });

  const { data: classResults, isLoading, error } = useQuery({
    queryKey: ['class-results', filterStream, filterTerm],
    enabled: !!filterStream,
    queryFn: async () => (await api.get(`/assessments/class/${filterStream}?term=${filterTerm}&academic_year=2024/2025`)).data.data,
  });

  const createMutation = useMutation({
    mutationFn: (body: typeof emptyForm) => api.post('/assessments', body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['class-results'] });
      toast.success('Score recorded');
      closeForm();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, body }: { id: number; body: Partial<typeof emptyForm> }) => api.put(`/assessments/${id}`, body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['class-results'] });
      toast.success('Score updated');
      closeForm();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const openEdit = (a: Assessment) => {
    setEditing(a);
    setForm({
      student_id: String(a.student_id), subject_id: String(a.subject_id),
      class_stream_id: String(a.class_stream_id), exam_score: String(a.exam_score),
      cat_score: String(a.cat_score), term: a.term, academic_year: a.academic_year, remarks: a.remarks || ''
    });
    setShowForm(true);
  };

  const closeForm = () => { setShowForm(false); setEditing(null); setForm(emptyForm); };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editing) {
      updateMutation.mutate({ id: editing.id, body: { exam_score: form.exam_score, cat_score: form.cat_score, remarks: form.remarks } });
    } else {
      createMutation.mutate(form);
    }
  };

  const streamStudents = students?.filter(s => s.class_stream_id === Number(form.class_stream_id));
  const isSaving = createMutation.isPending || updateMutation.isPending;

  return (
    <div style={{ display: 'flex', minHeight: '100vh' }}>
      <Sidebar />
      <main style={{ flex: 1, padding: '32px 36px', overflowY: 'auto' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
          <div>
            <h1 style={{ fontSize: 22, fontWeight: 700, color: 'var(--ink)', marginBottom: 2 }}>Assessments</h1>
            <p style={{ fontSize: 13, color: 'var(--muted)' }}>Record and manage student scores</p>
          </div>
          <button className="btn-primary" onClick={() => setShowForm(true)}>
            <Plus size={15} /> Record Score
          </button>
        </div>

        <div style={{ display: 'flex', gap: 10, marginBottom: 20 }}>
          <select className="input-field" style={{ width: 200 }} value={filterStream} onChange={e => setFilterStream(e.target.value)}>
            <option value="">Select a stream to view...</option>
            {streams?.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
          <select className="input-field" style={{ width: 140 }} value={filterTerm} onChange={e => setFilterTerm(e.target.value)}>
            <option value="Term 1">Term 1</option>
            <option value="Term 2">Term 2</option>
            <option value="Term 3">Term 3</option>
          </select>
        </div>

        {!filterStream && (
          <div className="card">
            <EmptyState message="Select a class stream above" description="Choose a stream to view its assessment records" />
          </div>
        )}

        {filterStream && isLoading && <PageLoader />}
        {filterStream && error && <ErrorState message="Failed to load assessments" />}

        {filterStream && classResults && (
          <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
            <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 13, fontWeight: 600 }}>
                {streams?.find(s => s.id === Number(filterStream))?.name} - {filterTerm}
              </span>
              <span style={{ fontSize: 12, color: 'var(--muted)' }}>{classResults.total_students} students</span>
            </div>
            <table>
              <thead>
                <tr>
                  <th>Position</th>
                  <th>Student</th>
                  <th>Subjects</th>
                  <th>Total Marks</th>
                  <th>Average</th>
                  <th>Grade</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {classResults.students.map((s: { student_id: number; position: number; first_name: string; last_name: string; admission_number: string; subject_count: number; total_marks: number; average: string; grade: string; remarks: string; subjects: Assessment[] }) => (
                  <tr key={s.student_id}>
                    <td>
                      <span style={{
                        display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                        width: 26, height: 26, borderRadius: 6,
                        background: s.position <= 3 ? 'var(--navy)' : 'var(--sand)',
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
                      <span style={{
                        display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                        width: 28, height: 28, borderRadius: 6, fontWeight: 700, fontSize: 13,
                        background: s.grade === 'A' ? '#dcfce7' : s.grade === 'B' ? '#dbeafe' : s.grade === 'C' ? '#fef9c3' : s.grade === 'F' ? '#fee2e2' : '#f3f4f6',
                        color: s.grade === 'A' ? '#166534' : s.grade === 'B' ? '#1e40af' : s.grade === 'C' ? '#854d0e' : s.grade === 'F' ? '#991b1b' : '#374151',
                      }}>{s.grade}</span>
                    </td>
                    <td>
                      <button className="btn-ghost" style={{ fontSize: 11, padding: '4px 8px', display: 'flex', alignItems: 'center', gap: 4 }}
                        onClick={() => {
                          if (s.subjects.length > 0) openEdit({ ...s.subjects[0], student_id: s.student_id });
                        }}>
                        <Pencil size={11} /> Scores
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>

      {showForm && (
        <Modal title={editing ? 'Edit Score' : 'Record Score'} onClose={closeForm}>
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {!editing && (
              <>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 500, display: 'block', marginBottom: 5 }}>Class Stream <span style={{ color: 'var(--red)' }}>*</span></label>
                  <select className="input-field" value={form.class_stream_id} onChange={e => setForm({ ...form, class_stream_id: e.target.value, student_id: '' })} required>
                    <option value="">Select stream</option>
                    {streams?.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </select>
                </div>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 500, display: 'block', marginBottom: 5 }}>Student <span style={{ color: 'var(--red)' }}>*</span></label>
                  <select className="input-field" value={form.student_id} onChange={e => setForm({ ...form, student_id: e.target.value })} required>
                    <option value="">Select student</option>
                    {streamStudents?.map(s => <option key={s.id} value={s.id}>{s.first_name} {s.last_name} ({s.admission_number})</option>)}
                  </select>
                </div>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 500, display: 'block', marginBottom: 5 }}>Subject <span style={{ color: 'var(--red)' }}>*</span></label>
                  <select className="input-field" value={form.subject_id} onChange={e => setForm({ ...form, subject_id: e.target.value })} required>
                    <option value="">Select subject</option>
                    {subjects?.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </select>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                  <div>
                    <label style={{ fontSize: 12, fontWeight: 500, display: 'block', marginBottom: 5 }}>Term</label>
                    <select className="input-field" value={form.term} onChange={e => setForm({ ...form, term: e.target.value })}>
                      <option value="Term 1">Term 1</option>
                      <option value="Term 2">Term 2</option>
                      <option value="Term 3">Term 3</option>
                    </select>
                  </div>
                  <div>
                    <label style={{ fontSize: 12, fontWeight: 500, display: 'block', marginBottom: 5 }}>Academic Year</label>
                    <input className="input-field" value={form.academic_year} onChange={e => setForm({ ...form, academic_year: e.target.value })} placeholder="2024/2025" />
                  </div>
                </div>
              </>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <div>
                <label style={{ fontSize: 12, fontWeight: 500, display: 'block', marginBottom: 5 }}>Exam Score <span style={{ fontSize: 11, color: 'var(--muted)' }}>(out of 100)</span></label>
                <input type="number" className="input-field" value={form.exam_score} onChange={e => setForm({ ...form, exam_score: e.target.value })} placeholder="0–100" min="0" max="100" step="0.5" required />
              </div>
              <div>
                <label style={{ fontSize: 12, fontWeight: 500, display: 'block', marginBottom: 5 }}>CAT Score <span style={{ fontSize: 11, color: 'var(--muted)' }}>(out of 40)</span></label>
                <input type="number" className="input-field" value={form.cat_score} onChange={e => setForm({ ...form, cat_score: e.target.value })} placeholder="0–40" min="0" max="40" step="0.5" required />
              </div>
            </div>
            <div>
              <label style={{ fontSize: 12, fontWeight: 500, display: 'block', marginBottom: 5 }}>Remarks</label>
              <input className="input-field" value={form.remarks} onChange={e => setForm({ ...form, remarks: e.target.value })} placeholder="Optional teacher remarks" />
            </div>

            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 4 }}>
              <button type="button" className="btn-ghost" onClick={closeForm}>Cancel</button>
              <button type="submit" className="btn-primary" disabled={isSaving}>{isSaving ? 'Saving...' : editing ? 'Update Score' : 'Record Score'}</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}

export default function AssessmentsPage() { return <AuthGuard><AssessmentsPageInner /></AuthGuard>; }
