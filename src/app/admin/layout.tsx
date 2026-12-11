'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  Users,
  Settings,
  Calculator,
  Gamepad2,
  FileText,
  Trophy,
  Megaphone,
  BookOpen,
  Upload,
  LogOut,
} from 'lucide-react';

const NAV_ITEMS = [
  { href: '/admin', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/admin/teams', label: 'Teams', icon: Users },
  { href: '/admin/teams/bulk-import', label: '  ↳ Bulk Import', icon: Upload },
  { href: '/admin/rounds', label: 'Shift Stages', icon: Settings },
  { href: '/admin/scoring', label: 'Scoring Rules', icon: Calculator },
  { href: '/admin/game-control', label: 'Game Control', icon: Gamepad2 },
  { href: '/admin/submissions', label: 'Shift Logs', icon: FileText },
  { href: '/admin/leaderboard', label: 'Leaderboard', icon: Trophy },
  { href: '/admin/announcements', label: 'Announcements', icon: Megaphone },
  { href: '/case-study', label: 'Case Dossier & Rules', icon: BookOpen },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();

  const currentPage =
    NAV_ITEMS.find((item) => item.href === pathname)?.label || 'Command Center';

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } finally {
      router.push('/login/admin');
    }
  };

  return (
    <div className="flex h-screen bg-[#060913] text-slate-100 overflow-hidden">
      {/* Sidebar */}
      <aside className="w-64 bg-[#0a1022] border-r border-slate-800/90 text-white flex flex-col shrink-0">
        <div className="p-6 border-b border-slate-800/80">
          <h1 className="text-base font-black tracking-tight vice-gradient-text uppercase leading-tight">
            CTRL + ALT + ESCAPE
          </h1>
          <p className="text-[11px] text-cyan-300/80 mt-1 uppercase tracking-widest font-mono font-semibold">
            Game Master Admin
          </p>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive =
              item.href === '/admin'
                ? pathname === '/admin'
                : item.href === '/admin/teams'
                ? pathname === '/admin/teams'
                : pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-all ${
                  isActive
                    ? 'bg-gradient-to-r from-amber-400 via-pink-500 to-cyan-400 text-slate-950 font-bold shadow-lg'
                    : 'text-slate-300 hover:bg-slate-800/70 hover:text-white'
                }`}
              >
                <Icon size={17} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="px-3 pb-4 pt-2 border-t border-slate-800/80">
          <button
            onClick={handleLogout}
            className="flex items-center gap-3 px-3 py-2.5 w-full rounded-xl text-rose-400 hover:bg-rose-950/40 hover:text-rose-300 transition-colors text-sm font-semibold"
          >
            <LogOut size={17} />
            Logout
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 shrink-0 bg-[#0a1022]/90 border-b border-slate-800/90 flex items-center justify-between px-8">
          <div className="flex items-center text-sm font-medium text-slate-400">
            <span>Game Master</span>
            <span className="mx-2 text-slate-600">/</span>
            <span className="text-white font-semibold">{currentPage.trim()}</span>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 px-3 py-1 bg-cyan-500/10 text-cyan-300 rounded-full text-xs font-mono font-semibold border border-cyan-500/30">
              <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
              INFOCITY LIVE
            </div>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-8 bg-[#060913]">{children}</main>
      </div>
    </div>
  );
}

