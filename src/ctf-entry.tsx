import React, { useState, useEffect } from 'react';
import ReactDOM from 'react-dom/client';
import { CtfChallengeArena } from './components/CtfChallengeArena';
import { initialUserStats } from './data/mockData';
import { UserStats } from './types';
import './index.css';

const CtfStandaloneApp: React.FC = () => {
  const [stats, setStats] = useState<UserStats>(() => {
    try {
      const saved = localStorage.getItem('cyberfortress_stats');
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore storage errors
    }
    return initialUserStats;
  });

  useEffect(() => {
    try {
      localStorage.setItem('cyberfortress_stats', JSON.stringify(stats));
    } catch {
      // ignore storage errors
    }
  }, [stats]);

  const handleUpdateStats = (newStats: Partial<UserStats>) => {
    setStats((prev) => ({ ...prev, ...newStats }));
  };

  return (
    <CtfChallengeArena
      stats={stats}
      onBackToDashboard={() => {
        window.location.href = 'index.html';
      }}
      onUpdateStats={handleUpdateStats}
    />
  );
};

ReactDOM.createRoot(document.getElementById('ctf-root') as HTMLElement).render(
  <React.StrictMode>
    <CtfStandaloneApp />
  </React.StrictMode>
);
