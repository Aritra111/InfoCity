'use client';

import { useRef, useState } from 'react';
import {
  Upload,
  CheckCircle2,
  AlertCircle,
  XCircle,
  Download,
  Loader2,
  Eye,
} from 'lucide-react';

type RowStatus = 'ready' | 'already_imported' | 'error' | 'created' | 'skipped';

interface PreviewRow {
  rowIndex: number;
  teamName: string;
  college: string;
  leader?: string;
  email?: string;
  phone?: string;
  status: RowStatus;
  gameId?: string;
  password?: string;
  error?: string;
}

function downloadCSV(rows: PreviewRow[], filename: string) {
  const header = ['Team Code', 'Team Name', 'College', 'Leader', 'Email', 'Phone', 'PIN', 'Status'];
  const lines = [
    header.join(','),
    ...rows.map((r) =>
      [
        r.gameId || '',
        `"${r.teamName}"`,
        `"${r.college}"`,
        `"${r.leader || ''}"`,
        r.email || '',
        r.phone || '',
        r.password || '',
        r.status,
      ].join(',')
    ),
  ];
  const blob = new Blob([lines.join('\n')], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export default function BulkImportPage() {
  const fileRef = useRef<HTMLInputElement>(null);
  const [parsing, setParsing] = useState(false);
  const [importing, setImporting] = useState(false);
  const [preview, setPreview] = useState<PreviewRow[]>([]);
  const [stats, setStats] = useState({ total: 0, ready: 0, dup: 0, err: 0 });
  const [doneResult, setDoneResult] = useState<{ created: number; skipped: number; rows: PreviewRow[] } | null>(null);
  const [error, setError] = useState('');

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setError('');
    setDoneResult(null);
    setParsing(true);
    try {
      const form = new FormData();
      form.append('file', f);
      const res = await fetch('/api/admin/bulk-import', { method: 'POST', body: form });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Parse failed');
      setPreview(data.preview);
      setStats({
        total: data.totalRows,
        ready: data.readyCnt,
        dup: data.duplicateCnt,
        err: data.errorCnt,
      });
    } catch (err: any) {
      setError(err.message);
    } finally {
      setParsing(false);
    }
  };

  const handleConfirmImport = async () => {
    setImporting(true);
    setError('');
    try {
      const res = await fetch('/api/admin/bulk-import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rows: preview }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Import failed');
      setDoneResult({ created: data.created, skipped: data.skipped, rows: data.results });
    } catch (err: any) {
      setError(err.message);
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="space-y-6 max-w-5xl">
      <div>
        <h1 className="text-2xl font-black text-white">Bulk Team Import</h1>
        <p className="text-sm text-slate-400">
          Upload an Excel (.xlsx) or CSV sheet with columns like Team Name, College, Leader, Email,
          Phone, and optional Team Code / PIN.
        </p>
      </div>

      <div className="bg-[#0b1123] border border-dashed border-slate-700 rounded-2xl p-8 text-center">
        <input
          ref={fileRef}
          type="file"
          accept=".xlsx,.xls,.csv"
          onChange={handleFileChange}
          className="hidden"
        />
        <Upload size={34} className="mx-auto text-cyan-300 mb-3" />
        <button
          onClick={() => fileRef.current?.click()}
          disabled={parsing}
          className="px-5 py-2.5 vice-cta-btn rounded-xl text-xs uppercase"
        >
          {parsing ? 'Parsing Spreadsheet...' : 'Choose Excel / CSV File'}
        </button>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-950/50 border border-red-700 text-red-300 text-sm flex items-center gap-2">
          <AlertCircle size={18} /> {error}
        </div>
      )}

      {preview.length > 0 && !doneResult && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 bg-[#0b1123] p-4 rounded-2xl border border-slate-800">
            <div className="flex gap-4 text-xs font-mono">
              <span>Total: <strong className="text-white">{stats.total}</strong></span>
              <span className="text-emerald-300">Ready: <strong>{stats.ready}</strong></span>
              <span className="text-amber-300">Duplicates: <strong>{stats.dup}</strong></span>
              <span className="text-red-300">Errors: <strong>{stats.err}</strong></span>
            </div>
            <button
              onClick={handleConfirmImport}
              disabled={importing || stats.ready === 0}
              className="px-5 py-2 vice-cta-btn rounded-xl text-xs uppercase disabled:opacity-40 flex items-center gap-2"
            >
              {importing && <Loader2 className="animate-spin" size={14} />}
              Confirm Import ({stats.ready})
            </button>
          </div>

          <div className="bg-[#0b1123] border border-slate-800 rounded-2xl overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#111830] text-slate-400 uppercase font-mono">
                <tr>
                  <th className="px-4 py-3">#</th>
                  <th className="px-4 py-3">Code</th>
                  <th className="px-4 py-3">Team Name</th>
                  <th className="px-4 py-3">College</th>
                  <th className="px-4 py-3">PIN</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {preview.map((r) => (
                  <tr key={r.rowIndex}>
                    <td className="px-4 py-2.5 font-mono text-slate-500">{r.rowIndex}</td>
                    <td className="px-4 py-2.5 font-mono text-cyan-300">{r.gameId || '—'}</td>
                    <td className="px-4 py-2.5 font-semibold text-white">{r.teamName}</td>
                    <td className="px-4 py-2.5 text-slate-400">{r.college || '—'}</td>
                    <td className="px-4 py-2.5 font-mono text-amber-300">{r.password || '—'}</td>
                    <td className="px-4 py-2.5">
                      {r.status === 'ready' && (
                        <span className="inline-flex items-center gap-1 text-emerald-300">
                          <CheckCircle2 size={13} /> Ready
                        </span>
                      )}
                      {r.status === 'already_imported' && (
                        <span className="inline-flex items-center gap-1 text-cyan-300">
                          <Eye size={13} /> Already Imported
                        </span>
                      )}
                      {r.status === 'error' && (
                        <span className="inline-flex items-center gap-1 text-red-400">
                          <XCircle size={13} /> {r.error}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {doneResult && (
        <div className="bg-[#0b1123] border border-emerald-500/40 rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-bold text-emerald-300">
                Import Complete: {doneResult.created} created, {doneResult.skipped} skipped
              </h3>
            </div>
            <button
              onClick={() => downloadCSV(doneResult.rows, 'ctrl-alt-escape-imported-teams.csv')}
              className="px-4 py-2 bg-emerald-500 text-slate-950 rounded-xl font-bold text-xs flex items-center gap-2"
            >
              <Download size={14} /> Download Credentials CSV
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

