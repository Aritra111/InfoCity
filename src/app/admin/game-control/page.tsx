'use client';

import { useEffect, useState } from 'react';
import {
  Gamepad2,
  Power,
  Trophy,
  AlertTriangle,
  Loader2,
  AlertCircle,
  Lock,
  RotateCcw,
} from 'lucide-react';

export default function GameControlPage() {
  const [control, setControl] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchControl = async () => {
    try {
      const res = await fetch('/api/admin/game-control');
      if (!res.ok) throw new Error('Failed to fetch game control');
      const data = await res.json();
      if (data.success && data.control) {
        setControl(data.control);
        setError(null);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error fetching control');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchControl();
    const interval = setInterval(fetchControl, 5000);
    return () => clearInterval(interval);
  }, []);

  const handleAction = async (action: string, payload?: any) => {
    try {
      const res = await fetch('/api/admin/game-control', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, ...payload }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || 'Action failed');
      setControl(data.control);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Action failed');
      fetchControl();
    }
  };

  const handleReset = async () => {
    if (
      confirm(
        'DANGER: This will delete ALL stage logs and reset ALL teams back to Prologue with 0 score. Continue?'
      )
    ) {
      await handleAction('resetGame');
      alert('Tournament reset successfully.');
    }
  };

  if (loading && !control) {
    return (
      <div className="flex justify-center py-20">
        <Loader2 className="animate-spin text-pink-400" size={32} />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-black text-white">Live Game Control</h1>
        <p className="text-sm text-slate-400">
          Control session status, Act gates, and public leaderboard visibility in real time.
        </p>
      </div>

      {error && (
        <div className="bg-red-950/50 border border-red-800 text-red-300 p-4 rounded-xl flex items-center gap-2 text-sm">
          <AlertCircle size={18} />
          <span>{error}</span>
        </div>
      )}

      {control && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Session Status */}
          <div className="bg-[#0b1123] border border-slate-800 rounded-2xl p-6 space-y-4">
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <Power className="text-cyan-300" size={18} /> Shift Session Status
            </h2>
            <div className="grid grid-cols-3 gap-2.5">
              {[
                { key: 'active', label: 'Active', cls: 'bg-emerald-500 text-slate-950' },
                { key: 'paused', label: 'Paused', cls: 'bg-amber-400 text-slate-950' },
                { key: 'ended', label: 'Ended', cls: 'bg-rose-500 text-white' },
              ].map((s) => (
                <button
                  key={s.key}
                  onClick={() => handleAction('setStatus', { gameStatus: s.key })}
                  className={`py-3 rounded-xl font-bold text-xs uppercase tracking-wider transition-all ${
                    control.gameStatus === s.key
                      ? `${s.cls} shadow-lg scale-[1.02]`
                      : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
            <p className="text-xs text-slate-400">
              Pausing immediately freezes active team screens without losing progress.
            </p>
          </div>

          {/* Act Gate */}
          <div className="bg-[#0b1123] border border-slate-800 rounded-2xl p-6 space-y-4">
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <Lock className="text-pink-400" size={18} /> Unlocked Progression Gate
            </h2>
            <div className="grid grid-cols-3 gap-2.5">
              {[
                { act: 1, label: 'Up to Act I' },
                { act: 2, label: 'Up to Act II' },
                { act: 3, label: 'Full Game' },
              ].map((g) => (
                <button
                  key={g.act}
                  onClick={() => handleAction('setMaxUnlockedAct', { maxUnlockedAct: g.act })}
                  className={`py-3 px-2 rounded-xl font-bold text-xs transition-all ${
                    control.maxUnlockedAct === g.act
                      ? 'bg-gradient-to-r from-amber-400 to-pink-500 text-slate-950 shadow-lg'
                      : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
                  }`}
                >
                  {g.label}
                </button>
              ))}
            </div>
            <p className="text-xs text-slate-400">
              Gate Act II or Act III if you want all teams to sync before the final reveal.
            </p>
          </div>

          {/* Global Toggles */}
          <div className="bg-[#0b1123] border border-slate-800 rounded-2xl p-6 space-y-4 md:col-span-2">
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <Gamepad2 className="text-amber-300" size={18} /> Visibility &amp; Replay Toggles
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="flex items-center justify-between p-4 rounded-xl bg-[#070b18] border border-slate-800">
                <div>
                  <div className="font-bold text-sm text-white flex items-center gap-2">
                    <Trophy size={15} className="text-amber-300" /> Public Team Leaderboard
                  </div>
                  <div className="text-xs text-slate-400 mt-0.5">
                    Show live Standings button in Team HUD
                  </div>
                </div>
                <button
                  onClick={() =>
                    handleAction('toggleLeaderboard', { enabled: !control.leaderboardEnabled })
                  }
                  className={`px-4 py-2 rounded-xl text-xs font-bold uppercase ${
                    control.leaderboardEnabled
                      ? 'bg-emerald-500 text-slate-950'
                      : 'bg-slate-800 text-slate-400'
                  }`}
                >
                  {control.leaderboardEnabled ? 'Visible' : 'Hidden'}
                </button>
              </div>

              <div className="flex items-center justify-between p-4 rounded-xl bg-[#070b18] border border-slate-800">
                <div>
                  <div className="font-bold text-sm text-white flex items-center gap-2">
                    <RotateCcw size={15} className="text-cyan-300" /> Allow Post-Completion Replay
                  </div>
                  <div className="text-xs text-slate-400 mt-0.5">
                    Let completed teams replay endings or start a fresh shift
                  </div>
                </div>
                <button
                  onClick={() => handleAction('toggleReplay', { enabled: !control.allowReplay })}
                  className={`px-4 py-2 rounded-xl text-xs font-bold uppercase ${
                    control.allowReplay
                      ? 'bg-cyan-400 text-slate-950'
                      : 'bg-slate-800 text-slate-400'
                  }`}
                >
                  {control.allowReplay ? 'Enabled' : 'Locked'}
                </button>
              </div>
            </div>
          </div>

          {/* Danger Zone */}
          <div className="bg-red-950/20 border border-red-800/50 rounded-2xl p-6 md:col-span-2 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <AlertTriangle className="text-red-400 shrink-0 mt-0.5" size={22} />
              <div>
                <h3 className="font-bold text-red-200">Danger Zone: Reset Tournament</h3>
                <p className="text-xs text-red-300/75 mt-0.5">
                  Clears all stage logs and resets every team&apos;s score, trust, and shift progress.
                </p>
              </div>
            </div>
            <button
              onClick={handleReset}
              className="px-4 py-2.5 bg-red-600 hover:bg-red-500 text-white rounded-xl font-bold text-xs uppercase shrink-0"
            >
              Reset All Progress
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

