'use client';
import AuthGuard from '@/components/AuthGuard';
import Sidebar from '@/components/Sidebar';
import Modal from '@/components/Modal';
import ConfirmDialog from '@/components/ConfirmDialog';
import { PageLoader, EmptyState, ErrorState } from '@/components/States';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { ClassStream } from '@/lib/types';
import { useState } from 'react';
import toast from 'react-hot-toast';
import { Plus, Pencil, Trash2, Users } from 'lucide-react';
import Link from 'next/link';

const emptyForm = { name: '', description: '', academic_year: '2024/2025' };

function StreamsPageInner() {
  const qc = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<ClassStream | null>(null);
  const [deleting, setDeleting] = useState<ClassStream | null>(null);
  const [form, setForm] = useState(emptyForm);

  const { data, isLoading, error } = useQuery<ClassStream[]>({
    queryKey: ['streams'],
    queryFn: async () => (await api.get('/streams')).data.data,
  });

  const createMutation = useMutation({
    mutationFn: (body: typeof emptyForm) => api.post('/streams', body),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['streams'] }); toast.success('Stream created'); closeForm(); },
    onError: (e: Error) => toast.error(e.message),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, body }: { id: number; body: typeof emptyForm }) => api.put(`/streams/${id}`, body),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['streams'] }); toast.success('Stream updated'); closeForm(); },
    onError: (e: Error) => toast.error(e.message),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => api.delete(`/streams/${id}`),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['streams'] }); toast.success('Stream deleted'); setDeleting(null); },
    onError: (e: Error) => toast.error(e.message),
  });

  const openEdit = (s: ClassStream) => { setEditing(s); setForm({ name: s.name, description: s.description || '', academic_year: s.academic_year }); setShowForm(true); };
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
            <h1 style={{ fontSize: 22, fontWeight: 700, color: 'var(--ink)', marginBottom: 2 }}>Class Streams</h1>
            <p style={{ fontSize: 13, color: 'var(--muted)' }}>{data?.length || 0} streams configured</p>
          </div>
          <button className="btn-primary" onClick={() => setShowForm(true)}>
            <Plus size={15} /> New Stream
          </button>
        </div>

        {isLoading && <PageLoader />}
        {error && <ErrorState message="Failed to load streams" />}

        {data && data.length === 0 && <EmptyState message="No class streams yet" description="Create a stream like Form 1A to get started" />}

        {data && data.length > 0 && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 16 }}>
            {data.map((s) => (
              <div key={s.id} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
                  <div>
                    <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--ink)', marginBottom: 3 }}>{s.name}</div>
                    <div style={{ fontSize: 12, color: 'var(--muted)' }}>{s.academic_year}</div>
                    {s.description && <div style={{ fontSize: 12, color: '#888', marginTop: 4 }}>{s.description}</div>}
                  </div>
                  <div style={{
                    background: 'var(--sand)', borderRadius: 8, padding: '6px 12px',
                    fontSize: 13, fontWeight: 600, color: 'var(--navy)', display: 'flex', alignItems: 'center', gap: 5
                  }}>
                    <Users size={13} /> {s.student_count || 0}
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center', paddingTop: 8, borderTop: '1px solid var(--border)' }}>
                  <Link href={`/students?stream_id=${s.id}`} style={{ fontSize: 12, color: 'var(--navy)', fontWeight: 500, textDecoration: 'none' }}>View Students</Link>
                  <span style={{ color: 'var(--border)', fontSize: 16, marginLeft: 'auto' }} />
                  <button className="btn-ghost" style={{ padding: '5px 10px', display: 'flex', alignItems: 'center', gap: 5 }} onClick={() => openEdit(s)}>
                    <Pencil size={12} /> Edit
                  </button>
                  <button className="btn-danger" style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '5px 10px' }} onClick={() => setDeleting(s)}>
                    <Trash2 size={12} /> Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      {showForm && (
        <Modal title={editing ? 'Edit Stream' : 'New Class Stream'} onClose={closeForm}>
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div>
              <label style={{ fontSize: 12, fontWeight: 500, color: 'var(--ink)', display: 'block', marginBottom: 5 }}>Stream Name <span style={{ color: 'var(--red)' }}>*</span></label>
              <input className="input-field" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="e.g. Form 1A" required />
            </div>
            <div>
              <label style={{ fontSize: 12, fontWeight: 500, color: 'var(--ink)', display: 'block', marginBottom: 5 }}>Description</label>
              <input className="input-field" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="Optional description" />
            </div>
            <div>
              <label style={{ fontSize: 12, fontWeight: 500, color: 'var(--ink)', display: 'block', marginBottom: 5 }}>Academic Year</label>
              <input className="input-field" value={form.academic_year} onChange={e => setForm({ ...form, academic_year: e.target.value })} placeholder="2024/2025" />
            </div>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 6 }}>
              <button type="button" className="btn-ghost" onClick={closeForm}>Cancel</button>
              <button type="submit" className="btn-primary" disabled={isSaving}>{isSaving ? 'Saving...' : editing ? 'Update Stream' : 'Create Stream'}</button>
            </div>
          </form>
        </Modal>
      )}

      {deleting && (
        <ConfirmDialog
          title="Delete Stream"
          message={`Are you sure you want to delete "${deleting.name}"? Students in this stream will be unassigned.`}
          onConfirm={() => deleteMutation.mutate(deleting.id)}
          onClose={() => setDeleting(null)}
          loading={deleteMutation.isPending}
        />
      )}
    </div>
  );
}

export default function StreamsPage() { return <AuthGuard><StreamsPageInner /></AuthGuard>; }
