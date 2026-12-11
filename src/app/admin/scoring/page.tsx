'use client';

import { useEffect, useState } from 'react';
import { Save, Calculator, Loader2, AlertCircle, CheckCircle2 } from 'lucide-react';

export default function ScoringPage() {
  const [config, setConfig] = useState({
    successWeight: 0.6,
    timeOrQualityWeight: 0.25,
    mistakesAvoidedWeight: 0.15,
    level2MinRating: 50,
    level3MinRating: 80,
    cleanEvidenceMinRating: 60,
    pointsPerTrainingDay: 50,
    pointsPerNightMission: 70,
    maxTrainingPoints: 350,
    maxMissionPoints: 490,
    maxOptionalPoints: 160,
    maxTotalScore: 1000,
    startingTrust: 50,
    cooperativeGain: 5,
    suspiciousLoss: 10,
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await fetch('/api/admin/scoring');
        if (!res.ok) throw new Error('Failed to load scoring config');
        const data = await res.json();
        if (data.success && data.config) {
          setConfig(data.config);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Error loading config');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const weightSum =
    Number(config.successWeight) +
    Number(config.timeOrQualityWeight) +
    Number(config.mistakesAvoidedWeight);
  const isWeightValid = Math.abs(weightSum - 1.0) < 0.005;

  const handleSave = async () => {
    if (!isWeightValid) {
      setError('Mini-game weights must sum to 1.00');
      return;
    }
    try {
      setSaving(true);
      setError(null);
      const res = await fetch('/api/admin/scoring', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(config),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || 'Save failed');
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <Loader2 className="animate-spin text-pink-400" size={32} />
      </div>
    );
  }

  const inputCls =
    'w-full mt-1 px-3 py-2 rounded-xl bg-[#070b18] border border-slate-700 text-sm text-white font-mono focus:ring-2 focus:ring-cyan-400 outline-none';

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-white">Scoring Rules (Trial Game Engine)</h1>
          <p className="text-sm text-slate-400">
            Live parameters matching the 1,000-point scoring system from the trial demo.
          </p>
        </div>
        <button
          onClick={handleSave}
          disabled={saving || !isWeightValid}
          className="px-5 py-2.5 vice-cta-btn rounded-xl text-xs uppercase flex items-center gap-2 disabled:opacity-50"
        >
          {saving ? <Loader2 className="animate-spin" size={15} /> : <Save size={15} />}
          Save Rules
        </button>
      </div>

      {error && (
        <div className="bg-red-950/50 border border-red-800 text-red-300 p-4 rounded-xl flex items-center gap-2 text-sm">
          <AlertCircle size={18} /> {error}
        </div>
      )}
      {success && (
        <div className="bg-emerald-950/50 border border-emerald-700 text-emerald-300 p-4 rounded-xl flex items-center gap-2 text-sm">
          <CheckCircle2 size={18} /> Scoring rules updated for all active teams!
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-[#0b1123] border border-slate-800 rounded-2xl p-6 space-y-4">
          <h2 className="font-bold text-white flex items-center gap-2">
            <Calculator size={17} className="text-cyan-300" /> Mini-Game Weights (Sum = 1.0)
          </h2>
          <div>
            <label className="text-xs text-slate-400">Success Weight (default 0.60)</label>
            <input
              type="number"
              step="0.05"
              value={config.successWeight}
              onChange={(e) => setConfig({ ...config, successWeight: parseFloat(e.target.value) || 0 })}
              className={inputCls}
            />
          </div>
          <div>
            <label className="text-xs text-slate-400">Speed / Quality Weight (default 0.25)</label>
            <input
              type="number"
              step="0.05"
              value={config.timeOrQualityWeight}
              onChange={(e) =>
                setConfig({ ...config, timeOrQualityWeight: parseFloat(e.target.value) || 0 })
              }
              className={inputCls}
            />
          </div>
          <div>
            <label className="text-xs text-slate-400">Mistakes Avoided Weight (default 0.15)</label>
            <input
              type="number"
              step="0.05"
              value={config.mistakesAvoidedWeight}
              onChange={(e) =>
                setConfig({ ...config, mistakesAvoidedWeight: parseFloat(e.target.value) || 0 })
              }
              className={inputCls}
            />
          </div>
          <div
            className={`text-xs font-mono ${
              isWeightValid ? 'text-emerald-300' : 'text-red-400'
            }`}
          >
            Current Sum: {weightSum.toFixed(2)} {isWeightValid ? '✓ Valid' : '(must equal 1.00)'}
          </div>
        </div>

        <div className="bg-[#0b1123] border border-slate-800 rounded-2xl p-6 space-y-4">
          <h2 className="font-bold text-white">Skill &amp; Clean Evidence Thresholds</h2>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-slate-400">Skill Lv 2 Min Rating</label>
              <input
                type="number"
                value={config.level2MinRating}
                onChange={(e) =>
                  setConfig({ ...config, level2MinRating: parseInt(e.target.value) || 0 })
                }
                className={inputCls}
              />
            </div>
            <div>
              <label className="text-xs text-slate-400">Skill Lv 3 Min Rating</label>
              <input
                type="number"
                value={config.level3MinRating}
                onChange={(e) =>
                  setConfig({ ...config, level3MinRating: parseInt(e.target.value) || 0 })
                }
                className={inputCls}
              />
            </div>
            <div>
              <label className="text-xs text-slate-400">Clean Evidence Min Rating</label>
              <input
                type="number"
                value={config.cleanEvidenceMinRating}
                onChange={(e) =>
                  setConfig({ ...config, cleanEvidenceMinRating: parseInt(e.target.value) || 0 })
                }
                className={inputCls}
              />
            </div>
            <div>
              <label className="text-xs text-slate-400">Points / Training Day</label>
              <input
                type="number"
                value={config.pointsPerTrainingDay}
                onChange={(e) =>
                  setConfig({ ...config, pointsPerTrainingDay: parseInt(e.target.value) || 0 })
                }
                className={inputCls}
              />
            </div>
            <div>
              <label className="text-xs text-slate-400">Points / Night Mission</label>
              <input
                type="number"
                value={config.pointsPerNightMission}
                onChange={(e) =>
                  setConfig({ ...config, pointsPerNightMission: parseInt(e.target.value) || 0 })
                }
                className={inputCls}
              />
            </div>
            <div>
              <label className="text-xs text-slate-400">Max Total Score</label>
              <input
                type="number"
                value={config.maxTotalScore}
                onChange={(e) =>
                  setConfig({ ...config, maxTotalScore: parseInt(e.target.value) || 0 })
                }
                className={inputCls}
              />
            </div>
          </div>
        </div>

        <div className="bg-[#0b1123] border border-slate-800 rounded-2xl p-6 space-y-4 md:col-span-2">
          <h2 className="font-bold text-white">Point Caps &amp; Adrian Trust Rules</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
            <div>
              <label className="text-[11px] text-slate-400">Max Training</label>
              <input
                type="number"
                value={config.maxTrainingPoints}
                onChange={(e) =>
                  setConfig({ ...config, maxTrainingPoints: parseInt(e.target.value) || 0 })
                }
                className={inputCls}
              />
            </div>
            <div>
              <label className="text-[11px] text-slate-400">Max Missions</label>
              <input
                type="number"
                value={config.maxMissionPoints}
                onChange={(e) =>
                  setConfig({ ...config, maxMissionPoints: parseInt(e.target.value) || 0 })
                }
                className={inputCls}
              />
            </div>
            <div>
              <label className="text-[11px] text-slate-400">Max Optional</label>
              <input
                type="number"
                value={config.maxOptionalPoints}
                onChange={(e) =>
                  setConfig({ ...config, maxOptionalPoints: parseInt(e.target.value) || 0 })
                }
                className={inputCls}
              />
            </div>
            <div>
              <label className="text-[11px] text-slate-400">Starting Trust</label>
              <input
                type="number"
                value={config.startingTrust}
                onChange={(e) =>
                  setConfig({ ...config, startingTrust: parseInt(e.target.value) || 0 })
                }
                className={inputCls}
              />
            </div>
            <div>
              <label className="text-[11px] text-slate-400">Co-op Gain (+)</label>
              <input
                type="number"
                value={config.cooperativeGain}
                onChange={(e) =>
                  setConfig({ ...config, cooperativeGain: parseInt(e.target.value) || 0 })
                }
                className={inputCls}
              />
            </div>
            <div>
              <label className="text-[11px] text-slate-400">Suspicious Loss (−)</label>
              <input
                type="number"
                value={config.suspiciousLoss}
                onChange={(e) =>
                  setConfig({ ...config, suspiciousLoss: parseInt(e.target.value) || 0 })
                }
                className={inputCls}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

