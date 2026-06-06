'use client';
import AuthGuard from '@/components/AuthGuard';
import Sidebar from '@/components/Sidebar';
import Modal from '@/components/Modal';
import { PageLoader, ErrorState } from '@/components/States';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { GradingScale } from '@/lib/types';
import { useState } from 'react';
import toast from 'react-hot-toast';
import { Pencil } from 'lucide-react';

function GradingPageInner() {
  const qc = useQueryClient();
  const [editing, setEditing] = useState<GradingScale | null>(null);
  const [form, setForm] = useState({ min_score: '', max_score: '', grade: '', remarks: '' });

  const { data, isLoading, error } = useQuery<GradingScale[]>({
    queryKey: ['grading-scales'],
    queryFn: async () => (await api.get('/grading-scales')).data.data,
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, body }: { id: number; body: typeof form }) => api.put(`/grading-scales/${id}`, body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['grading-scales'] });
      toast.success('Grade scale updated');
      setEditing(null);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const openEdit = (g: GradingScale) => {
    setEditing(g);
    setForm({ min_score: String(g.min_score), max_score: String(g.max_score), grade: g.grade, remarks: g.remarks });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editing) updateMutation.mutate({ id: editing.id, body: form });
  };

  const gradeColor = (grade: string) => {
    const map: Record<string, string> = { A: '#dcfce7', B: '#dbeafe', C: '#fef9c3', D: '#fed7aa', E: '#f3e8ff', F: '#fee2e2' };
    return map[grade] || '#f3f4f6';
  };

  const gradeText = (grade: string) => {
    const map: Record<string, string> = { A: '#166534', B: '#1e40af', C: '#854d0e', D: '#7c2d12', E: '#581c87', F: '#991b1b' };
    return map[grade] || '#374151';
  };

  return (
    <div style={{ display: 'flex', minHeight: '100vh' }}>
      <Sidebar />
      <main style={{ flex: 1, padding: '32px 36px', overflowY: 'auto' }}>
        <div style={{ marginBottom: 24 }}>
          <h1 style={{ fontSize: 22, fontWeight: 700, color: 'var(--ink)', marginBottom: 4 }}>Grading Scales</h1>
          <p style={{ fontSize: 13, color: 'var(--muted)' }}>Configure the grading boundaries used for assessment results</p>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24 }}>
          <div>
            {isLoading && <PageLoader />}
            {error && <ErrorState message="Failed to load grading scales" />}
            {data && (
              <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
                <table>
                  <thead>
                    <tr>
                      <th>Grade</th>
                      <th>Min Score</th>
                      <th>Max Score</th>
                      <th>Remarks</th>
                      <th></th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.map(g => (
                      <tr key={g.id}>
                        <td>
                          <span style={{
                            display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                            width: 32, height: 32, borderRadius: 7, fontWeight: 700, fontSize: 15,
                            background: gradeColor(g.grade), color: gradeText(g.grade)
                          }}>{g.grade}</span>
                        </td>
                        <td style={{ fontWeight: 500 }}>{g.min_score}</td>
                        <td style={{ fontWeight: 500 }}>{g.max_score}</td>
                        <td style={{ color: 'var(--muted)' }}>{g.remarks}</td>
                        <td>
                          <button className="btn-ghost" style={{ padding: '5px 10px', display: 'flex', alignItems: 'center', gap: 5 }} onClick={() => openEdit(g)}>
                            <Pencil size={12} /> Edit
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="card">
            <h2 style={{ fontSize: 14, fontWeight: 600, marginBottom: 14 }}>About Grading</h2>
            <p style={{ fontSize: 13, color: 'var(--muted)', lineHeight: 1.8, marginBottom: 14 }}>
              Grades are automatically assigned based on the total score (Exam + CAT). Each student's combined score is matched against these ranges to determine their grade and remarks.
            </p>
            <div style={{ background: 'var(--sand)', borderRadius: 8, padding: '14px 16px' }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 8 }}>Score Range</div>
              <div style={{ fontSize: 13, color: 'var(--ink)' }}>
                Exam scores are out of <strong>100</strong>. CAT scores are out of <strong>40</strong>. The combined total is out of <strong>140</strong>.
              </div>
            </div>
          </div>
        </div>
      </main>

      {editing && (
        <Modal title={`Edit Grade: ${editing.grade}`} onClose={() => setEditing(null)} maxWidth={400}>
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <div>
                <label style={{ fontSize: 12, fontWeight: 500, display: 'block', marginBottom: 5 }}>Min Score</label>
                <input type="number" className="input-field" value={form.min_score} onChange={e => setForm({ ...form, min_score: e.target.value })} step="0.01" required />
              </div>
              <div>
                <label style={{ fontSize: 12, fontWeight: 500, display: 'block', marginBottom: 5 }}>Max Score</label>
                <input type="number" className="input-field" value={form.max_score} onChange={e => setForm({ ...form, max_score: e.target.value })} step="0.01" required />
              </div>
            </div>
            <div>
              <label style={{ fontSize: 12, fontWeight: 500, display: 'block', marginBottom: 5 }}>Grade Label</label>
              <input className="input-field" value={form.grade} onChange={e => setForm({ ...form, grade: e.target.value.toUpperCase() })} maxLength={5} required />
            </div>
            <div>
              <label style={{ fontSize: 12, fontWeight: 500, display: 'block', marginBottom: 5 }}>Remarks</label>
              <input className="input-field" value={form.remarks} onChange={e => setForm({ ...form, remarks: e.target.value })} placeholder="e.g. Excellent" required />
            </div>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 4 }}>
              <button type="button" className="btn-ghost" onClick={() => setEditing(null)}>Cancel</button>
              <button type="submit" className="btn-primary" disabled={updateMutation.isPending}>
                {updateMutation.isPending ? 'Saving...' : 'Update Scale'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}

export default function GradingPage() { return <AuthGuard><GradingPageInner /></AuthGuard>; }
