'use client';

import { useEffect, useState } from 'react';
import { Save, Loader2, CheckCircle2 } from 'lucide-react';

interface ShiftRound {
  id: number;
  act: number;
  stageNumber: number;
  skillId: string;
  title: string;
  location: string;
  npcName: string;
  shiftClock: string;
  briefingNote: string;
  isActive: boolean;
}

export default function RoundsPage() {
  const [rounds, setRounds] = useState<ShiftRound[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<number | null>(null);
  const [savedId, setSavedId] = useState<number | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await fetch('/api/admin/rounds');
        const data = await res.json();
        if (data.success) setRounds(data.rounds);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const handleSave = async (round: ShiftRound) => {
    setSavingId(round.id);
    try {
      const res = await fetch('/api/admin/rounds', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(round),
      });
      if (res.ok) {
        setSavedId(round.id);
        setTimeout(() => setSavedId(null), 2000);
      }
    } finally {
      setSavingId(null);
    }
  };

  const updateField = (id: number, field: keyof ShiftRound, value: any) => {
    setRounds((prev) => prev.map((r) => (r.id === id ? { ...r, [field]: value } : r)));
  };

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <Loader2 className="animate-spin text-pink-400" size={32} />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-5xl">
      <div>
        <h1 className="text-2xl font-black text-white">Shift Stages (Act I &amp; Act II)</h1>
        <p className="text-sm text-slate-400">
          Inspect and configure the 7 Act I Training Days and 7 Act II Midnight Missions.
        </p>
      </div>

      {[1, 2].map((actNum) => (
        <div key={actNum} className="space-y-3">
          <h2 className="text-sm font-mono uppercase tracking-widest text-cyan-300">
            {actNum === 1 ? 'Act I · 7 Training Days (350 pts max)' : 'Act II · 7 Midnight Missions (490 pts max)'}
          </h2>
          <div className="grid grid-cols-1 gap-3">
            {rounds
              .filter((r) => r.act === actNum)
              .map((r) => (
                <div
                  key={r.id}
                  className="bg-[#0b1123] border border-slate-800 rounded-2xl p-4 grid grid-cols-1 md:grid-cols-12 gap-3 items-center"
                >
                  <div className="md:col-span-3">
                    <div className="text-[10px] font-mono uppercase text-amber-300">
                      {actNum === 1 ? `Day ${r.stageNumber}` : `Mission ${r.stageNumber}`} · {r.skillId}
                    </div>
                    <input
                      type="text"
                      value={r.title}
                      onChange={(e) => updateField(r.id, 'title', e.target.value)}
                      className="w-full mt-1 px-2.5 py-1.5 rounded-lg bg-[#070b18] border border-slate-700 text-xs font-bold text-white"
                    />
                  </div>
                  <div className="md:col-span-3">
                    <label className="text-[10px] font-mono text-slate-500 uppercase">Location</label>
                    <input
                      type="text"
                      value={r.location}
                      onChange={(e) => updateField(r.id, 'location', e.target.value)}
                      className="w-full mt-1 px-2.5 py-1.5 rounded-lg bg-[#070b18] border border-slate-700 text-xs text-slate-200"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="text-[10px] font-mono text-slate-500 uppercase">Clock</label>
                    <input
                      type="text"
                      value={r.shiftClock}
                      onChange={(e) => updateField(r.id, 'shiftClock', e.target.value)}
                      className="w-full mt-1 px-2.5 py-1.5 rounded-lg bg-[#070b18] border border-slate-700 text-xs text-slate-200 font-mono"
                    />
                  </div>
                  <div className="md:col-span-3">
                    <label className="text-[10px] font-mono text-slate-500 uppercase">
                      {actNum === 1 ? 'Trainer' : 'Evidence'}
                    </label>
                    <input
                      type="text"
                      value={r.npcName}
                      onChange={(e) => updateField(r.id, 'npcName', e.target.value)}
                      className="w-full mt-1 px-2.5 py-1.5 rounded-lg bg-[#070b18] border border-slate-700 text-xs text-slate-200"
                    />
                  </div>
                  <div className="md:col-span-1 flex justify-end">
                    <button
                      onClick={() => handleSave(r)}
                      disabled={savingId === r.id}
                      className="px-3 py-2 rounded-xl bg-cyan-500/15 border border-cyan-400/40 text-cyan-200 hover:bg-cyan-500/25 text-xs font-bold flex items-center gap-1"
                    >
                      {savedId === r.id ? <CheckCircle2 size={14} /> : <Save size={14} />}
                    </button>
                  </div>
                </div>
              ))}
          </div>
        </div>
      ))}
    </div>
  );
}

