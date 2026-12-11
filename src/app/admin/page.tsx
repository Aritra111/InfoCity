'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Users,
  Gamepad2,
  FileText,
  Trophy,
  ArrowRight,
  Target,
  Loader2,
  AlertCircle,
  Radio,
} from 'lucide-react';

interface Stats {
  gameStatus: string;
  maxUnlockedAct: number;
  leaderboardEnabled: boolean;
  totalTeams: number;
  onlineTeams: number;
  activeTeams: number;
  completedTeams: number;
  totalStageLogs: number;
  avgScore: number;
}

export default function AdminDashboard() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchStats = async () => {
    try {
      const res = await fetch('/api/admin/stats');
      if (!res.ok) throw new Error('Failed to fetch stats');
      const data = await res.json();
      if (data.success) {
        setStats(data.stats);
        setError(null);
      } else {
        throw new Error(data.error || 'Failed to load stats');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error fetching stats');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
    const interval = setInterval(fetchStats, 10000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="space-y-6 max-w-6xl">
      <div className="rounded-2xl p-8 bg-gradient-to-r from-[#141a35] via-[#1f1338] to-[#0e2239] border border-pink-500/25 shadow-xl">
        <div className="text-xs font-mono uppercase tracking-[0.2em] text-amber-300 mb-2">
          CTRL + ALT + ESCAPE · Command Center
        </div>
        <h1 className="text-3xl font-black text-white mb-2">Welcome back, Game Master</h1>
        <p className="text-slate-300 max-w-2xl text-sm">
          Monitor active Night Shift teams across InfoCity, manage credentials, tune the
          1,000-point scoring matrix, control Act locks, and broadcast live dispatch alerts.
        </p>
      </div>

      {loading && !stats ? (
        <div className="flex justify-center p-12">
          <Loader2 className="animate-spin text-pink-400" size={32} />
        </div>
      ) : error ? (
        <div className="bg-red-950/50 border border-red-700/60 text-red-300 p-4 rounded-xl flex items-center gap-2">
          <AlertCircle size={20} />
          <span>{error}</span>
          <button onClick={fetchStats} className="ml-auto underline text-sm">
            Retry
          </button>
        </div>
      ) : (
        stats && (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
              <div className="bg-[#0b1123] p-6 rounded-2xl border border-slate-800">
                <div className="flex justify-between items-start">
                  <div>
                    <p className="text-xs font-mono uppercase text-slate-400">Online Now</p>
                    <p className="text-3xl font-black text-cyan-300 mt-2">
                      {stats.onlineTeams}{' '}
                      <span className="text-sm font-normal text-slate-500">/ {stats.totalTeams}</span>
                    </p>
                  </div>
                  <div className="p-3 bg-cyan-500/10 text-cyan-300 rounded-xl">
                    <Radio size={22} />
                  </div>
                </div>
              </div>

              <div className="bg-[#0b1123] p-6 rounded-2xl border border-slate-800">
                <div className="flex justify-between items-start">
                  <div>
                    <p className="text-xs font-mono uppercase text-slate-400">Completed Shifts</p>
                    <p className="text-3xl font-black text-amber-300 mt-2">
                      {stats.completedTeams}
                    </p>
                  </div>
                  <div className="p-3 bg-amber-400/10 text-amber-300 rounded-xl">
                    <Trophy size={22} />
                  </div>
                </div>
              </div>

              <div className="bg-[#0b1123] p-6 rounded-2xl border border-slate-800">
                <div className="flex justify-between items-start">
                  <div>
                    <p className="text-xs font-mono uppercase text-slate-400">Stages Logged</p>
                    <p className="text-3xl font-black text-pink-400 mt-2">
                      {stats.totalStageLogs}
                    </p>
                  </div>
                  <div className="p-3 bg-pink-500/10 text-pink-400 rounded-xl">
                    <FileText size={22} />
                  </div>
                </div>
              </div>

              <div className="bg-[#0b1123] p-6 rounded-2xl border border-slate-800">
                <div className="flex justify-between items-start">
                  <div>
                    <p className="text-xs font-mono uppercase text-slate-400">Average Score</p>
                    <p className="text-3xl font-black text-purple-300 mt-2">
                      {stats.avgScore}
                      <span className="text-sm font-normal text-slate-500"> / 1000</span>
                    </p>
                  </div>
                  <div className="p-3 bg-purple-500/10 text-purple-300 rounded-xl">
                    <Target size={22} />
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <Link
                href="/admin/teams"
                className="group p-6 rounded-2xl bg-[#0b1123] border border-slate-800 hover:border-cyan-400/50 transition-all"
              >
                <div className="flex items-center justify-between mb-3">
                  <Users className="text-cyan-300" size={22} />
                  <ArrowRight className="text-slate-500 group-hover:text-cyan-300 transition-colors" size={18} />
                </div>
                <h3 className="font-bold text-white">Manage Teams &amp; PINs</h3>
                <p className="text-xs text-slate-400 mt-1">
                  Create teams, bulk generate, import Excel/CSV, or kick active sessions.
                </p>
              </Link>

              <Link
                href="/admin/game-control"
                className="group p-6 rounded-2xl bg-[#0b1123] border border-slate-800 hover:border-pink-400/50 transition-all"
              >
                <div className="flex items-center justify-between mb-3">
                  <Gamepad2 className="text-pink-400" size={22} />
                  <ArrowRight className="text-slate-500 group-hover:text-pink-400 transition-colors" size={18} />
                </div>
                <h3 className="font-bold text-white">Live Game Control</h3>
                <p className="text-xs text-slate-400 mt-1">
                  Status: <strong className="text-white uppercase">{stats.gameStatus}</strong> ·
                  Unlocked up to Act {stats.maxUnlockedAct} · Leaderboard{' '}
                  {stats.leaderboardEnabled ? 'Visible' : 'Hidden'}.
                </p>
              </Link>

              <Link
                href="/admin/leaderboard"
                className="group p-6 rounded-2xl bg-[#0b1123] border border-slate-800 hover:border-amber-400/50 transition-all"
              >
                <div className="flex items-center justify-between mb-3">
                  <Trophy className="text-amber-300" size={22} />
                  <ArrowRight className="text-slate-500 group-hover:text-amber-300 transition-colors" size={18} />
                </div>
                <h3 className="font-bold text-white">Master Leaderboard</h3>
                <p className="text-xs text-slate-400 mt-1">
                  Real-time rankings by 1,000-pt score, Clean Evidence, and Trust.
                </p>
              </Link>
            </div>
          </>
        )
      )}
    </div>
  );
}

