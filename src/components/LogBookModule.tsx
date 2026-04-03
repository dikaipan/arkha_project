/**
 * LogBookModule — ARKHA Daily Journal
 * 100% offline — IndexedDB storage via shared Dexie instance
 */
import React, { useState, useEffect } from 'react';
import { BookOpen, Plus, Filter, Download, Trash2, AlertTriangle, CheckCircle2, Info, Wind, X, Calendar, Tag, Search } from 'lucide-react';
import { cn } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';
import { db, getLogs, addLog, deleteLog, LogEntry } from '../lib/db';
import { liveQuery } from 'dexie';

const CAT_CONFIG = {
  event:     { label: 'Kejadian',    color: 'text-blue-400',    bg: 'bg-blue-500/10',    border: 'border-blue-500/20' },
  medical:   { label: 'Medis',       color: 'text-rose-400',    bg: 'bg-rose-500/10',    border: 'border-rose-500/20' },
  weather:   { label: 'Cuaca',       color: 'text-cyan-400',    bg: 'bg-cyan-500/10',    border: 'border-cyan-500/20' },
  security:  { label: 'Keamanan',    color: 'text-red-400',     bg: 'bg-red-500/10',     border: 'border-red-500/20' },
  logistics: { label: 'Logistik',    color: 'text-emerald-400', bg: 'bg-emerald-500/10', border: 'border-emerald-500/20' },
  comms:     { label: 'Komunikasi',  color: 'text-indigo-400',  bg: 'bg-indigo-500/10',  border: 'border-indigo-500/20' },
  note:      { label: 'Catatan',     color: 'text-arkha-muted', bg: 'bg-arkha-bg/30',    border: 'border-arkha-border' },
};

const SEV_CONFIG = {
  low:      { label: 'RENDAH',    color: 'text-emerald-400', icon: CheckCircle2 },
  medium:   { label: 'SEDANG',    color: 'text-yellow-400',  icon: Info },
  high:     { label: 'TINGGI',    color: 'text-orange-400',  icon: AlertTriangle },
  critical: { label: 'KRITIS',    color: 'text-red-400',     icon: AlertTriangle },
};

