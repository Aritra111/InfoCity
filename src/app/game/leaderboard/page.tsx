'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Trophy, Medal, ArrowLeft, Lock, Loader2 } from 'lucide-react';
import { ViceCabBackdrop } from '@/components/ViceCabBackdrop';
import { BrandLogoBar } from '@/components/BrandLogoBar';

interface LeaderboardRow {
  rank: number;
  id: string;
  teamCode: string;
  name: string;
  institution: string | null;
  totalScore: number;
  cleanEvidenceCount: number;
  trust: number;
  rankTitle: string;
  selectedEnding: string | null;
  status: string;
}

export default function TeamLeaderboardPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [visible, setVisible] = useState(false);
  const [rows, setRows] = useState<LeaderboardRow[]>([]);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await fetch('/api/game/leaderboard', { cache: 'no-store' });
        const data = await res.json();
        setVisible(Boolean(data.visible));
        setRows(data.leaderboard ?? []);
      } catch {
        setVisible(false);
      } finally {
        setLoading(false);
      }
    };
    load();
    const interval = setInterval(load, 10000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="min-h-screen bg-[#070913] text-white relative overflow-x-hidden">
      <ViceCabBackdrop showCab={true} />
      <BrandLogoBar />
      <div className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-10">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6 sm:mb-8">
          <div>
            <div className="text-[11px] font-mono text-cyan-300 uppercase tracking-[0.2em]">
              CTRL + ALT + ESCAPE
            </div>
            <h1 className="text-2xl sm:text-3xl font-black vice-gradient-text mt-1">
              InfoCity Live Standings
            </h1>
          </div>
          <button
            onClick={() => router.push('/game')}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#0e152b] border border-slate-700 hover:border-cyan-400 text-xs font-bold uppercase tracking-wider transition-colors"
          >
            <ArrowLeft size={15} /> Back to Cab
          </button>
        </div>

        {loading ? (
          <div className="flex justify-center py-20">
            <Loader2 className="animate-spin text-pink-400" size={34} />
          </div>
        ) : !visible ? (
          <div className="bg-[#0a0f20]/90 border border-slate-800 rounded-3xl p-12 text-center space-y-3 backdrop-blur-xl">
            <Lock size={38} className="text-amber-300 mx-auto" />
            <h2 className="text-xl font-bold">Leaderboard Hidden by Game Master</h2>
            <p className="text-sm text-slate-400">
              Live standings will become visible once the Game Master enables public standings.
            </p>
          </div>
        ) : (
          <div className="bg-[#0a0f20]/90 border border-pink-500/25 rounded-2xl sm:rounded-3xl overflow-hidden backdrop-blur-xl shadow-2xl">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[540px] text-left text-xs sm:text-sm">
                <thead className="bg-[#11182e]/90 text-slate-300 text-xs uppercase font-mono">
                  <tr>
                    <th className="px-5 py-4 text-center">Rank</th>
                    <th className="px-5 py-4">Team</th>
                    <th className="px-5 py-4">Rank Title</th>
                    <th className="px-5 py-4 text-center">Clean Evidence</th>
                    <th className="px-5 py-4 text-center">Trust</th>
                    <th className="px-5 py-4 text-right">Score / 1000</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80">
                  {rows.map((r) => (
                    <tr key={r.id} className="hover:bg-slate-900/50 transition-colors">
                      <td className="px-5 py-4 text-center">
                        {r.rank === 1 ? (
                          <Trophy size={18} className="text-amber-300 mx-auto" />
                        ) : r.rank === 2 ? (
                          <Medal size={18} className="text-slate-300 mx-auto" />
                        ) : r.rank === 3 ? (
                          <Medal size={18} className="text-orange-400 mx-auto" />
                        ) : (
                          <span className="font-mono font-bold text-slate-400">{r.rank}</span>
                        )}
                      </td>
                      <td className="px-5 py-4">
                        <div className="font-bold text-white">{r.name}</div>
                        <div className="text-xs font-mono text-cyan-300">{r.teamCode}</div>
                      </td>
                      <td className="px-5 py-4 text-xs font-semibold text-pink-300">{r.rankTitle}</td>
                      <td className="px-5 py-4 text-center font-mono">{r.cleanEvidenceCount}/7</td>
                      <td className="px-5 py-4 text-center font-mono text-amber-300">{r.trust}</td>
                      <td className="px-5 py-4 text-right font-black text-lg text-cyan-300">
                        {r.totalScore}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

