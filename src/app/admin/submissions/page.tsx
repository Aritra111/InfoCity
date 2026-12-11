'use client';

import { useEffect, useState } from 'react';
import { Download, Search, Loader2 } from 'lucide-react';

export default function SubmissionsPage() {
  const [logs, setLogs] = useState<any[]>([]);
  const [teams, setTeams] = useState<any[]>([]);
  const [tab, setTab] = useState<'teams' | 'logs'>('teams');
  const [search, setSearch] = useState('');
  const [stageType, setStageType] = useState('All');
  const [loading, setLoading] = useState(true);

  const fetchLogs = async () => {
    try {
      setLoading(true);
      const url = new URL('/api/admin/submissions', window.location.origin);
      if (stageType !== 'All') url.searchParams.set('stageType', stageType);
      if (search.trim()) url.searchParams.set('teamCode', search.trim());
      const res = await fetch(url.toString());
      const data = await res.json();
      if (data.success) {
        setLogs(data.logs);
        setTeams(data.teams);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stageType]);

  const filteredTeams = teams.filter(
    (t) =>
      t.teamCode.toLowerCase().includes(search.toLowerCase()) ||
      t.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-black text-white">Shift Logs &amp; Score Breakdown</h1>
          <p className="text-sm text-slate-400">
            Detailed team scoring splits (Training / Missions / Optional) and stage ratings.
          </p>
        </div>
        <button
          onClick={() => window.open('/api/admin/game/export/submissions', '_blank')}
          className="px-4 py-2 bg-[#0b1123] border border-slate-700 hover:border-cyan-400 rounded-xl text-xs font-bold uppercase text-slate-200 flex items-center gap-2"
        >
          <Download size={15} /> Export Stage Logs CSV
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          <button
            onClick={() => setTab('teams')}
            className={`px-4 py-2 rounded-xl text-xs font-bold uppercase ${
              tab === 'teams' ? 'vice-cta-btn' : 'bg-[#0b1123] border border-slate-800 text-slate-300'
            }`}
          >
            Team Scorecards ({filteredTeams.length})
          </button>
          <button
            onClick={() => setTab('logs')}
            className={`px-4 py-2 rounded-xl text-xs font-bold uppercase ${
              tab === 'logs' ? 'vice-cta-btn' : 'bg-[#0b1123] border border-slate-800 text-slate-300'
            }`}
          >
            Individual Stage Logs ({logs.length})
          </button>
        </div>

        <div className="flex items-center gap-2">
          {tab === 'logs' && (
            <select
              value={stageType}
              onChange={(e) => setStageType(e.target.value)}
              className="px-3 py-2 rounded-xl bg-[#0b1123] border border-slate-800 text-xs text-white"
            >
              <option value="All">All Stages</option>
              <option value="training">Act I Training</option>
              <option value="mission">Act II Missions</option>
            </select>
          )}
          <div className="relative">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && fetchLogs()}
              placeholder="Filter team..."
              className="pl-8 pr-3 py-2 rounded-xl bg-[#0b1123] border border-slate-800 text-xs text-white"
            />
          </div>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-16">
          <Loader2 className="animate-spin text-pink-400" size={30} />
        </div>
      ) : tab === 'teams' ? (
        <div className="bg-[#0b1123] border border-slate-800 rounded-2xl overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#111830] text-slate-400 uppercase font-mono">
              <tr>
                <th className="px-4 py-3.5">Team</th>
                <th className="px-4 py-3.5 text-right">Training /350</th>
                <th className="px-4 py-3.5 text-right">Missions /490</th>
                <th className="px-4 py-3.5 text-right">Optional /160</th>
                <th className="px-4 py-3.5 text-center">Clean Ev.</th>
                <th className="px-4 py-3.5 text-center">Trust</th>
                <th className="px-4 py-3.5 text-center">Timer</th>
                <th className="px-4 py-3.5 text-center">Ending</th>
                <th className="px-4 py-3.5 text-right">Final /1000</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {filteredTeams.map((t) => (
                <tr key={t.id} className="hover:bg-slate-900/50">
                  <td className="px-4 py-3">
                    <div className="font-bold text-white">{t.name}</div>
                    <div className="font-mono text-cyan-300">{t.teamCode}</div>
                  </td>
                  <td className="px-4 py-3 text-right font-mono">{t.trainingPoints.toFixed(1)}</td>
                  <td className="px-4 py-3 text-right font-mono">{t.missionPoints.toFixed(1)}</td>
                  <td className="px-4 py-3 text-right font-mono">{t.optionalPoints.toFixed(0)}</td>
                  <td className="px-4 py-3 text-center font-mono text-pink-300">
                    {t.cleanEvidenceCount}/7
                  </td>
                  <td className="px-4 py-3 text-center font-mono">{t.trust}</td>
                  <td className="px-4 py-3 text-center font-mono text-cyan-200">
                    {t.shiftDurationSec
                      ? `${String(Math.floor(t.shiftDurationSec / 60)).padStart(2, '0')}:${String(t.shiftDurationSec % 60).padStart(2, '0')}`
                      : '—'}
                  </td>
                  <td className="px-4 py-3 text-center font-mono text-purple-300">
                    {t.selectedEnding ? `Ending ${t.selectedEnding}` : 'In Progress'}
                  </td>
                  <td className="px-4 py-3 text-right font-black text-base text-amber-300">
                    {t.totalScore}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="bg-[#0b1123] border border-slate-800 rounded-2xl overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#111830] text-slate-400 uppercase font-mono">
              <tr>
                <th className="px-4 py-3.5">Team</th>
                <th className="px-4 py-3.5">Stage</th>
                <th className="px-4 py-3.5">Skill</th>
                <th className="px-4 py-3.5 text-right">Success</th>
                <th className="px-4 py-3.5 text-right">Speed/Qual</th>
                <th className="px-4 py-3.5 text-right">Cleanliness</th>
                <th className="px-4 py-3.5 text-right">Rating</th>
                <th className="px-4 py-3.5 text-right">Points</th>
                <th className="px-4 py-3.5 text-center">Badge</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {logs.map((l) => (
                <tr key={l.id} className="hover:bg-slate-900/50">
                  <td className="px-4 py-3">
                    <span className="font-mono font-bold text-cyan-300">{l.team.teamCode}</span>{' '}
                    <span className="text-slate-300">{l.team.name}</span>
                  </td>
                  <td className="px-4 py-3 font-medium text-white">
                    {l.stageType === 'training' ? `Act I D${l.stageNumber}` : `Act II M${l.stageNumber}`}
                  </td>
                  <td className="px-4 py-3 uppercase font-mono text-slate-400">{l.skillId}</td>
                  <td className="px-4 py-3 text-right font-mono">{l.success}%</td>
                  <td className="px-4 py-3 text-right font-mono">{l.timeOrQuality}%</td>
                  <td className="px-4 py-3 text-right font-mono">{l.mistakesAvoided}%</td>
                  <td className="px-4 py-3 text-right font-mono text-cyan-300">{l.rating}</td>
                  <td className="px-4 py-3 text-right font-bold text-amber-300">{l.points}</td>
                  <td className="px-4 py-3 text-center">
                    {l.stageType === 'training' ? (
                      <span className="px-2 py-0.5 rounded bg-purple-500/20 text-purple-300 font-mono">
                        Lv {l.skillLevel}
                      </span>
                    ) : (
                      <span
                        className={`px-2 py-0.5 rounded font-mono ${
                          l.clean
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : 'bg-red-500/20 text-red-300'
                        }`}
                      >
                        {l.clean ? 'CLEAN' : 'COMPROMISED'}
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

