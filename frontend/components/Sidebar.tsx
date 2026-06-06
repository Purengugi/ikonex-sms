'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/lib/auth';
import {
  LayoutDashboard, Users, BookOpen, GraduationCap,
  BarChart2, Settings, ChevronRight, LogOut
} from 'lucide-react';

const navItems = [
  { label: 'Dashboard', href: '/', icon: LayoutDashboard },
  { label: 'Class Streams', href: '/streams', icon: GraduationCap },
  { label: 'Students', href: '/students', icon: Users },
  { label: 'Subjects', href: '/subjects', icon: BookOpen },
  { label: 'Assessments', href: '/assessments', icon: BarChart2 },
  { label: 'Results', href: '/results', icon: ChevronRight },
  { label: 'Grading Scales', href: '/grading', icon: Settings },
];

export default function Sidebar() {
  const pathname = usePathname();
  const { user, logout } = useAuth();

  return (
    <aside className="sidebar flex flex-col">
      <div style={{ padding: '24px 20px 20px', borderBottom: '1px solid rgba(255,255,255,0.07)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{
            width: 32, height: 32, background: 'var(--red)',
            borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 14, fontWeight: 700, color: 'white', flexShrink: 0
          }}>IA</div>
          <div>
            <div style={{ color: 'white', fontWeight: 700, fontSize: 13, lineHeight: 1.2 }}>Ikonex Academy</div>
            <div style={{ color: '#6b8099', fontSize: 11 }}>Management System</div>
          </div>
        </div>
      </div>

      <nav style={{ flex: 1, padding: '12px 0' }}>
        <div className="section-header">Navigation</div>
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href || (item.href !== '/' && pathname.startsWith(item.href));
          return (
            <Link key={item.href} href={item.href} className={`nav-item ${active ? 'active' : ''}`}>
              <Icon size={15} />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div style={{ borderTop: '1px solid rgba(255,255,255,0.07)', padding: '16px 8px 12px' }}>
        {user && (
          <div style={{ padding: '10px 12px', marginBottom: 4 }}>
            <div style={{ fontSize: 12, fontWeight: 600, color: 'white', marginBottom: 2 }}>{user.full_name}</div>
            <div style={{ fontSize: 11, color: '#5a7080' }}>{user.email}</div>
          </div>
        )}
        <button
          onClick={logout}
          style={{
            display: 'flex', alignItems: 'center', gap: 8,
            width: '100%', padding: '9px 12px', borderRadius: 6,
            background: 'none', border: 'none', cursor: 'pointer',
            color: '#6b8099', fontSize: 13, fontWeight: 500,
            transition: 'all 0.15s',
          }}
          onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.background = 'rgba(192,57,43,0.15)'; (e.currentTarget as HTMLButtonElement).style.color = '#e74c3c'; }}
          onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.background = 'none'; (e.currentTarget as HTMLButtonElement).style.color = '#6b8099'; }}
        >
          <LogOut size={14} />
          Sign out
        </button>
        <div style={{ padding: '10px 12px 0', fontSize: 10, color: '#4a6070' }}>
          © {new Date().getFullYear()} Ikonex Academy
        </div>
      </div>
    </aside>
  );
}
