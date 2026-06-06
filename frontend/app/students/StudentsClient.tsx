'use client';
import Sidebar from '@/components/Sidebar';
import Modal from '@/components/Modal';
import ConfirmDialog from '@/components/ConfirmDialog';
import { PageLoader, EmptyState, ErrorState } from '@/components/States';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { Student, ClassStream } from '@/lib/types';
import { useState, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import toast from 'react-hot-toast';
import { Plus, Pencil, Trash2, Search, Eye } from 'lucide-react';
import Link from 'next/link';

const emptyForm = {
  admission_number: '', first_name: '', last_name: '', date_of_birth: '',
  gender: '', class_stream_id: '', parent_name: '', parent_phone: '',
  parent_email: '', address: '', enrollment_date: '', status: 'Active'
};

export default function StudentsClient() {
  const qc = useQueryClient();
  const searchParams = useSearchParams();
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Student | null>(null);
  const [deleting, setDeleting] = useState<Student | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [search, setSearch] = useState('');
  const [filterStream, setFilterStream] = useState(searchParams.get('stream_id') || '');

  useEffect(() => { setFilterStream(searchParams.get('stream_id') || ''); }, [searchParams]);

  const { data: streams } = useQuery<ClassStream[]>({
    queryKey: ['streams'],
    queryFn: async () => (await api.get('/streams')).data.data,
  });

  const { data, isLoading, error } = useQuery<Student[]>({
    queryKey: ['students', filterStream, search],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (filterStream) params.set('stream_id', filterStream);
      if (search) params.set('search', search);
      return (await api.get(`/students?${params}`)).data.data;
    },
  });

  const createMutation = useMutation({
    mutationFn: (body: typeof emptyForm) => api.post('/students', body),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['students'] }); toast.success('Student registered'); closeForm(); },
    onError: (e: Error) => toast.error(e.message),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, body }: { id: number; body: typeof emptyForm }) => api.put(`/students/${id}`, body),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['students'] }); toast.success('Student updated'); closeForm(); },
    onError: (e: Error) => toast.error(e.message),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => api.delete(`/students/${id}`),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['students'] }); toast.success('Student removed'); setDeleting(null); },
    onError: (e: Error) => toast.error(e.message),
  });

  const openEdit = (s: Student) => {
    setEditing(s);
    setForm({
      admission_number: s.admission_number, first_name: s.first_name, last_name: s.last_name,
      date_of_birth: s.date_of_birth ? s.date_of_birth.split('T')[0] : '',
      gender: s.gender || '', class_stream_id: s.class_stream_id ? String(s.class_stream_id) : '',
      parent_name: s.parent_name || '', parent_phone: s.parent_phone || '',
      parent_email: s.parent_email || '', address: s.address || '',
      enrollment_date: s.enrollment_date ? s.enrollment_date.split('T')[0] : '',
      status: s.status
    });
    setShowForm(true);
  };

  const closeForm = () => { setShowForm(false); setEditing(null); setForm(emptyForm); };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const payload = { ...form, class_stream_id: form.class_stream_id || undefined };
    if (editing) { updateMutation.mutate({ id: editing.id, body: payload as typeof emptyForm }); }
    else { createMutation.mutate(payload as typeof emptyForm); }
  };

  const isSaving = createMutation.isPending || updateMutation.isPending;

  const statusBadge = (status: string) => {
    const cls = status === 'Active' ? 'badge-active' : status === 'Inactive' ? 'badge-inactive' : 'badge-transferred';
    return <span className={`badge ${cls}`}>{status}</span>;
  };

  return (
    <div style={{ display: 'flex', minHeight: '100vh' }}>
      <Sidebar />
      <main style={{ flex: 1, padding: '32px 36px', overflowY: 'auto' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
          <div>
            <h1 style={{ fontSize: 22, fontWeight: 700, color: 'var(--ink)', marginBottom: 2 }}>Students</h1>
            <p style={{ fontSize: 13, color: 'var(--muted)' }}>{data?.length || 0} students found</p>
          </div>
          <button className="btn-primary" onClick={() => setShowForm(true)}>
            <Plus size={15} /> Register Student
          </button>
        </div>

        <div style={{ display: 'flex', gap: 10, marginBottom: 20 }}>
          <div style={{ position: 'relative', flex: 1, maxWidth: 320 }}>
            <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--muted)' }} />
            <input className="input-field" style={{ paddingLeft: 32 }} placeholder="Search by name or admission number..." value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          <select className="input-field" style={{ width: 180 }} value={filterStream} onChange={e => setFilterStream(e.target.value)}>
            <option value="">All Streams</option>
            {streams?.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </div>

        {isLoading && <PageLoader />}
        {error && <ErrorState message="Failed to load students" />}
        {data && data.length === 0 && <EmptyState message="No students found" description="Register a student to get started" />}

        {data && data.length > 0 && (
          <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
            <table>
              <thead>
                <tr>
                  <th>Admission No.</th>
                  <th>Full Name</th>
                  <th>Stream</th>
                  <th>Gender</th>
                  <th>Status</th>
                  <th>Parent Contact</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {data.map(s => (
                  <tr key={s.id}>
                    <td><span className="font-mono" style={{ fontSize: 12 }}>{s.admission_number}</span></td>
                    <td style={{ fontWeight: 500 }}>{s.first_name} {s.last_name}</td>
                    <td>{s.stream_name || <span style={{ color: 'var(--muted)' }}>Unassigned</span>}</td>
                    <td>{s.gender || '-'}</td>
                    <td>{statusBadge(s.status)}</td>
                    <td style={{ color: 'var(--muted)' }}>{s.parent_phone || '-'}</td>
                    <td>
                      <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
                        <Link href={`/results?student_id=${s.id}`} title="View results" style={{ display: 'flex', alignItems: 'center', padding: '5px 8px', borderRadius: 5, border: '1px solid var(--border)', color: 'var(--muted)', textDecoration: 'none' }}>
                          <Eye size={12} />
                        </Link>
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
        <Modal title={editing ? 'Edit Student' : 'Register Student'} onClose={closeForm} maxWidth={600}>
          <form onSubmit={handleSubmit} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
            <div>
              <label style={{ fontSize: 12, fontWeight: 500, display: 'block', marginBottom: 5 }}>Admission Number <span style={{ color: 'var(--red)' }}>*</span></label>
              <input className="input-field" value={form.admission_number} onChange={e => setForm({ ...form, admission_number: e.target.value })} placeholder="ADM/2024/001" required disabled={!!editing} />
            </div>
            <div>
              <label style={{ fontSize: 12, fontWeight: 500, display: 'block', marginBottom: 5 }}>Stream</label>
              <select className="input-field" value={form.class_stream_id} onChange={e => setForm({ ...form, class_stream_id: e.target.value })}>
                <option value="">Select stream</option>
                {streams?.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
            <div>
              <label style={{ fontSize: 12, fontWeight: 500, display: 'block', marginBottom: 5 }}>First Name <span style={{ color: 'var(--red)' }}>*</span></label>
              <input className="input-field" value={form.first_name} onChange={e => setForm({ ...form, first_name: e.target.value })} placeholder="First name" required />
            </div>
            <div>
              <label style={{ fontSize: 12, fontWeight: 500, display: 'block', marginBottom: 5 }}>Last Name <span style={{ color: 'var(--red)' }}>*</span></label>
              <input className="input-field" value={form.last_name} onChange={e => setForm({ ...form, last_name: e.target.value })} placeholder="Last name" required />
            </div>
            <div>
              <label style={{ fontSize: 12, fontWeight: 500, display: 'block', marginBottom: 5 }}>Date of Birth</label>
              <input type="date" className="input-field" value={form.date_of_birth} onChange={e => setForm({ ...form, date_of_birth: e.target.value })} />
            </div>
            <div>
              <label style={{ fontSize: 12, fontWeight: 500, display: 'block', marginBottom: 5 }}>Gender</label>
              <select className="input-field" value={form.gender} onChange={e => setForm({ ...form, gender: e.target.value })}>
                <option value="">Select gender</option>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
              </select>
            </div>
            <div>
              <label style={{ fontSize: 12, fontWeight: 500, display: 'block', marginBottom: 5 }}>Parent / Guardian Name</label>
              <input className="input-field" value={form.parent_name} onChange={e => setForm({ ...form, parent_name: e.target.value })} placeholder="Full name" />
            </div>
            <div>
              <label style={{ fontSize: 12, fontWeight: 500, display: 'block', marginBottom: 5 }}>Parent Phone</label>
              <input className="input-field" value={form.parent_phone} onChange={e => setForm({ ...form, parent_phone: e.target.value })} placeholder="+254 700 000 000" />
            </div>
            <div>
              <label style={{ fontSize: 12, fontWeight: 500, display: 'block', marginBottom: 5 }}>Parent Email</label>
              <input type="email" className="input-field" value={form.parent_email} onChange={e => setForm({ ...form, parent_email: e.target.value })} placeholder="parent@email.com" />
            </div>
            <div>
              <label style={{ fontSize: 12, fontWeight: 500, display: 'block', marginBottom: 5 }}>Enrollment Date</label>
              <input type="date" className="input-field" value={form.enrollment_date} onChange={e => setForm({ ...form, enrollment_date: e.target.value })} />
            </div>
            <div style={{ gridColumn: 'span 2' }}>
              <label style={{ fontSize: 12, fontWeight: 500, display: 'block', marginBottom: 5 }}>Address</label>
              <input className="input-field" value={form.address} onChange={e => setForm({ ...form, address: e.target.value })} placeholder="Home address" />
            </div>
            {editing && (
              <div>
                <label style={{ fontSize: 12, fontWeight: 500, display: 'block', marginBottom: 5 }}>Status</label>
                <select className="input-field" value={form.status} onChange={e => setForm({ ...form, status: e.target.value })}>
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                  <option value="Transferred">Transferred</option>
                </select>
              </div>
            )}
            <div style={{ gridColumn: 'span 2', display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 4 }}>
              <button type="button" className="btn-ghost" onClick={closeForm}>Cancel</button>
              <button type="submit" className="btn-primary" disabled={isSaving}>{isSaving ? 'Saving...' : editing ? 'Update Student' : 'Register Student'}</button>
            </div>
          </form>
        </Modal>
      )}

      {deleting && (
        <ConfirmDialog
          title="Remove Student"
          message={`Remove ${deleting.first_name} ${deleting.last_name} (${deleting.admission_number})? All their assessment records will also be deleted.`}
          onConfirm={() => deleteMutation.mutate(deleting.id)}
          onClose={() => setDeleting(null)}
          loading={deleteMutation.isPending}
        />
      )}
    </div>
  );
}
