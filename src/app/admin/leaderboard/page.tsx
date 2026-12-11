'use client';

import { useEffect, useState } from 'react';
import { Trophy, Medal, Loader2, AlertCircle } from 'lucide-react';

export default function AdminLeaderboardPage() {
  const [rankings, setRankings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchRankings = async () => {
    try {
      const res = await fetch('/api/admin/game/teams');
      if (!res.ok) throw new Error('Failed to fetch leaderboard');
      const data = await res.json();
      if (data.success) {
        const sorted = [...data.teams].sort((a: any, b: any) => {
          if (b.totalScore !== a.totalScore) return b.totalScore - a.totalScore;
          if (b.cleanEvidenceCount !== a.cleanEvidenceCount)
            return b.cleanEvidenceCount - a.cleanEvidenceCount;
          if (a.totalMissionMinutes !== b.totalMissionMinutes)
            return a.totalMissionMinutes - b.totalMissionMinutes;
          return b.trust - a.trust;
        });
        setRankings(sorted);
        setError(null);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error loading leaderboard');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRankings();
    const interval = setInterval(fetchRankings, 10000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-white">Master Leaderboard</h1>
        <p className="text-sm text-slate-400">
          Ranked by Total Score (/1,000), tie-broken by Clean Evidence, Mission Time, and Trust.
        </p>
      </div>

      {error && (
        <div className="bg-red-950/50 border border-red-800 text-red-300 p-4 rounded-xl flex items-center gap-2 text-sm">
          <AlertCircle size={18} /> <span>{error}</span>
        </div>
      )}

      <div className="bg-[#0b1123] border border-slate-800 rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          {loading && rankings.length === 0 ? (
            <div className="flex justify-center py-16">
              <Loader2 className="animate-spin text-pink-400" size={32} />
            </div>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="bg-[#111830] text-slate-400 text-xs uppercase font-mono">
                <tr>
                  <th className="px-5 py-4 text-center w-20">Rank</th>
                  <th className="px-5 py-4">Roll No</th>
                  <th className="px-5 py-4">Player &amp; College</th>
                  <th className="px-5 py-4">Batch</th>
                  <th className="px-5 py-4">Rank Title</th>
                  <th className="px-5 py-4 text-center">Clean Ev.</th>
                  <th className="px-5 py-4 text-center">Trust</th>
                  <th className="px-5 py-4 text-center">Timer</th>
                  <th className="px-5 py-4 text-center">Ending</th>
                  <th className="px-5 py-4 text-right">Score / 1000</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80">
                {rankings.map((team, idx) => {
                  const rank = idx + 1;
                  return (
                    <tr key={team.id} className="hover:bg-slate-900/40">
                      <td className="px-5 py-4 text-center">
                        {rank === 1 ? (
                          <Trophy size={18} className="text-amber-300 mx-auto" />
                        ) : rank === 2 ? (
                          <Medal size={18} className="text-slate-300 mx-auto" />
                        ) : rank === 3 ? (
                          <Medal size={18} className="text-orange-400 mx-auto" />
                        ) : (
                          <span className="font-mono font-bold text-slate-500">{rank}</span>
                        )}
                      </td>
                      <td className="px-5 py-4 font-mono font-bold text-cyan-300">
                        {team.rollNo || team.teamCode}
                      </td>
                      <td className="px-5 py-4">
                        <div className="font-bold text-white">{team.name}</div>
                        <div className="text-xs text-slate-500">
                          {[team.institution, team.email].filter(Boolean).join(' · ') || '—'}
                        </div>
                      </td>
                      <td className="px-5 py-4 text-xs font-mono text-amber-200">
                        {team.batch || '—'}
                      </td>
                      <td className="px-5 py-4 text-xs font-semibold text-pink-300">
                        {team.rankTitle}
                      </td>
                      <td className="px-5 py-4 text-center font-mono">
                        {team.cleanEvidenceCount}/7
                      </td>
                      <td className="px-5 py-4 text-center font-mono text-amber-300">
                        {team.trust}
                      </td>
                      <td className="px-5 py-4 text-center font-mono text-xs text-cyan-200">
                        {team.shiftDurationSec
                          ? `${String(Math.floor(team.shiftDurationSec / 60)).padStart(2, '0')}:${String(team.shiftDurationSec % 60).padStart(2, '0')}`
                          : '—'}
                      </td>
                      <td className="px-5 py-4 text-center font-mono text-xs text-purple-300">
                        {team.selectedEnding ? `Ending ${team.selectedEnding}` : '—'}
                      </td>
                      <td className="px-5 py-4 text-right font-black text-lg text-amber-300">
                        {team.totalScore}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}

