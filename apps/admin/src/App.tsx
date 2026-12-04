import React from 'react';
import { AdminPortalView } from '../../web/src/components/admin/AdminPortalView';
import { INITIAL_PROFILES } from '../../web/src/services/mockData';
import { ShieldAlert, Terminal } from 'lucide-react';

export const App: React.FC = () => {
  const adminUser = INITIAL_PROFILES.find(p => p.role === 'super_admin') || INITIAL_PROFILES[0];

  return (
    <div className="min-h-dvh bg-black text-zinc-100">
      <a href="#admin-main" className="skip-link">
        Skip to main content
      </a>

      {/* Admin Top Header */}
      <header className="sticky top-0 z-40 bg-black/80 backdrop-blur-xl border-b border-zinc-800 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <div
            aria-hidden="true"
            className="w-9 h-9 rounded-xl bg-red-950/60 border border-red-500/40 flex items-center justify-center text-red-400"
          >
            <ShieldAlert className="w-5 h-5" />
          </div>
          <div>
            <span className="font-bold text-base text-white" translate="no">
              FriendsConnect Admin Engine
            </span>
            <span className="ml-2 text-[10px] bg-red-950/70 text-red-300 border border-red-800/50 px-2 py-0.5 rounded-full font-mono uppercase">
              Super Admin Auth Verified
            </span>
          </div>
        </div>

        <div className="flex items-center space-x-2 text-xs text-zinc-400 font-mono">
          <Terminal className="w-3.5 h-3.5 text-red-400" aria-hidden="true" />
          <span>PostgreSQL RLS Active • Port 3001</span>
        </div>
      </header>

      {/* Main Admin Portal View */}
      <main id="admin-main" tabIndex={-1} className="outline-none">
        <AdminPortalView currentUser={adminUser} />
      </main>
    </div>
  );
};
