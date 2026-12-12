'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  User,
  Hash,
  Building2,
  Mail,
  ArrowRight,
  ArrowLeft,
  AlertTriangle,
  Car,
  Award,
  Download,
} from 'lucide-react';
import { ViceCabBackdrop } from '@/components/ViceCabBackdrop';
import { BrandLogoBar } from '@/components/BrandLogoBar';
import { downloadParticipationCertificate } from '@/utils/certificate';

const GMAIL_REGEX = /^[a-z0-9](?:[a-z0-9._%+-]{0,62}[a-z0-9])?@gmail\.com$/i;

function isValidGmail(value: string): boolean {
  const trimmed = value.trim().toLowerCase();
  if (!GMAIL_REGEX.test(trimmed)) return false;
  const local = trimmed.split('@')[0] || '';
  return !local.includes('..') && local.length >= 3;
}

export default function PlayerEntryPage() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [rollNo, setRollNo] = useState('');
  const [college, setCollege] = useState('');
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [downloadingCert, setDownloadingCert] = useState(false);
  const [gameCompleted, setGameCompleted] = useState<{
    teamName: string;
    totalScore: number;
    rankTitle: string;
  } | null>(null);

  const emailTrimmed = email.trim();
  const emailTouched = emailTrimmed.length > 0;
  const emailValid = isValidGmail(emailTrimmed);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!isValidGmail(email)) {
      setError('Please enter a valid personal Gmail address (example: name@gmail.com).');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/auth/player-entry', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          rollNo: rollNo.trim(),
          college: college.trim(),
          email: email.trim().toLowerCase(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.code === 'GAME_COMPLETED') {
          setGameCompleted({
            teamName: data.teamName || name,
            totalScore: data.totalScore ?? 0,
            rankTitle: data.rankTitle || 'Night Driver',
          });
          setLoading(false);
          return;
        }
        throw new Error(data.error || 'Could not start shift');
      }
      router.push('/game');
    } catch (err: any) {
      setError(err.message || 'Unable to enter game');
    } finally {
      setLoading(false);
    }
  };

  if (gameCompleted) {
    return (
      <div className="min-h-screen flex flex-col bg-[#070913] text-white relative overflow-x-hidden">
        <ViceCabBackdrop showCab={true} />
        <BrandLogoBar />
        <div className="flex-1 flex items-center justify-center px-4 sm:px-6 py-8">
          <div className="relative z-10 flex flex-col items-center text-center max-w-lg w-full bg-[#0a0f20]/90 border border-pink-500/30 rounded-3xl p-6 sm:p-10 backdrop-blur-xl shadow-2xl">
          <div className="px-4 py-1.5 rounded-full bg-cyan-500/10 border border-cyan-400/30 text-cyan-300 text-xs font-mono font-bold uppercase tracking-widest mb-5">
            Shift Complete · Sunrise in InfoCity
          </div>
          <h1 className="text-3xl sm:text-4xl font-black mb-3 vice-gradient-text">
            Shift Logged, {gameCompleted.teamName}
          </h1>
          <p className="text-slate-300 text-sm mb-6">
            You have already completed all acts of <strong className="text-white">CTRL + ALT + ESCAPE</strong>.
          </p>
          <div className="w-full grid grid-cols-2 gap-3 mb-6">
            <div className="p-4 rounded-2xl bg-[#11182e]/80 border border-slate-700/70">
              <div className="text-[11px] font-mono text-slate-400 uppercase">Official Score</div>
              <div className="text-3xl font-black text-amber-400 mt-1">
                {gameCompleted.totalScore}
                <span className="text-sm text-slate-500 font-semibold"> / 1000</span>
              </div>
            </div>
            <div className="p-4 rounded-2xl bg-[#11182e]/80 border border-slate-700/70">
              <div className="text-[11px] font-mono text-slate-400 uppercase">Rank Earned</div>
              <div className="text-xl font-black text-cyan-300 mt-2">{gameCompleted.rankTitle}</div>
            </div>
          </div>

          <button
            type="button"
            disabled={downloadingCert}
            onClick={async () => {
              setDownloadingCert(true);
              try {
                await downloadParticipationCertificate(gameCompleted.teamName);
              } finally {
                setDownloadingCert(false);
              }
            }}
            className="w-full mb-5 vice-cta-btn py-3 rounded-xl text-sm uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer"
          >
            {downloadingCert ? <Award size={16} /> : <Download size={16} />}
            <span>{downloadingCert ? 'Generating Certificate...' : 'Download Certificate'}</span>
          </button>

          <Link
            href="/"
            className="text-sm text-slate-400 hover:text-white transition-colors"
          >
            ← Back to Home
          </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#070913] relative overflow-x-hidden">
      <ViceCabBackdrop showCab={true} />
      <BrandLogoBar />

      <div className="flex-1 flex items-center justify-center p-4 py-6 sm:py-10">
        <div className="relative z-10 w-full max-w-md">
        <div className="text-center mb-6">
          <Link href="/" className="inline-block">
            <h1 className="text-3xl sm:text-4xl font-black vice-gradient-text uppercase">
              CTRL + ALT + ESCAPE
            </h1>
          </Link>
          <p className="text-xs font-mono text-cyan-300 uppercase tracking-[0.2em] mt-1.5">
            Reality Has Limits. Your Game Doesn&apos;t
          </p>
        </div>

        <div className="relative rounded-3xl p-[1px] bg-gradient-to-br from-amber-400/55 via-pink-500/50 to-cyan-400/55 shadow-[0_24px_70px_rgba(0,0,0,0.8)]">
          <div className="bg-[#0a0f20]/95 backdrop-blur-2xl rounded-[23px] p-7 sm:p-8">
            <div className="flex items-center gap-3 mb-6">
              <div className="p-2.5 bg-gradient-to-br from-amber-400/20 to-pink-500/20 border border-pink-400/30 rounded-xl">
                <Car size={20} className="text-amber-300" />
              </div>
              <div>
                <h2 className="text-base font-extrabold text-white tracking-wide">
                  Player Check-In
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Your Name here will appear on your Certificate
                </p>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-[11px] font-bold mb-1.5 text-slate-400 uppercase tracking-wider">
                  Full Name
                </label>
                <div className="relative">
                  <User size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Enter your full name"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#070b18] border border-slate-700/80 text-white placeholder-slate-600 focus:ring-2 focus:ring-pink-500 focus:border-transparent outline-none text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold mb-1.5 text-slate-400 uppercase tracking-wider">
                  Roll No
                </label>
                <div className="relative">
                  <Hash size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
                  <input
                    type="text"
                    required
                    value={rollNo}
                    onChange={(e) => setRollNo(e.target.value)}
                    placeholder="e.g. 22051234"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#070b18] border border-slate-700/80 text-white placeholder-slate-600 focus:ring-2 focus:ring-cyan-400 focus:border-transparent outline-none text-sm font-mono uppercase"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold mb-1.5 text-slate-400 uppercase tracking-wider">
                  College Name
                </label>
                <div className="relative">
                  <Building2 size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
                  <input
                    type="text"
                    required
                    value={college}
                    onChange={(e) => setCollege(e.target.value)}
                    placeholder="e.g. KIIT University"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#070b18] border border-slate-700/80 text-white placeholder-slate-600 focus:ring-2 focus:ring-pink-500 focus:border-transparent outline-none text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold mb-1.5 text-slate-400 uppercase tracking-wider">
                  Personal Email Address (Gmail)
                </label>
                <div className="relative">
                  <Mail size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="yourname@gmail.com"
                    className={`w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#070b18] border text-white placeholder-slate-600 focus:ring-2 focus:border-transparent outline-none text-sm ${
                      emailTouched && !emailValid
                        ? 'border-red-500/80 focus:ring-red-500'
                        : 'border-slate-700/80 focus:ring-cyan-400'
                    }`}
                  />
                </div>
                <p
                  className={`text-[11px] mt-1 ${
                    emailTouched && !emailValid ? 'text-red-400' : 'text-slate-500'
                  }`}
                >
                  {emailTouched && !emailValid
                    ? 'Enter a valid personal Gmail address (e.g. yourname@gmail.com)'
                    : 'Use your personal Gmail address (@gmail.com)'}
                </p>
              </div>

              {error && (
                <div className="text-xs text-center p-3 rounded-xl bg-red-950/60 text-red-300 border border-red-700/60 flex items-center justify-center gap-2">
                  <AlertTriangle size={14} className="shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={loading || !name.trim() || !rollNo.trim() || !college.trim() || !emailValid}
                className="w-full vice-cta-btn py-3.5 rounded-xl text-sm uppercase tracking-wider disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer flex items-center justify-center gap-2"
              >
                <span>{loading ? 'Starting Shift...' : 'Enter The Night Shift'}</span>
                <ArrowRight size={17} />
              </button>
            </form>

            <div className="mt-5 pt-4 border-t border-slate-800/80 flex items-center justify-between text-[11px] text-slate-500">
              <Link href="/" className="inline-flex items-center gap-1 hover:text-slate-300 transition-colors">
                <ArrowLeft size={12} /> Back
              </Link>
              <span className="font-mono">OPTIX · INFOCITY</span>
            </div>
          </div>
        </div>
        </div>
      </div>
    </div>
  );
}
