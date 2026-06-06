'use client';
import AuthGuard from '@/components/AuthGuard';
import Sidebar from '@/components/Sidebar';
import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import { PageLoader, ErrorState } from '@/components/States';
import { Users, GraduationCap, BookOpen, BarChart2 } from 'lucide-react';

interface DashboardStats {
  streams: number;
  students: number;
  subjects: number;
  active_students: number;
  assessments_recorded: number;
}

export default function DashboardPage() {
  return (
    <AuthGuard>
      <Dashboard />
    </AuthGuard>
  );
}

function Dashboard() {
  const { data, isLoading, error } = useQuery<DashboardStats>({
    queryKey: ['dashboard'],
    queryFn: async () => {
      const [streamsRes, studentsRes, subjectsRes] = await Promise.all([
        api.get('/streams'),
        api.get('/students'),
        api.get('/subjects'),
      ]);
      return {
        streams: streamsRes.data.data.length,
        students: studentsRes.data.data.length,
        active_students: studentsRes.data.data.filter((s: { status: string }) => s.status === 'Active').length,
        subjects: subjectsRes.data.data.length,
        assessments_recorded: 0,
      };
    },
  });

  return (
    <div style={{ display: 'flex', minHeight: '100vh' }}>
      <Sidebar />
      <main style={{ flex: 1, padding: '32px 36px', overflowY: 'auto' }}>
        <div style={{ marginBottom: 28 }}>
          <h1 style={{ fontSize: 22, fontWeight: 700, color: 'var(--ink)', marginBottom: 4 }}>Dashboard</h1>
          <p style={{ fontSize: 13, color: 'var(--muted)' }}>Overview of Ikonex Academy, Academic Year 2024/2025</p>
        </div>

        {isLoading && <PageLoader />}
        {error && <ErrorState message="Failed to load dashboard data. Ensure the backend is running." />}

        {data && (
          <>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16, marginBottom: 32 }}>
              <StatCard label="Class Streams" value={data.streams} icon={<GraduationCap size={18} />} />
              <StatCard label="Total Students" value={data.students} sub={`${data.active_students} active`} icon={<Users size={18} />} />
              <StatCard label="Subjects" value={data.subjects} icon={<BookOpen size={18} />} />
              <StatCard label="Assessments" value={data.assessments_recorded} icon={<BarChart2 size={18} />} />
            </div>

            <div className="card" style={{ padding: '24px 28px' }}>
              <h2 style={{ fontSize: 14, fontWeight: 600, marginBottom: 14, color: 'var(--ink)' }}>Getting Started</h2>
              <ol style={{ paddingLeft: 18, color: 'var(--muted)', fontSize: 13, lineHeight: 2.2, margin: 0 }}>
                <li>Create class streams (e.g. Form 1A, Form 2B) under <strong style={{ color: 'var(--ink)' }}>Class Streams</strong></li>
                <li>Add subjects and assign them to streams under <strong style={{ color: 'var(--ink)' }}>Subjects</strong></li>
                <li>Register students and assign to a stream under <strong style={{ color: 'var(--ink)' }}>Students</strong></li>
                <li>Record exam and CAT scores per student per subject under <strong style={{ color: 'var(--ink)' }}>Assessments</strong></li>
                <li>View rankings and download PDF reports under <strong style={{ color: 'var(--ink)' }}>Results</strong></li>
              </ol>
            </div>
          </>
        )}
      </main>
    </div>
  );
}

function StatCard({ label, value, sub, icon }: { label: string; value: number; sub?: string; icon: React.ReactNode }) {
  return (
    <div className="stat-card">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
        <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>{label}</span>
        <span style={{ color: 'var(--navy)', opacity: 0.5 }}>{icon}</span>
      </div>
      <div style={{ fontSize: 28, fontWeight: 700, color: 'var(--ink)', lineHeight: 1 }}>{value}</div>
      {sub && <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 4 }}>{sub}</div>}
    </div>
  );
}
