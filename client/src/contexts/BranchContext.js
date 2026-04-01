'use client';
import { createContext, useContext, useState, useEffect } from 'react';

const BranchContext = createContext(null);

export function BranchProvider({ children }) {
  const [currentBranch, setCurrentBranchState] = useState(null);

  useEffect(() => {
    const saved = localStorage.getItem('currentBranch');
    if (saved) {
      try {
        setCurrentBranchState(JSON.parse(saved));
      } catch {}
    }
  }, []);

  const setCurrentBranch = (branch) => {
    setCurrentBranchState(branch);
    if (branch) {
      localStorage.setItem('currentBranch', JSON.stringify(branch));
    } else {
      localStorage.removeItem('currentBranch');
    }
  };

  return (
    <BranchContext.Provider value={{ currentBranch, setCurrentBranch }}>
      {children}
    </BranchContext.Provider>
  );
}

export function useBranch() {
  const context = useContext(BranchContext);
  if (!context) throw new Error('useBranch must be used within BranchProvider');
  return context;
}
