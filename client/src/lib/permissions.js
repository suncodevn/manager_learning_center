'use client';
import { useAuth } from '@/contexts/AuthContext';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

// Define permissions for each role
const rolePermissions = {
  admin: ['dashboard', 'rooms', 'students', 'teachers', 'classes', 'attendance', 'finance', 'settings'],
  manager: ['dashboard', 'rooms', 'students', 'teachers', 'classes', 'attendance', 'finance'],
  teacher: ['dashboard', 'classes', 'attendance'],
  staff: ['dashboard', 'rooms', 'students', 'teachers', 'classes', 'attendance', 'finance']
};

// Check if a role has permission to access a page
export function hasPermission(role, page) {
  const perms = rolePermissions[role];
  if (!perms) return false;
  return perms.includes(page);
}

// Hook to check permission and redirect if not allowed
export function useRequirePermission(page) {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && user) {
      if (!hasPermission(user.role, page)) {
        // Redirect to dashboard if no permission
        const branchId = window.location.pathname.split('/')[2];
        if (branchId) {
          router.replace(`/dashboard/${branchId}`);
        }
      }
    }
  }, [user, loading, page, router]);

  return {
    hasAccess: user ? hasPermission(user.role, page) : false,
    isAdmin: user?.role === 'admin',
    isManager: user?.role === 'manager',
    isTeacher: user?.role === 'teacher',
    isStaff: user?.role === 'staff',
    role: user?.role,
    canEdit: ['admin', 'manager'].includes(user?.role),
    canEditRooms: ['admin', 'manager', 'staff'].includes(user?.role),
    canEditClasses: ['admin', 'manager', 'staff'].includes(user?.role),
    canManageFinance: ['admin', 'manager'].includes(user?.role),
    canCollectFees: ['admin', 'manager', 'staff'].includes(user?.role),
    canManageTeachers: ['admin', 'manager'].includes(user?.role),
    canManageStudents: ['admin', 'manager', 'staff'].includes(user?.role),
  };
}
