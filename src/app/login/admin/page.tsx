'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Shield, Mail, Lock, AlertTriangle, Eye, EyeOff } from 'lucide-react';
import { ViceCabBackdrop } from '@/components/ViceCabBackdrop';

export default function AdminLogin() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Login failed');
      }

      router.push('/admin');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#070913] p-4 relative">
      <ViceCabBackdrop showCab={false} />

      <div className="relative z-10 w-full max-w-md">
        <div className="text-center mb-8">
          <h1 className="text-3xl sm:text-4xl font-black vice-gradient-text uppercase">
            CTRL + ALT + ESCAPE
          </h1>
          <div className="inline-flex items-center gap-2 mt-3 bg-pink-500/10 border border-pink-400/30 rounded-full px-4 py-1">
            <Shield size={14} className="text-cyan-300" />
            <span className="text-cyan-200 text-xs font-bold tracking-widest uppercase">
              Game Master Access
            </span>
          </div>
        </div>

        <div className="bg-[#0a0f20]/95 border border-pink-500/30 rounded-3xl p-8 shadow-2xl backdrop-blur-xl">
          <div className="flex items-center gap-3 mb-6">
            <div className="p-2.5 bg-cyan-500/10 border border-cyan-400/30 rounded-xl">
              <Shield size={20} className="text-cyan-300" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-white">Command Center</h2>
              <p className="text-xs text-slate-400">Restricted Game Master Console</p>
            </div>
          </div>

          <form onSubmit={handleLogin} className="space-y-5">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider mb-2 text-slate-400">
                Admin Email
              </label>
              <div className="relative">
                <Mail size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="optixclubgame@gmail.com"
                  className="w-full pl-11 pr-4 py-3 rounded-xl bg-[#070b18] border border-slate-700 text-white placeholder-slate-500 focus:ring-2 focus:ring-cyan-400 focus:border-transparent outline-none transition-all"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider mb-2 text-slate-400">
                Password
              </label>
              <div className="relative">
                <Lock size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-11 pr-11 py-3 rounded-xl bg-[#070b18] border border-slate-700 text-white placeholder-slate-500 focus:ring-2 focus:ring-cyan-400 focus:border-transparent outline-none transition-all"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-cyan-300 p-1 rounded-lg transition-colors"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            {error && (
              <div className="text-xs text-center p-3 rounded-xl bg-red-950/60 text-red-300 border border-red-700/60 flex items-center justify-center gap-2">
                <AlertTriangle size={14} /> {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full vice-cta-btn py-3.5 rounded-xl text-sm uppercase tracking-wider disabled:opacity-50"
            >
              {loading ? 'Verifying...' : 'Enter Command Center'}
            </button>
          </form>

          <div className="mt-6 text-center">
            <Link href="/" className="text-xs text-slate-500 hover:text-slate-300 transition-colors">
              ← Return to Player Entrance
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

