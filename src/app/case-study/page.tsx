import Link from 'next/link';
import caseData from '../../../data/case.json';
import scoringData from '../../../data/scoring.json';

export default function CaseStudyPage() {
  return (
    <div className="min-h-screen bg-[#060913] text-slate-100 px-6 py-12">
      <div className="max-w-4xl mx-auto space-y-8">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-xs font-mono uppercase tracking-widest text-cyan-300">
              {caseData.caseId} · {caseData.classification}
            </div>
            <h1 className="text-3xl font-black vice-gradient-text mt-1">
              {caseData.caseTitle}
            </h1>
          </div>
          <Link
            href="/admin"
            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold uppercase"
          >
            ← Back to Admin
          </Link>
        </div>

        <div className="bg-[#0b1123] border border-slate-800 rounded-2xl p-6 space-y-3">
          <h2 className="text-lg font-bold text-amber-300">{caseData.headline}</h2>
          <p className="text-sm text-slate-300 leading-relaxed">{caseData.openingSummary}</p>
          <p className="text-xs text-cyan-200 bg-cyan-500/10 border border-cyan-500/30 rounded-xl p-3">
            {caseData.act2BriefUpdate}
          </p>
        </div>

        <div className="bg-[#0b1123] border border-slate-800 rounded-2xl p-6 space-y-4">
          <h2 className="text-lg font-bold text-white">160-Point Optional Breakdown</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {Object.entries(scoringData.optionalPointsBreakdown).map(([key, item]) => (
              <div
                key={key}
                className="flex items-center justify-between p-3 rounded-xl bg-[#070b18] border border-slate-800 text-xs"
              >
                <span className="text-slate-300">{item.label}</span>
                <span className="font-mono font-bold text-amber-300">+{item.points}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

