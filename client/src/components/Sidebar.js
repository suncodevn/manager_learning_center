'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { useBranch } from '@/contexts/BranchContext';

// roles: which roles can see this menu item
const menuItems = [
  {
    label: 'Tổng quan',
    href: '/dashboard/[id]',
    roles: ['admin', 'manager', 'teacher', 'staff'],
    icon: (
      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6A2.25 2.25 0 016 3.75h2.25A2.25 2.25 0 0110.5 6v2.25a2.25 2.25 0 01-2.25 2.25H6a2.25 2.25 0 01-2.25-2.25V6zM3.75 15.75A2.25 2.25 0 016 13.5h2.25a2.25 2.25 0 012.25 2.25V18a2.25 2.25 0 01-2.25 2.25H6A2.25 2.25 0 013.75 18v-2.25zM13.5 6a2.25 2.25 0 012.25-2.25H18A2.25 2.25 0 0120.25 6v2.25A2.25 2.25 0 0118 10.5h-2.25a2.25 2.25 0 01-2.25-2.25V6zM13.5 15.75a2.25 2.25 0 012.25-2.25H18a2.25 2.25 0 012.25 2.25V18A2.25 2.25 0 0118 20.25h-2.25A2.25 2.25 0 0113.5 18v-2.25z" />
      </svg>
    )
  },
  {
    label: 'Phòng học',
    href: '/dashboard/[id]/rooms',
    roles: ['admin', 'manager', 'staff'],
    icon: (
      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 21v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21m0 0h4.5V3.545M12.75 21h7.5V10.75M2.25 21h1.5m18 0h-18M2.25 9l4.5-1.636M18.75 3l-1.5.545m0 6.205l3 1m1.5.5l-1.5-.5M6.75 7.364V3h-3v18m3-13.636l10.5-3.819" />
      </svg>
    )
  },
  {
    label: 'Học viên',
    href: '/dashboard/[id]/students',
    roles: ['admin', 'manager', 'staff'],
    icon: (
      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M4.26 10.147a60.438 60.438 0 0 0-.491 6.347A48.62 48.62 0 0 1 12 20.904a48.62 48.62 0 0 1 8.232-4.41 60.46 60.46 0 0 0-.491-6.347m-15.482 0a23.54 23.54 0 0 0-2.688 6.828c3.94 1.02 7.415 2.662 10.42 4.835a47.78 47.78 0 0 1 10.42-4.835 23.544 23.544 0 0 0-2.688-6.828m-15.482 0A23.54 23.54 0 0 1 12 2.25a23.54 23.54 0 0 1 7.742 7.897" />
      </svg>
    )
  },
  {
    label: 'Giáo viên',
    href: '/dashboard/[id]/teachers',
    roles: ['admin', 'manager', 'staff'],
    icon: (
      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" />
      </svg>
    )
  },
  {
    label: 'Lớp học',
    href: '/dashboard/[id]/classes',
    roles: ['admin', 'manager', 'teacher', 'staff'],
    icon: (
      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.042A8.967 8.967 0 006 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 016 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 016-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0018 18a8.967 8.967 0 00-6 2.292m0-14.25v14.25" />
      </svg>
    )
  },
  {
    label: 'Điểm danh',
    href: '/dashboard/[id]/attendance',
    roles: ['admin', 'manager', 'teacher', 'staff'],
    icon: (
      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
    )
  },
  {
    label: 'Tài chính',
    href: '/dashboard/[id]/finance',
    roles: ['admin', 'manager', 'staff'],
    icon: (
      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 18.75a60.07 60.07 0 0115.797 2.101c.727.198 1.453-.342 1.453-1.096V18.75M3.75 4.5v.75A.75.75 0 013 6h-.75m0 0v-.375c0-.621.504-1.125 1.125-1.125H20.25M2.25 6v9m18-10.5v.75c0 .414.336.75.75.75h.75m-1.5-1.5h.375c.621 0 1.125.504 1.125 1.125v9.75c0 .621-.504 1.125-1.125 1.125h-.375m1.5-1.5H21a.75.75 0 00-.75.75v.75m0 0H3.75m0 0h-.375a1.125 1.125 0 01-1.125-1.125V15m1.5 1.5v-.75A.75.75 0 003 15h-.75M15 10.5a3 3 0 11-6 0 3 3 0 016 0zm3 0h.008v.008H18V10.5zm-12 0h.008v.008H6V10.5z" />
      </svg>
    )
  }
];

