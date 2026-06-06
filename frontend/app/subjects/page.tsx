'use client';
import AuthGuard from '@/components/AuthGuard';
import Sidebar from '@/components/Sidebar';
import Modal from '@/components/Modal';
import ConfirmDialog from '@/components/ConfirmDialog';
import { PageLoader, EmptyState, ErrorState } from '@/components/States';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { Subject, ClassStream } from '@/lib/types';
import { useState } from 'react';
import toast from 'react-hot-toast';
import { Plus, Pencil, Trash2, Link2 } from 'lucide-react';

const emptyForm = { name: '', code: '', description: '' };

function SubjectsPageInner() {
  const qc = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Subject | null>(null);
  const [deleting, setDeleting] = useState<Subject | null>(null);
  const [assigning, setAssigning] = useState<Subject | null>(null);
  const [assignStreamId, setAssignStreamId] = useState('');
  const [form, setForm] = useState(emptyForm);

  const { data, isLoading, error } = useQuery<Subject[]>({
    queryKey: ['subjects'],
    queryFn: async () => (await api.get('/subjects')).data.data,
  });

  const { data: streams } = useQuery<ClassStream[]>({
    queryKey: ['streams'],
    queryFn: async () => (await api.get('/streams')).data.data,
  });

  const createMutation = useMutation({
    mutationFn: (body: typeof emptyForm) => api.post('/subjects', body),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['subjects'] }); toast.success('Subject created'); closeForm(); },
    onError: (e: Error) => toast.error(e.message),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, body }: { id: number; body: typeof emptyForm }) => api.put(`/subjects/${id}`, body),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['subjects'] }); toast.success('Subject updated'); closeForm(); },
    onError: (e: Error) => toast.error(e.message),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => api.delete(`/subjects/${id}`),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['subjects'] }); toast.success('Subject deleted'); setDeleting(null); },
    onError: (e: Error) => toast.error(e.message),
  });

  const assignMutation = useMutation({
    mutationFn: ({ stream_id, subject_id }: { stream_id: number; subject_id: number }) =>
      api.post('/subjects/assign', { stream_id, subject_id }),
    onSuccess: () => { toast.success('Subject assigned to stream'); setAssigning(null); setAssignStreamId(''); },
    onError: (e: Error) => toast.error(e.message),
  });

  const openEdit = (s: Subject) => { setEditing(s); setForm({ name: s.name, code: s.code, description: s.description || '' }); setShowForm(true); };
  const closeForm = () => { setShowForm(false); setEditing(null); setForm(emptyForm); };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editing) { updateMutation.mutate({ id: editing.id, body: form }); }
    else { createMutation.mutate(form); }
  };

  const isSaving = createMutation.isPending || updateMutation.isPending;

  return (
    <div style={{ display: 'flex', minHeight: '100vh' }}>
      <Sidebar />
      <main style={{ flex: 1, padding: '32px 36px', overflowY: 'auto' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
          <div>
            <h1 style={{ fontSize: 22, fontWeight: 700, color: 'var(--ink)', marginBottom: 2 }}>Subjects</h1>
            <p style={{ fontSize: 13, color: 'var(--muted)' }}>{data?.length || 0} subjects configured</p>
          </div>
          <button className="btn-primary" onClick={() => setShowForm(true)}>
            <Plus size={15} /> New Subject
          </button>
        </div>

        {isLoading && <PageLoader />}
        {error && <ErrorState message="Failed to load subjects" />}
        {data && data.length === 0 && <EmptyState message="No subjects yet" description="Add subjects offered at Ikonex Academy" />}

        {data && data.length > 0 && (
          <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
            <table>
              <thead>
                <tr>
                  <th>Code</th>
                  <th>Subject Name</th>
                  <th>Description</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {data.map(s => (
                  <tr key={s.id}>
                    <td><span className="font-mono" style={{ fontSize: 12, fontWeight: 600, color: 'var(--navy)' }}>{s.code}</span></td>
                    <td style={{ fontWeight: 500 }}>{s.name}</td>
                    <td style={{ color: 'var(--muted)' }}>{s.description || '-'}</td>
                    <td>
                      <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
                        <button className="btn-ghost" style={{ padding: '5px 10px', display: 'flex', alignItems: 'center', gap: 5 }} onClick={() => { setAssigning(s); setAssignStreamId(''); }}>
                          <Link2 size={12} /> Assign
                        </button>
                        <button className="btn-ghost" style={{ padding: '5px 10px', display: 'flex', alignItems: 'center', gap: 5 }} onClick={() => openEdit(s)}>
                          <Pencil size={12} />
                        </button>
                        <button className="btn-danger" style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '5px 10px' }} onClick={() => setDeleting(s)}>
                          <Trash2 size={12} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>

      {showForm && (
        <Modal title={editing ? 'Edit Subject' : 'New Subject'} onClose={closeForm}>
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div>
              <label style={{ fontSize: 12, fontWeight: 500, display: 'block', marginBottom: 5 }}>Subject Name <span style={{ color: 'var(--red)' }}>*</span></label>
              <input className="input-field" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="e.g. Mathematics" required />
            </div>
            <div>
              <label style={{ fontSize: 12, fontWeight: 500, display: 'block', marginBottom: 5 }}>Subject Code <span style={{ color: 'var(--red)' }}>*</span></label>
              <input className="input-field" value={form.code} onChange={e => setForm({ ...form, code: e.target.value.toUpperCase() })} placeholder="e.g. MATH" required />
            </div>
            <div>
              <label style={{ fontSize: 12, fontWeight: 500, display: 'block', marginBottom: 5 }}>Description</label>
              <input className="input-field" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="Optional" />
            </div>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 4 }}>
              <button type="button" className="btn-ghost" onClick={closeForm}>Cancel</button>
              <button type="submit" className="btn-primary" disabled={isSaving}>{isSaving ? 'Saving...' : editing ? 'Update Subject' : 'Create Subject'}</button>
            </div>
          </form>
        </Modal>
      )}

      {assigning && (
        <Modal title={`Assign "${assigning.name}" to Stream`} onClose={() => setAssigning(null)}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div>
              <label style={{ fontSize: 12, fontWeight: 500, display: 'block', marginBottom: 5 }}>Select Class Stream</label>
              <select className="input-field" value={assignStreamId} onChange={e => setAssignStreamId(e.target.value)}>
                <option value="">Choose stream...</option>
                {streams?.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
              <button className="btn-ghost" onClick={() => setAssigning(null)}>Cancel</button>
              <button
                className="btn-primary"
                disabled={!assignStreamId || assignMutation.isPending}
                onClick={() => assignMutation.mutate({ stream_id: Number(assignStreamId), subject_id: assigning.id })}
              >{assignMutation.isPending ? 'Assigning...' : 'Assign Subject'}</button>
            </div>
          </div>
        </Modal>
      )}

      {deleting && (
        <ConfirmDialog
          title="Delete Subject"
          message={`Delete "${deleting.name}"? All assessment records for this subject will also be deleted.`}
          onConfirm={() => deleteMutation.mutate(deleting.id)}
          onClose={() => setDeleting(null)}
          loading={deleteMutation.isPending}
        />
      )}
    </div>
  );
}

export default function SubjectsPage() { return <AuthGuard><SubjectsPageInner /></AuthGuard>; }
