'use client';

import { useEffect, useState } from 'react';
import { Megaphone, Send, Trash2, Loader2 } from 'lucide-react';

interface Announcement {
  id: string;
  title: string;
  message: string;
  urgency: 'INFO' | 'WARNING' | 'EMERGENCY';
  createdAt: string;
}

export default function AnnouncementsPage() {
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [newTitle, setNewTitle] = useState('');
  const [newMessage, setNewMessage] = useState('');
  const [newUrgency, setNewUrgency] = useState<'INFO' | 'WARNING' | 'EMERGENCY'>('INFO');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);

  const fetchAnnouncements = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/admin/game/announcement');
      const data = await res.json();
      if (data.success) setAnnouncements(data.announcements);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnnouncements();
  }, []);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newMessage.trim()) return;
    setSending(true);
    try {
      const res = await fetch('/api/admin/game/announcement', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: newTitle, message: newMessage, urgency: newUrgency }),
      });
      if (res.ok) {
        setNewTitle('');
        setNewMessage('');
        setNewUrgency('INFO');
        fetchAnnouncements();
      }
    } finally {
      setSending(false);
    }
  };

  const handleDelete = async (id: string) => {
    await fetch('/api/admin/game/announcement', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id }),
    });
    fetchAnnouncements();
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-black text-white">Broadcast Announcements</h1>
        <p className="text-sm text-slate-400">
          Push live dispatch alerts to all active teams inside InfoCity.
        </p>
      </div>

      <form
        onSubmit={handleSend}
        className="bg-[#0b1123] border border-slate-800 rounded-2xl p-6 space-y-4"
      >
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="sm:col-span-2">
            <label className="text-xs font-mono uppercase text-slate-400">Alert Title</label>
            <input
              type="text"
              required
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="e.g. Act II Gate Opening in 2 Minutes"
              className="w-full mt-1 px-3.5 py-2.5 rounded-xl bg-[#070b18] border border-slate-700 text-sm text-white"
            />
          </div>
          <div>
            <label className="text-xs font-mono uppercase text-slate-400">Urgency</label>
            <select
              value={newUrgency}
              onChange={(e) => setNewUrgency(e.target.value as any)}
              className="w-full mt-1 px-3.5 py-2.5 rounded-xl bg-[#070b18] border border-slate-700 text-sm text-white"
            >
              <option value="INFO">INFO</option>
              <option value="WARNING">WARNING</option>
              <option value="EMERGENCY">EMERGENCY</option>
            </select>
          </div>
        </div>
        <div>
          <label className="text-xs font-mono uppercase text-slate-400">Dispatch Message</label>
          <textarea
            rows={3}
            required
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            placeholder="Message shown on every team's live HUD..."
            className="w-full mt-1 px-3.5 py-2.5 rounded-xl bg-[#070b18] border border-slate-700 text-sm text-white"
          />
        </div>
        <button
          type="submit"
          disabled={sending}
          className="px-5 py-2.5 vice-cta-btn rounded-xl text-xs uppercase flex items-center gap-2"
        >
          <Send size={14} /> {sending ? 'Broadcasting...' : 'Send Broadcast'}
        </button>
      </form>

      <div className="space-y-3">
        <h2 className="text-sm font-mono uppercase text-slate-400 flex items-center gap-2">
          <Megaphone size={15} /> Active Broadcasts
        </h2>
        {loading ? (
          <Loader2 className="animate-spin text-pink-400" size={24} />
        ) : announcements.length === 0 ? (
          <div className="text-sm text-slate-500">No active broadcasts.</div>
        ) : (
          announcements.map((a) => (
            <div
              key={a.id}
              className="bg-[#0b1123] border border-slate-800 rounded-2xl p-4 flex items-start justify-between gap-4"
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-cyan-500/15 text-cyan-300">
                    {a.urgency}
                  </span>
                  <h3 className="font-bold text-white text-sm">{a.title}</h3>
                </div>
                <p className="text-xs text-slate-300 mt-1">{a.message}</p>
              </div>
              <button
                onClick={() => handleDelete(a.id)}
                className="p-2 rounded-xl bg-slate-800 hover:bg-red-600/30 text-red-400"
              >
                <Trash2 size={15} />
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