export default function LogBookModule() {
  const [entries, setEntries] = useState<LogEntry[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [filterCat, setFilterCat] = useState<string>('all');
  const [filterSev, setFilterSev] = useState<string>('all');
  const [search, setSearch] = useState('');
  const [form, setForm] = useState({
    category: 'event' as LogEntry['category'],
    severity: 'low' as LogEntry['severity'],
    title: '',
    body: '',
    author: '',
    tags: '',
  });

  // Load entries from IndexedDB via liveQuery
  useEffect(() => {
    const subscription = liveQuery(() => getLogs(100)).subscribe({
      next: (data) => setEntries(data),
      error: (err) => {
        console.error('Failed to load logs:', err);
        // Fallback to localStorage
        const saved = localStorage.getItem('arkha_logbook_fallback');
        if (saved) setEntries(JSON.parse(saved));
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const handleSave = async () => {
    if (!form.title.trim()) return;

    try {
      await addLog({
        timestamp: Date.now(),
        category: form.category,
        severity: form.severity,
        title: form.title,
        body: form.body,
        author: form.author || 'OPERATOR',
        tags: form.tags.split(',').map(t => t.trim()).filter(Boolean),
      });
      setForm({ category: 'event', severity: 'low', title: '', body: '', author: '', tags: '' });
      setShowForm(false);
    } catch (err) {
      console.error('Failed to save log:', err);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteLog(id);
    } catch (err) {
      console.error('Failed to delete log:', err);
      setEntries(prev => prev.filter(e => e.id !== id));
    }
  };

  const handleExport = () => {
    const data = JSON.stringify(entries, null, 2);
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `arkha-logbook-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const filtered = entries.filter(e => {
    if (filterCat !== 'all' && e.category !== filterCat) return false;
    if (filterSev !== 'all' && e.severity !== filterSev) return false;
    if (search && !e.title.toLowerCase().includes(search.toLowerCase()) && !e.body.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const stats = {
    total: entries.length,
    critical: entries.filter(e => e.severity === 'critical').length,
    today: entries.filter(e => new Date(e.timestamp).toDateString() === new Date().toDateString()).length,
  };

  return (
    <div className="space-y-8 pb-12">
      {/* Header stats */}
      <div className="grid grid-cols-3 gap-4">
        {[
          { label: 'Total Entri', value: stats.total, color: 'text-arkha-ink' },
          { label: 'Hari Ini', value: stats.today, color: 'text-arkha-accent' },
          { label: 'Kritis', value: stats.critical, color: 'text-red-400' },
        ].map((s, i) => (
          <div key={i} className="p-5 resilient-card text-center">
            <div className={cn("text-3xl font-black tracking-tighter", s.color)}>{s.value}</div>
            <div className="resilient-label mt-1">{s.label}</div>
          </div>
        ))}
      </div>

      {/* Controls */}
      <div className="flex flex-wrap gap-3 items-center">
        <div className="relative flex-1 min-w-48">
          <Search className="w-4 h-4 text-arkha-muted absolute left-3 top-1/2 -translate-y-1/2" />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Cari entri..."
            className="w-full bg-arkha-surface border border-arkha-border py-2.5 pl-10 pr-4 text-sm font-mono focus:outline-none focus:border-arkha-accent/50 transition-all" />
        </div>
        <select value={filterCat} onChange={e => setFilterCat(e.target.value)}
          className="bg-arkha-surface border border-arkha-border px-3 py-2.5 text-xs font-black uppercase tracking-widest text-arkha-muted focus:outline-none">
          <option value="all">Semua Kategori</option>
          {Object.entries(CAT_CONFIG).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
        </select>
        <select value={filterSev} onChange={e => setFilterSev(e.target.value)}
          className="bg-arkha-surface border border-arkha-border px-3 py-2.5 text-xs font-black uppercase tracking-widest text-arkha-muted focus:outline-none">
          <option value="all">Semua Severity</option>
          {Object.entries(SEV_CONFIG).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
        </select>
        <button onClick={handleExport} className="px-4 py-2.5 border border-arkha-border text-arkha-muted hover:text-arkha-accent hover:border-arkha-accent/30 transition-all flex items-center gap-2 text-[9px] font-black uppercase tracking-widest">
          <Download className="w-3.5 h-3.5" />Export JSON
        </button>
        <button onClick={() => setShowForm(true)} className="px-4 py-2.5 bg-arkha-accent text-arkha-bg font-black uppercase tracking-widest text-[9px] hover:bg-arkha-accent/90 transition-all flex items-center gap-2">
          <Plus className="w-3.5 h-3.5" />Log Baru
        </button>
      </div>

      {/* Entry list */}
      <div className="space-y-3">
        {filtered.length === 0 ? (
          <div className="py-20 text-center">
            <BookOpen className="w-10 h-10 text-arkha-muted/30 mx-auto mb-4" />
            <p className="text-[10px] font-black text-arkha-muted uppercase tracking-[0.3em]">Belum ada entri log</p>
          </div>
        ) : (
          filtered.map(entry => {
            const cat = CAT_CONFIG[entry.category];
            const sev = SEV_CONFIG[entry.severity];
            const SevIcon = sev.icon;
            const date = new Date(entry.timestamp);
            return (
              <motion.div key={entry.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}
                className={cn("p-6 border space-y-3 group", cat.bg, cat.border)}>
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-3 flex-wrap">
                    <span className={cn("text-[8px] font-black px-2 py-0.5 border uppercase tracking-widest", cat.color, cat.border)}>{cat.label}</span>
                    <span className={cn("text-[8px] font-black uppercase tracking-widest flex items-center gap-1", sev.color)}>
                      <SevIcon className="w-3 h-3" />{sev.label}
                    </span>
                    <span className="text-[8px] font-mono text-arkha-muted">
                      {date.toLocaleDateString('id-ID')} {date.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}
                    </span>
                    <span className="text-[8px] font-black text-arkha-muted uppercase">{entry.author}</span>
                  </div>
                  <button onClick={() => handleDelete(entry.id)} className="p-1.5 text-arkha-muted hover:text-red-400 transition-colors opacity-0 group-hover:opacity-100 flex-shrink-0">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <h4 className="text-sm font-black text-arkha-ink uppercase tracking-tight">{entry.title}</h4>
                {entry.body && <p className="text-xs text-arkha-muted font-mono leading-relaxed">{entry.body}</p>}
                {entry.tags.length > 0 && (
                  <div className="flex gap-2 flex-wrap">
                    {entry.tags.map(tag => (
                      <span key={tag} className="text-[8px] font-black px-2 py-0.5 bg-arkha-bg/50 border border-arkha-border text-arkha-muted uppercase tracking-widest">#{tag}</span>
                    ))}
                  </div>
                )}
              </motion.div>
            );
          })
        )}
      </div>

      {/* Add Entry Modal */}
      <AnimatePresence>
        {showForm && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <motion.div initial={{ scale: 0.95, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95, y: 20 }}
              className="w-full max-w-lg bg-arkha-surface border border-arkha-border p-8 space-y-5 max-h-[90vh] overflow-y-auto">
              <div className="flex justify-between items-center">
                <h3 className="text-sm font-black text-arkha-ink uppercase tracking-[0.2em]">Entri Log Baru</h3>
                <button onClick={() => setShowForm(false)} className="text-arkha-muted hover:text-arkha-ink"><X className="w-5 h-5" /></button>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[9px] font-black text-arkha-muted uppercase tracking-widest">Kategori</label>
                  <select value={form.category} onChange={e => setForm(p => ({ ...p, category: e.target.value as any }))}
                    className="w-full bg-arkha-bg border border-arkha-border p-3 text-sm font-mono focus:outline-none focus:border-arkha-accent/50">
                    {Object.entries(CAT_CONFIG).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-[9px] font-black text-arkha-muted uppercase tracking-widest">Severity</label>
                  <select value={form.severity} onChange={e => setForm(p => ({ ...p, severity: e.target.value as any }))}
                    className="w-full bg-arkha-bg border border-arkha-border p-3 text-sm font-mono focus:outline-none focus:border-arkha-accent/50">
                    {Object.entries(SEV_CONFIG).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                  </select>
                </div>
              </div>
              {[
                { label: 'Judul *', key: 'title', placeholder: 'Deskripsi singkat kejadian...' },
                { label: 'Detail', key: 'body', placeholder: 'Penjelasan lengkap, tindakan yang diambil, hasil...' },
                { label: 'Petugas', key: 'author', placeholder: 'Nama / call sign...' },
                { label: 'Tags (pisah koma)', key: 'tags', placeholder: 'evakuasi, sektor-a, darurat...' },
              ].map(f => (
                <div key={f.key} className="space-y-1">
                  <label className="text-[9px] font-black text-arkha-muted uppercase tracking-widest">{f.label}</label>
                  {f.key === 'body' ? (
                    <textarea value={(form as any)[f.key]} onChange={e => setForm(p => ({ ...p, [f.key]: e.target.value }))}
                      placeholder={f.placeholder} rows={3}
                      className="w-full bg-arkha-bg border border-arkha-border p-3 text-sm font-mono focus:outline-none focus:border-arkha-accent/50 resize-none" />
                  ) : (
                    <input type="text" value={(form as any)[f.key]} onChange={e => setForm(p => ({ ...p, [f.key]: e.target.value }))}
                      placeholder={f.placeholder}
                      className="w-full bg-arkha-bg border border-arkha-border p-3 text-sm font-mono focus:outline-none focus:border-arkha-accent/50" />
                  )}
                </div>
              ))}
              <button onClick={handleSave} disabled={!form.title.trim()}
                className="w-full py-4 bg-arkha-accent text-arkha-bg font-black uppercase tracking-[0.3em] text-[10px] hover:bg-arkha-accent/90 transition-all disabled:opacity-40">
                Simpan Log (IndexedDB)
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}