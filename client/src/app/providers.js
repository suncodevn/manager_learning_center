'use client';
import { AuthProvider } from '@/contexts/AuthContext';
import { BranchProvider } from '@/contexts/BranchContext';

export function Providers({ children }) {
  return (
    <AuthProvider>
      <BranchProvider>
        {children}
      </BranchProvider>
    </AuthProvider>
  );
}
