'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  Shield,
  Zap,
  Award,
  CheckCircle2,
  ChevronDown,
  Compass,
  Cpu,
  Search,
  Car,
  Dumbbell,
  MessageSquare,
  Crosshair,
  BookOpen,
  ArrowRight,
  Sparkles,
  Play,
} from 'lucide-react';
import { ViceCabBackdrop } from '@/components/ViceCabBackdrop';
import { BrandLogoBar } from '@/components/BrandLogoBar';

export default function LandingPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#070913] text-white overflow-x-hidden relative">
      <ViceCabBackdrop showCab={true} />
      <BrandLogoBar />

      <main className="flex-1 flex flex-col w-full relative z-10">
        {/* ===== HERO + START ENTRY ===== */}
        <section className="relative min-h-[calc(100vh-76px)] flex flex-col lg:flex-row items-center justify-center gap-8 lg:gap-14 px-4 sm:px-6 py-8 sm:py-12 max-w-7xl mx-auto w-full">
          {/* Left: Title + Story Hook + Quick Stats */}
          <div className="flex-1 text-center lg:text-left">
            <motion.div
              initial={{ opacity: 0, y: -12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45 }}
              className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-[11px] font-mono font-bold uppercase tracking-[0.2em] bg-pink-500/10 border border-pink-400/35 text-amber-200 mb-6 backdrop-blur-md"
            >
              <span>🚕 CAB 729 · INFOCITY · PROJECT LANTERN</span>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.75, ease: 'easeOut' }}
              className="relative mb-4"
            >
              <div className="absolute -inset-4 bg-gradient-to-r from-amber-400/15 via-pink-500/15 to-cyan-400/15 blur-3xl rounded-full pointer-events-none" />
              <h1 className="relative text-4xl sm:text-6xl xl:text-[4.4rem] font-black tracking-tight leading-[1.02] vice-gradient-text uppercase">
                CTRL + ALT + ESCAPE
              </h1>
            </motion.div>

            <motion.p
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.15 }}
              className="text-sm sm:text-base font-mono font-bold tracking-[0.22em] uppercase text-cyan-300 mb-3"
            >
              Reality Has Limits. Your Game Doesn&apos;t
            </motion.p>

            <motion.p
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, delay: 0.25 }}
              className="text-sm sm:text-base text-slate-300 max-w-xl mx-auto lg:mx-0 mb-8 leading-relaxed"
            >
              Collect Cab 729&apos;s keys from Sameer, sharpen seven street skills across seven
              nights in Old Quarter, Downtown, and the Neon District—and survive one 11:00 PM
              shift beside Adrian Vale to decide the fate of Project Lantern before sunrise.
            </motion.p>

            {/* Quick Stats */}
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, delay: 0.35 }}
              className="grid grid-cols-2 sm:grid-cols-4 gap-3 max-w-xl mx-auto lg:mx-0 mb-7"
            >
              {[
                { value: '7', label: 'Skill Days', color: 'text-amber-300', border: 'border-amber-400/25' },
                { value: '7', label: 'Night Missions', color: 'text-pink-400', border: 'border-pink-400/25' },
                { value: '1,000', label: 'Max Score', color: 'text-cyan-300', border: 'border-cyan-400/25' },
                { value: '3', label: 'Endings', color: 'text-purple-300', border: 'border-purple-400/25' },
              ].map((s, i) => (
                <div
                  key={i}
                  className={`p-3.5 rounded-2xl bg-[#0b1022]/80 backdrop-blur-md border ${s.border} text-center`}
                >
                  <div className={`text-2xl font-black ${s.color}`}>{s.value}</div>
                  <div className="text-[10px] font-mono text-slate-400 uppercase tracking-wider mt-0.5">
                    {s.label}
                  </div>
                </div>
              ))}
            </motion.div>

            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.45 }}
              className="flex flex-wrap items-center justify-center lg:justify-start gap-3"
            >
              <a
                href="#rules-scoring"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0e152b]/85 border border-cyan-400/40 text-cyan-200 hover:bg-cyan-500/15 hover:border-cyan-300 text-xs font-bold uppercase tracking-wider transition-all backdrop-blur-md"
              >
                <BookOpen size={15} /> Story &amp; Rules
              </a>
              <a
                href="#how-it-works"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0e152b]/85 border border-purple-400/35 text-purple-200 hover:bg-purple-500/15 text-xs font-bold uppercase tracking-wider transition-all backdrop-blur-md"
              >
                <Sparkles size={15} /> 7 Skills Briefing
              </a>
            </motion.div>
          </div>

          {/* Right: Start Card (Routes to /login player registration) */}
          <motion.div
            initial={{ opacity: 0, x: 26 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.7, delay: 0.25 }}
            className="w-full max-w-sm shrink-0"
          >
            <div className="relative rounded-3xl p-[1px] bg-gradient-to-br from-amber-400/55 via-pink-500/50 to-cyan-400/55 shadow-[0_24px_70px_rgba(0,0,0,0.75)]">
              <div className="bg-[#0a0f20]/95 backdrop-blur-2xl rounded-[23px] p-8 space-y-6">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 bg-gradient-to-br from-amber-400/20 to-pink-500/20 border border-pink-400/30 rounded-xl">
                    <Car size={22} className="text-amber-300" />
                  </div>
                  <div>
                    <h2 className="text-lg font-extrabold text-white tracking-wide">
                      Ready for the Shift?
                    </h2>
                    <p className="text-xs text-slate-400 mt-0.5">
                      No passcode needed — register &amp; drive
                    </p>
                  </div>
                </div>

                <div className="space-y-2.5 text-xs text-slate-300 bg-[#070b18]/90 border border-slate-800 rounded-2xl p-4">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 size={14} className="text-cyan-300 shrink-0" />
                    <span>Enter your Name, Roll No, College Name &amp; Personal Gmail</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 size={14} className="text-pink-400 shrink-0" />
                    <span>7 Skill Trials + 7 Midnight Missions + 3 Endings</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 size={14} className="text-amber-300 shrink-0" />
                    <span>Live score &amp; timer synced to Game Master</span>
                  </div>
                </div>

                <Link
                  href="/login"
                  className="w-full vice-cta-btn py-4 px-6 rounded-xl text-base uppercase tracking-wider flex items-center justify-center gap-2.5"
                >
                  <Play size={18} className="fill-current" />
                  <span>Start Game</span>
                  <ArrowRight size={18} />
                </Link>

                <div className="pt-3 border-t border-slate-800/80 text-center text-[11px] text-slate-500 font-mono">
                  OPTIX SIMULATION · INFOCITY NIGHT SHIFT
                </div>
              </div>
            </div>
          </motion.div>

          {/* Scroll indicator (desktop only so it never overlaps Start Card on phones) */}
          <a
            href="#how-it-works"
            aria-label="Scroll to overview"
            className="hidden lg:inline-flex absolute bottom-6 left-1/2 -translate-x-1/2 animate-bounce text-slate-400 hover:text-cyan-300 transition-colors"
          >
            <ChevronDown size={26} />
          </a>
        </section>

        {/* ===== HOW IT WORKS ===== */}
        <section
          id="how-it-works"
          className="w-full py-24 px-6 bg-[#070a15]/90 backdrop-blur-md border-y border-pink-500/15"
        >
          <div className="max-w-5xl mx-auto">
            <div className="text-center mb-14">
              <div className="text-[11px] font-mono text-pink-400 uppercase tracking-[0.22em] mb-2">
                Shift Briefing
              </div>
              <h2 className="text-3xl sm:text-4xl font-black text-white">
                How The Night Shift Works
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {[
                {
                  step: '01',
                  title: "Sameer's Garage",
                  desc: 'Claim Cab #729, choose your InfoCity plate, and uncover the six-month-old dossier hidden in the glovebox.',
                  icon: Car,
                  color: 'text-amber-300',
                },
                {
                  step: '02',
                  title: 'Act I · 7 Skill Days',
                  desc: 'Pick up night fares, master 7 interactive skill trials (Lv 1–3), and navigate street choices that shape Trust & Cash.',
                  icon: Zap,
                  color: 'text-pink-400',
                },
                {
                  step: '03',
                  title: 'Act II · 11:00 PM Call',
                  desc: 'Drive Adrian Vale across 7 high-stakes midnight destinations. Trained skills unlock shortcuts and Clean Evidence.',
                  icon: Compass,
                  color: 'text-cyan-300',
                },
                {
                  step: '04',
                  title: 'Act III · 3 Endings',
                  desc: 'Confront Project Lantern & Victor Hale before sunrise. Clean evidence, Imran’s warning, and your final choice decide your rank.',
                  icon: Award,
                  color: 'text-purple-300',
                },
              ].map((s, i) => {
                const Icon = s.icon;
                return (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: i * 0.08 }}
                    className="p-6 rounded-3xl bg-[#0c1226]/90 border border-slate-800 hover:border-pink-400/40 hover:-translate-y-1 transition-all duration-300"
                  >
                    <div className="text-[10px] font-mono text-slate-500 uppercase tracking-widest mb-3">
                      Phase {s.step}
                    </div>
                    <Icon className={`${s.color} mb-3`} size={30} />
                    <h3 className="font-bold text-white text-base mb-2">{s.title}</h3>
                    <p className="text-slate-400 text-xs leading-relaxed">{s.desc}</p>
                  </motion.div>
                );
              })}
            </div>

            {/* 7 Skills */}
            <div className="mt-14">
              <div className="text-center mb-6">
                <h3 className="text-xl font-black text-white">Seven Street Skills to Master</h3>
                <p className="text-slate-400 text-sm mt-1">
                  Reach Level 2 (50+ rating) or Level 3 (80+ rating) during Act I to unlock critical
                  Act II mission advantages.
                </p>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
                {[
                  { icon: Dumbbell, color: 'text-amber-300', label: 'Strength', sub: 'Day 1 · Iron' },
                  { icon: Car, color: 'text-cyan-300', label: 'Driving', sub: 'Day 2 · Lines' },
                  { icon: Search, color: 'text-pink-400', label: 'Detective', sub: 'Day 3 · Clues' },
                  { icon: Cpu, color: 'text-purple-300', label: 'Digital', sub: 'Day 4 · Static' },
                  { icon: Zap, color: 'text-emerald-300', label: 'Agility', sub: 'Day 5 · Edge' },
                  { icon: MessageSquare, color: 'text-rose-300', label: 'Social', sub: 'Day 6 · Room' },
                  { icon: Crosshair, color: 'text-yellow-300', label: 'Strategy', sub: 'Day 7 · Fare' },
                ].map((d, i) => (
                  <div
                    key={i}
                    className="flex flex-col items-center gap-1.5 p-3.5 rounded-2xl bg-[#070b18]/90 border border-slate-800/90 text-center"
                  >
                    <d.icon className={d.color} size={20} />
                    <span className="text-xs font-bold text-slate-200">{d.label}</span>
                    <span className="text-[10px] font-mono text-slate-500">{d.sub}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* ===== RULES & SCORING ===== */}
        <section id="rules-scoring" className="w-full py-24 px-6 bg-[#060812]/95">
          <div className="max-w-4xl mx-auto">
            <div className="text-center mb-14">
              <div className="text-[11px] font-mono text-amber-300 uppercase tracking-[0.22em] mb-2">
                Official Evaluation
              </div>
              <h2 className="text-3xl sm:text-4xl font-black text-white">
                Rules &amp; 1,000-Point Scoring
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div className="p-6 rounded-3xl bg-[#0c1226]/90 border border-slate-800">
                <h3 className="font-bold text-white text-base mb-4 flex items-center gap-2">
                  <Award size={18} className="text-amber-300" /> Score Breakdown (1,000 Pts)
                </h3>
                <div className="space-y-3">
                  <div className="flex justify-between items-center p-3 rounded-xl bg-amber-400/5 border border-amber-400/20">
                    <div>
                      <div className="font-bold text-white text-sm">Act I · 7 Skill Days</div>
                      <div className="text-xs text-slate-400">Up to 50 pts per training day</div>
                    </div>
                    <div className="text-2xl font-black text-amber-300">350 pts</div>
                  </div>
                  <div className="flex justify-between items-center p-3 rounded-xl bg-pink-500/5 border border-pink-400/20">
                    <div>
                      <div className="font-bold text-white text-sm">Act II · 7 Night Missions</div>
                      <div className="text-xs text-slate-400">Up to 70 pts per midnight mission</div>
                    </div>
                    <div className="text-2xl font-black text-pink-400">490 pts</div>
                  </div>
                  <div className="flex justify-between items-center p-3 rounded-xl bg-cyan-500/5 border border-cyan-400/20">
                    <div>
                      <div className="font-bold text-white text-sm">Optional &amp; Street Choices</div>
                      <div className="text-xs text-slate-400">Integrity, backups &amp; key recordings</div>
                    </div>
                    <div className="text-2xl font-black text-cyan-300">160 pts</div>
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <div className="p-5 rounded-3xl bg-[#0c1226]/90 border border-slate-800">
                  <h3 className="font-bold text-white text-base mb-3 flex items-center gap-2">
                    <Shield size={18} className="text-cyan-300" /> Trial Rating Formula &amp; Ranks
                  </h3>
                  <p className="text-xs text-slate-300 mb-3 leading-relaxed">
                    Every trial is scored by{' '}
                    <strong className="text-white">60% Success</strong> +{' '}
                    <strong className="text-white">25% Speed/Quality</strong> +{' '}
                    <strong className="text-white">15% Mistakes Avoided</strong>. Clean Evidence
                    requires a <strong className="text-cyan-300">60+</strong> mission rating.
                  </p>
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="p-2.5 rounded-xl bg-amber-400/10 border border-amber-400/25">
                      <div className="text-[10px] font-mono text-amber-300">800+ PTS</div>
                      <div className="text-xs font-black text-white mt-0.5">City Legend</div>
                    </div>
                    <div className="p-2.5 rounded-xl bg-pink-500/10 border border-pink-400/25">
                      <div className="text-[10px] font-mono text-pink-300">500+ PTS</div>
                      <div className="text-xs font-black text-white mt-0.5">Night Driver</div>
                    </div>
                    <div className="p-2.5 rounded-xl bg-slate-800/70 border border-slate-700">
                      <div className="text-[10px] font-mono text-slate-400">0–499 PTS</div>
                      <div className="text-xs font-black text-slate-200 mt-0.5">Night Rookie</div>
                    </div>
                  </div>
                </div>

                <div className="p-5 rounded-3xl bg-[#0c1226]/90 border border-slate-800">
                  <h3 className="font-bold text-white text-base mb-3 flex items-center gap-2">
                    <CheckCircle2 size={18} className="text-pink-400" /> Trust &amp; Integrity Rules
                  </h3>
                  <ul className="space-y-2 text-xs text-slate-300">
                    {[
                      'Adrian’s Trust starts at 50/100 (+5 cooperative, −10 suspicious/violent)',
                      'Skill Lv 2 (50+) and Lv 3 (80+) unlock Act II mission payoffs',
                      'Progress and shift timer auto-sync to the Game Master server',
                      'Use your Roll No & Email if you ever need to resume your shift',
                    ].map((rule, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <CheckCircle2 size={13} className="text-cyan-300 shrink-0 mt-0.5" />
                        <span>{rule}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="relative z-10 w-full py-6 border-t border-slate-800/80 bg-[#050711] text-center text-xs text-slate-500">
        CTRL + ALT + ESCAPE · Reality Has Limits. Your Game Doesn&apos;t · OPTIX Interactive Simulation
      </footer>
    </div>
  );
}
