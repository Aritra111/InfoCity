'use client';

import { useEffect, useState } from 'react';
import {
  Users,
  Plus,
  Search,
  Download,
  Trash2,
  RefreshCw,
  LogOut,
  Eye,
  EyeOff,
  Loader2,
  AlertCircle,
  X,
} from 'lucide-react';

interface Team {
  id: string;
  teamCode: string;
  rollNo: string | null;
  name: string;
  leaderName: string | null;
  institution: string | null;
  batch: string | null;
  email: string | null;
  phase: string;
  currentDay: number;
  currentMission: number;
  totalScore: number;
  cleanEvidenceCount: number;
  trust: number;
  shiftDurationSec?: number;
  status: string;
  rawPin: string | null;
  isOnline: boolean;
  lastActiveAt: string | null;
  _count?: { stageLogs: number };
}

export default function TeamsPage() {
  const [teams, setTeams] = useState<Team[]>([]);
  const [search, setSearch] = useState('');
  const [showPins, setShowPins] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showBulkModal, setShowBulkModal] = useState(false);
  const [newTeam, setNewTeam] = useState({
    name: '',
    teamCode: '',
    pin: '',
    leaderName: '',
    institution: '',
    email: '',
    phone: '',
  });
  const [bulkForm, setBulkForm] = useState({
    count: 10,
    prefix: 'CAB',
    institution: 'KIIT University',
    namePattern: 'Night Unit #{n}',
  });

  const fetchTeams = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/admin/game/teams');
      if (!res.ok) throw new Error('Failed to fetch teams');
      const data = await res.json();
      if (data.success) {
        setTeams(data.teams);
        setError(null);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error loading teams');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTeams();
    const interval = setInterval(fetchTeams, 20000);
    return () => clearInterval(interval);
  }, []);

  const handleAction = async (action: string, body: any) => {
    const res = await fetch('/api/admin/game/teams', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, ...body }),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      alert(data.error || 'Action failed');
      throw new Error(data.error || 'Action failed');
    }
    return data;
  };

  const handleCreateTeam = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await handleAction('create', newTeam);
      setShowCreateModal(false);
      setNewTeam({ name: '', teamCode: '', pin: '', leaderName: '', institution: '', email: '', phone: '' });
      fetchTeams();
    } catch { }
  };

  const handleBulkGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await handleAction('bulk', bulkForm);
      setShowBulkModal(false);
      fetchTeams();
    } catch { }
  };

  const filteredTeams = teams.filter(
    (t) =>
      t.name?.toLowerCase().includes(search.toLowerCase()) ||
      t.teamCode?.toLowerCase().includes(search.toLowerCase()) ||
      (t.rollNo || '').toLowerCase().includes(search.toLowerCase()) ||
      (t.email || '').toLowerCase().includes(search.toLowerCase()) ||
      (t.batch || '').toLowerCase().includes(search.toLowerCase()) ||
      (t.institution || '').toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-black text-white">Teams Management</h1>
          <p className="text-sm text-slate-400">
            Manage team credentials, active sessions, and live shift status.
          </p>
        </div>

        <div className="flex gap-2 flex-wrap">
          <button
            onClick={() => window.open('/api/admin/game/export/teams', '_blank')}
            className="px-3.5 py-2 bg-[#0b1123] border border-slate-700 rounded-xl text-slate-200 hover:border-cyan-400 flex items-center gap-2 text-xs font-bold uppercase"
          >
            <Download size={15} /> Export CSV
          </button>
          <button
            onClick={() => setShowBulkModal(true)}
            className="px-3.5 py-2 bg-purple-600/20 border border-purple-500/40 rounded-xl text-purple-200 hover:bg-purple-600/30 flex items-center gap-2 text-xs font-bold uppercase"
          >
            <Users size={15} /> Bulk Generate
          </button>
          <button
            onClick={() => setShowCreateModal(true)}
            className="px-4 py-2 vice-cta-btn rounded-xl flex items-center gap-2 text-xs uppercase"
          >
            <Plus size={15} /> Add Team
          </button>
          {teams.length > 0 && (
            <button
              onClick={async () => {
                if (!confirm('Delete ALL teams and shift logs? This cannot be undone!')) return;
                await handleAction('deleteAll', {});
                fetchTeams();
              }}
              className="px-3.5 py-2 bg-red-950/60 border border-red-700/60 text-red-300 rounded-xl hover:bg-red-900/50 text-xs font-bold uppercase"
            >
              Delete All
            </button>
          )}
        </div>
      </div>

      {/* Search */}
      <div className="relative max-w-md">
        <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by team code, name, or institution..."
          className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#0b1123] border border-slate-800 text-sm text-white placeholder-slate-500 focus:ring-2 focus:ring-cyan-400 outline-none"
        />
      </div>

      {error && (
        <div className="bg-red-950/50 text-red-300 border border-red-800 p-4 rounded-xl flex items-center gap-2 text-sm">
          <AlertCircle size={18} />
          <span>{error}</span>
        </div>
      )}

      <div className="bg-[#0b1123] border border-slate-800 rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          {loading && teams.length === 0 ? (
            <div className="flex justify-center py-16">
              <Loader2 className="animate-spin text-pink-400" size={30} />
            </div>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="bg-[#111830] text-slate-400 text-xs uppercase font-mono">
                <tr>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5">Roll No / Code</th>
                  <th className="px-5 py-3.5">Player &amp; College</th>
                  <th className="px-5 py-3.5">Batch &amp; Email</th>
                  <th className="px-5 py-3.5">Progress</th>
                  <th className="px-5 py-3.5 text-center">Timer</th>
                  <th className="px-5 py-3.5 text-center">Clean</th>
                  <th className="px-5 py-3.5 text-right">Score</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80">
                {filteredTeams.map((team) => (
                  <tr key={team.id} className="hover:bg-slate-900/50">
                    <td className="px-5 py-3.5">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${team.isOnline
                            ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                            : 'bg-slate-800 text-slate-400'
                          }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${team.isOnline ? 'bg-emerald-400 animate-pulse' : 'bg-slate-500'
                            }`}
                        />
                        {team.isOnline ? 'Online' : team.status}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 font-mono font-bold text-cyan-300">
                      {team.rollNo || team.teamCode}
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="font-semibold text-white">{team.name}</div>
                      {team.institution && (
                        <div className="text-xs text-slate-400">{team.institution}</div>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-xs">
                      <div className="font-mono text-amber-200">{team.batch || '—'}</div>
                      <div className="text-slate-400">{team.email || '—'}</div>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-300 font-mono">
                      {team.phase === 'act1_day'
                        ? `Act I · Day ${team.currentDay}/7`
                        : team.phase === 'act2_mission'
                          ? `Act II · M${team.currentMission}/7`
                          : team.phase}
                    </td>
                    <td className="px-5 py-3.5 text-center font-mono text-xs text-cyan-200">
                      {team.shiftDurationSec
                        ? `${String(Math.floor(team.shiftDurationSec / 60)).padStart(2, '0')}:${String(team.shiftDurationSec % 60).padStart(2, '0')}`
                        : '—'}
                    </td>
                    <td className="px-5 py-3.5 text-center font-mono text-pink-300">
                      {team.cleanEvidenceCount}/7
                    </td>
                    <td className="px-5 py-3.5 text-right font-black text-amber-300">
                      {team.totalScore}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          onClick={async () => {
                            if (!confirm(`Kick ${team.teamCode}?`)) return;
                            await handleAction('forceLogout', { id: team.id });
                            fetchTeams();
                          }}
                          title="Force Logout"
                          className="p-1.5 rounded-lg bg-slate-800 hover:bg-amber-600/30 text-amber-300"
                        >
                          <LogOut size={14} />
                        </button>
                        <button
                          onClick={async () => {
                            if (!confirm(`Reset ${team.teamCode} progress to start?`)) return;
                            await handleAction('reset', { id: team.id });
                            fetchTeams();
                          }}
                          title="Reset Progress"
                          className="p-1.5 rounded-lg bg-slate-800 hover:bg-cyan-600/30 text-cyan-300"
                        >
                          <RefreshCw size={14} />
                        </button>
                        <button
                          onClick={async () => {
                            if (!confirm(`Delete ${team.teamCode}?`)) return;
                            await handleAction('delete', { id: team.id });
                            fetchTeams();
                          }}
                          title="Delete Team"
                          className="p-1.5 rounded-lg bg-slate-800 hover:bg-red-600/30 text-red-400"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {filteredTeams.length === 0 && (
                  <tr>
                    <td colSpan={8} className="px-5 py-10 text-center text-slate-500">
                      No teams found. Click &ldquo;Add Team&rdquo; or &ldquo;Bulk Generate&rdquo;.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Create Team Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="bg-[#0c1328] border border-slate-700 rounded-2xl p-6 w-full max-w-md space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-white">Create Team</h2>
              <button onClick={() => setShowCreateModal(false)} className="text-slate-400 hover:text-white">
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleCreateTeam} className="space-y-3">
              <input
                type="text"
                required
                placeholder="Team Code (e.g. CAB-003)"
                value={newTeam.teamCode}
                onChange={(e) => setNewTeam({ ...newTeam, teamCode: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#070b18] border border-slate-700 text-sm text-white"
              />
              <input
                type="text"
                required
                placeholder="Team Name"
                value={newTeam.name}
                onChange={(e) => setNewTeam({ ...newTeam, name: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#070b18] border border-slate-700 text-sm text-white"
              />
              <input
                type="text"
                required
                placeholder="Access PIN (e.g. 4321)"
                value={newTeam.pin}
                onChange={(e) => setNewTeam({ ...newTeam, pin: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#070b18] border border-slate-700 text-sm text-white"
              />
              <input
                type="text"
                placeholder="Institution / College"
                value={newTeam.institution}
                onChange={(e) => setNewTeam({ ...newTeam, institution: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#070b18] border border-slate-700 text-sm text-white"
              />
              <input
                type="text"
                placeholder="Leader Name"
                value={newTeam.leaderName}
                onChange={(e) => setNewTeam({ ...newTeam, leaderName: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#070b18] border border-slate-700 text-sm text-white"
              />
              <button type="submit" className="w-full vice-cta-btn py-2.5 rounded-xl text-sm uppercase">
                Create Team
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Bulk Generate Modal */}
      {showBulkModal && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="bg-[#0c1328] border border-slate-700 rounded-2xl p-6 w-full max-w-md space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-white">Bulk Generate Teams</h2>
              <button onClick={() => setShowBulkModal(false)} className="text-slate-400 hover:text-white">
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleBulkGenerate} className="space-y-3">
              <div>
                <label className="text-xs text-slate-400">Number of Teams</label>
                <input
                  type="number"
                  min={1}
                  max={200}
                  value={bulkForm.count}
                  onChange={(e) => setBulkForm({ ...bulkForm, count: Number(e.target.value) })}
                  className="w-full mt-1 px-3.5 py-2.5 rounded-xl bg-[#070b18] border border-slate-700 text-sm text-white"
                />
              </div>
              <div>
                <label className="text-xs text-slate-400">Team Code Prefix</label>
                <input
                  type="text"
                  value={bulkForm.prefix}
                  onChange={(e) => setBulkForm({ ...bulkForm, prefix: e.target.value })}
                  className="w-full mt-1 px-3.5 py-2.5 rounded-xl bg-[#070b18] border border-slate-700 text-sm text-white"
                />
              </div>
              <div>
                <label className="text-xs text-slate-400">Name Pattern (use {'{n}'})</label>
                <input
                  type="text"
                  value={bulkForm.namePattern}
                  onChange={(e) => setBulkForm({ ...bulkForm, namePattern: e.target.value })}
                  className="w-full mt-1 px-3.5 py-2.5 rounded-xl bg-[#070b18] border border-slate-700 text-sm text-white"
                />
              </div>
              <div>
                <label className="text-xs text-slate-400">Institution</label>
                <input
                  type="text"
                  value={bulkForm.institution}
                  onChange={(e) => setBulkForm({ ...bulkForm, institution: e.target.value })}
                  className="w-full mt-1 px-3.5 py-2.5 rounded-xl bg-[#070b18] border border-slate-700 text-sm text-white"
                />
              </div>
              <button type="submit" className="w-full vice-cta-btn py-2.5 rounded-xl text-sm uppercase">
                Generate Teams
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