export default function Sidebar({ branchId }) {
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const { currentBranch } = useBranch();

  const roleLabels = {
    admin: 'Quản trị viên',
    manager: 'Quản lý',
    teacher: 'Giáo viên',
    staff: 'Nhân viên'
  };

  const roleColors = {
    admin: 'from-danger-500 to-primary-500',
    manager: 'from-primary-500 to-accent-500',
    teacher: 'from-accent-500 to-warning-500',
    staff: 'from-warning-500 to-primary-500'
  };

  // Filter menu items based on user role
  const userRole = user?.role || 'staff';
  const visibleMenuItems = menuItems.filter(item => item.roles.includes(userRole));

  return (
    <aside className="fixed left-0 top-0 bottom-0 w-64 bg-dark-900/80 backdrop-blur-xl border-r border-white/5 flex flex-col z-30">
      {/* Logo area */}
      <div className="p-5 border-b border-white/5">
        <Link href="/branches" className="flex items-center gap-3 group">
          <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-primary-500 to-primary-700 flex items-center justify-center group-hover:scale-110 transition-transform">
            <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
            </svg>
          </div>
          <div>
            <h1 className="text-sm font-bold text-white">EduCenter</h1>
            <p className="text-[10px] text-dark-400 truncate max-w-[140px]">{currentBranch?.name || 'Cơ sở'}</p>
          </div>
        </Link>
      </div>

      {/* Role indicator */}
      <div className="px-5 py-3 border-b border-white/5">
        <div className={`px-3 py-1.5 rounded-lg bg-gradient-to-r ${roleColors[userRole]} bg-opacity-10 text-center`}
          style={{ background: `linear-gradient(to right, var(--tw-gradient-from) / 0.1, var(--tw-gradient-to) / 0.1)` }}>
          <p className="text-[10px] text-dark-400 uppercase tracking-wider">Vai trò</p>
          <p className="text-xs font-semibold text-white">{roleLabels[userRole]}</p>
        </div>
      </div>

      {/* Navigation - filtered by role */}
      <nav className="flex-1 py-4 px-3 space-y-1 overflow-y-auto">
        {visibleMenuItems.map((item) => {
          const href = item.href.replace('[id]', branchId);
          const isActive = pathname === href || (item.href === '/dashboard/[id]' && pathname === `/dashboard/${branchId}`);

          return (
            <Link
              key={item.label}
              href={href}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 ${
                isActive
                  ? 'bg-primary-500/15 text-primary-300 shadow-sm'
                  : 'text-dark-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <span className={isActive ? 'text-primary-400' : ''}>{item.icon}</span>
              {item.label}
              {isActive && (
                <div className="ml-auto w-1.5 h-1.5 rounded-full bg-primary-400" />
              )}
            </Link>
          );
        })}
      </nav>

      {/* User footer */}
      <div className="p-4 border-t border-white/5">
        <div className="flex items-center gap-3">
          <div className={`w-8 h-8 rounded-lg bg-gradient-to-br ${roleColors[userRole]} flex items-center justify-center text-white text-xs font-bold`}>
            {user?.fullName?.charAt(0) || 'U'}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-white truncate">{user?.fullName}</p>
            <p className="text-[10px] text-dark-400">{roleLabels[userRole]}</p>
          </div>
          <button
            onClick={logout}
            className="p-1.5 rounded-lg hover:bg-white/5 text-dark-400 hover:text-danger-400 transition-colors"
            title="Đăng xuất"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
            </svg>
          </button>
        </div>
      </div>
    </aside>
  );
}
