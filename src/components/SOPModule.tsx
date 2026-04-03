/**
 * SOPModule — ARKHA Checklist & Standard Operating Procedures
 * Offline-first, IndexedDB, template bencana bawaan
 */
import React, { useState, useEffect } from 'react';
import { ClipboardCheck, Plus, Check, RotateCcw, Trash2, ChevronDown, ChevronRight, X, Save, Timer, AlertTriangle } from 'lucide-react';
import { cn } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';

interface CheckItem { id: string; text: string; done: boolean; critical: boolean; }
interface Checklist  { id: string; title: string; category: string; items: CheckItem[]; createdAt: number; lastUsed?: number; }

const TEMPLATES: Checklist[] = [
  {
    id: 'tpl-evakuasi', title: 'Prosedur Evakuasi Darurat', category: 'Evakuasi', createdAt: 0,
    items: [
      { id:'e1', text:'Bunyikan alarm peringatan ke seluruh anggota', done:false, critical:true },
      { id:'e2', text:'Hentikan semua aktivitas yang berpotensi bahaya (generator, kompor, las)', done:false, critical:true },
      { id:'e3', text:'Ambil tas siaga darurat (go-bag) masing-masing', done:false, critical:true },
      { id:'e4', text:'Matikan listrik dari panel utama jika aman', done:false, critical:false },
      { id:'e5', text:'Kunci pintu dan jendela (jika bukan kebakaran)', done:false, critical:false },
      { id:'e6', text:'Arahkan semua menuju titik kumpul yang telah ditentukan', done:false, critical:true },
      { id:'e7', text:'Hitung jumlah anggota — pastikan tidak ada yang tertinggal', done:false, critical:true },
      { id:'e8', text:'Laporkan situasi via radio ke base station', done:false, critical:true },
      { id:'e9', text:'Berikan pertolongan pertama jika ada korban luka', done:false, critical:false },
      { id:'e10', text:'Tentukan rute evakuasi lanjutan jika titik kumpul tidak aman', done:false, critical:false },
    ]
  },
  {
    id: 'tpl-banjir', title: 'Respons Bencana Banjir', category: 'Bencana Alam', createdAt: 0,
    items: [
      { id:'b1', text:'Monitor level air setiap 30 menit', done:false, critical:true },
      { id:'b2', text:'Pindahkan semua stok makanan dan elektronik ke ketinggian > 1 meter', done:false, critical:true },
      { id:'b3', text:'Matikan instalasi listrik area terdampak', done:false, critical:true },
      { id:'b4', text:'Siapkan perahu/rakit darurat dan pelampung', done:false, critical:false },
      { id:'b5', text:'Amankan dokumen penting dalam tas kedap air', done:false, critical:true },
      { id:'b6', text:'Isi semua wadah air bersih sebelum pasokan terkontaminasi', done:false, critical:true },
      { id:'b7', text:'Aktifkan protokol evakuasi jika level air mencapai ambang batas', done:false, critical:true },
      { id:'b8', text:'Siapkan obat-obatan anti-diare dan antiseptik', done:false, critical:false },
    ]
  },
  {
    id: 'tpl-gempa', title: 'Respons Gempa Bumi', category: 'Bencana Alam', createdAt: 0,
    items: [
      { id:'g1', text:'DUCK — COVER — HOLD: berlindung di bawah meja/struktur kuat', done:false, critical:true },
      { id:'g2', text:'Jauhi jendela, cermin, dan benda yang bisa jatuh', done:false, critical:true },
      { id:'g3', text:'Setelah guncangan berhenti: keluar dengan hati-hati, cek struktur bangunan', done:false, critical:true },
      { id:'g4', text:'Matikan gas dan listrik dari panel utama', done:false, critical:true },
      { id:'g5', text:'Cek dan laporkan korban luka — aktifkan triase', done:false, critical:true },
      { id:'g6', text:'Bersiap untuk gempa susulan (aftershock)', done:false, critical:true },
      { id:'g7', text:'Evaluasi kerusakan struktural bangunan', done:false, critical:false },
      { id:'g8', text:'Monitor BMKG dan peringatan tsunami via radio', done:false, critical:true },
      { id:'g9', text:'Amankan stok bahan bakar dari kebocoran', done:false, critical:false },
    ]
  },
  {
    id: 'tpl-kebakaran', title: 'Respons Kebakaran', category: 'Darurat', createdAt: 0,
    items: [
      { id:'k1', text:'Segera bunyikan alarm kebakaran — teriak "API!"', done:false, critical:true },
      { id:'k2', text:'Hubungi/radio base station untuk bantuan', done:false, critical:true },
      { id:'k3', text:'Evakuasi semua orang — ORANG LEBIH PENTING DARI BARANG', done:false, critical:true },
      { id:'k4', text:'Jika api kecil: gunakan APAR (Alat Pemadam Api Ringan)', done:false, critical:false },
      { id:'k5', text:'Tutup semua pintu untuk memperlambat penyebaran api', done:false, critical:false },
      { id:'k6', text:'Jangan gunakan lift, gunakan tangga darurat', done:false, critical:true },
      { id:'k7', text:'Kumpul di titik muster point, jangan kembali ke dalam', done:false, critical:true },
      { id:'k8', text:'Hitung semua anggota dan laporkan jika ada yang hilang', done:false, critical:true },
    ]
  },
  {
    id: 'tpl-gobagtpl', title: 'Cek Tas Siaga Darurat (Go-Bag)', category: 'Persiapan', createdAt: 0,
    items: [
      { id:'gb1', text:'Air minum (min 2L per orang untuk 72 jam)', done:false, critical:true },
      { id:'gb2', text:'Makanan tahan lama (kalori cukup untuk 3 hari)', done:false, critical:true },
      { id:'gb3', text:'Kotak P3K lengkap dengan obat-obatan rutin', done:false, critical:true },
      { id:'gb4', text:'Senter + baterai cadangan atau senter dynamo', done:false, critical:true },
      { id:'gb5', text:'Radio baterai/dynamo untuk menerima informasi', done:false, critical:true },
      { id:'gb6', text:'Poncho/jas hujan dan selimut darurat (mylar)', done:false, critical:false },
      { id:'gb7', text:'Dokumen penting (KTP, SIM, asuransi) dalam plastik kedap', done:false, critical:true },
      { id:'gb8', text:'Uang tunai pecahan kecil (ATM mungkin tidak berfungsi)', done:false, critical:false },
      { id:'gb9', text:'Pisau lipat/multitool dan tali paracord', done:false, critical:false },
      { id:'gb10', text:'Masker N95 dan sarung tangan disposable', done:false, critical:false },
      { id:'gb11', text:'Peluit sinyal darurat', done:false, critical:false },
      { id:'gb12', text:'Power bank terisi penuh', done:false, critical:false },
    ]
  },
];

const STORAGE_KEY = 'arkha_checklists';

function loadChecklists(): Checklist[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch { return []; }
}

function saveChecklists(lists: Checklist[]) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(lists)); } catch {}
}

export default function SOPModule() {
  const [lists, setLists] = useState<Checklist[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [showNew, setShowNew] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newCat, setNewCat] = useState('Custom');

  useEffect(() => {
    setLists(loadChecklists());
  }, []);

  const persist = (updated: Checklist[]) => { setLists(updated); saveChecklists(updated); };

  const loadTemplate = (tpl: Checklist) => {
    const copy: Checklist = {
      ...tpl,
      id: `${tpl.id}-${Date.now()}`,
      createdAt: Date.now(),
      lastUsed: Date.now(),
      items: tpl.items.map(i => ({ ...i, done: false })),
    };
    const updated = [copy, ...lists];
    persist(updated);
    setActiveId(copy.id);
  };

  const createCustom = () => {
    if (!newTitle.trim()) return;
    const list: Checklist = {
      id: `custom-${Date.now()}`,
      title: newTitle,
      category: newCat,
      items: [],
      createdAt: Date.now(),
    };
    persist([list, ...lists]);
    setActiveId(list.id);
    setShowNew(false);
    setNewTitle('');
  };

  const toggleItem = (listId: string, itemId: string) => {
    persist(lists.map(l => l.id === listId
      ? { ...l, lastUsed: Date.now(), items: l.items.map(i => i.id === itemId ? { ...i, done: !i.done } : i) }
      : l
    ));
  };

  const resetList = (listId: string) => {
    persist(lists.map(l => l.id === listId ? { ...l, items: l.items.map(i => ({ ...i, done: false })) } : l));
  };

  const deleteList = (listId: string) => {
    persist(lists.filter(l => l.id !== listId));
    if (activeId === listId) setActiveId(null);
  };

  const addItem = (listId: string, text: string) => {
    if (!text.trim()) return;
    persist(lists.map(l => l.id === listId
      ? { ...l, items: [...l.items, { id: `item-${Date.now()}`, text, done: false, critical: false }] }
      : l
    ));
  };

  const active = lists.find(l => l.id === activeId);
  const progress = active ? Math.round(active.items.filter(i => i.done).length / Math.max(active.items.length, 1) * 100) : 0;
  const criticalPending = active ? active.items.filter(i => i.critical && !i.done).length : 0;

  const [newItemText, setNewItemText] = useState('');

  return (
    <div className="space-y-6 pb-12">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: list of checklists */}
        <div className="space-y-4">
          <div className="flex gap-2">
            <button onClick={() => setShowNew(true)}
              className="flex-1 py-2.5 border border-arkha-border text-[9px] font-black uppercase tracking-widest text-arkha-muted hover:text-arkha-accent hover:border-arkha-accent/30 transition-all flex items-center justify-center gap-2">
              <Plus className="w-3.5 h-3.5" />Buat Baru
            </button>
          </div>

          {/* Templates */}
          <div className="text-[9px] font-black text-arkha-muted uppercase tracking-widest mb-2">Template Bawaan</div>
          {TEMPLATES.map(tpl => (
            <button key={tpl.id} onClick={() => loadTemplate(tpl)}
              className="w-full text-left p-4 border border-arkha-border bg-arkha-bg/20 hover:border-arkha-accent/30 hover:bg-arkha-accent/5 transition-all space-y-1">
              <div className="text-[10px] font-black text-arkha-ink uppercase tracking-tight">{tpl.title}</div>
              <div className="text-[8px] text-arkha-muted">{tpl.category} · {tpl.items.length} langkah</div>
            </button>
          ))}

          {/* Saved lists */}
          {lists.length > 0 && (
            <>
              <div className="text-[9px] font-black text-arkha-muted uppercase tracking-widest mt-4 mb-2">Checklist Tersimpan</div>
              {lists.map(list => {
                const done = list.items.filter(i => i.done).length;
                const pct = Math.round(done / Math.max(list.items.length, 1) * 100);
                return (
                  <div key={list.id}
                    onClick={() => setActiveId(list.id)}
                    className={cn("p-4 border cursor-pointer transition-all space-y-2 group",
                      activeId === list.id ? "border-arkha-accent bg-arkha-accent/5" : "border-arkha-border bg-arkha-bg/20 hover:border-arkha-accent/30")}>
                    <div className="flex justify-between items-start">
                      <div className="text-[10px] font-black text-arkha-ink uppercase tracking-tight flex-1 min-w-0 truncate">{list.title}</div>
                      <button onClick={e => { e.stopPropagation(); deleteList(list.id); }}
                        className="p-1 text-arkha-muted hover:text-red-400 transition-colors opacity-0 group-hover:opacity-100 flex-shrink-0 ml-2">
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                    <div className="h-1 bg-arkha-border overflow-hidden">
                      <div className="h-full bg-arkha-accent transition-all" style={{ width: `${pct}%` }} />
                    </div>
                    <div className="text-[8px] text-arkha-muted">{done}/{list.items.length} · {pct}%</div>
                  </div>
                );
              })}
            </>
          )}
        </div>

        {/* Right: active checklist */}
        <div className="lg:col-span-2">
          {!active ? (
            <div className="p-12 resilient-card flex flex-col items-center gap-4 text-center">
              <ClipboardCheck className="w-12 h-12 text-arkha-muted/30" />
              <p className="text-[10px] font-black text-arkha-muted uppercase tracking-[0.3em]">Pilih atau buat checklist</p>
              <p className="text-xs text-arkha-muted/60">Pilih template di kiri, atau buat checklist custom baru</p>
            </div>
          ) : (
            <div className="resilient-card overflow-hidden">
              {/* Header */}
              <div className="p-6 border-b border-arkha-border flex items-center justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <h3 className="text-sm font-black text-arkha-ink uppercase tracking-tight truncate">{active.title}</h3>
                  <div className="flex items-center gap-3 mt-1">
                    <span className="resilient-label">{active.category}</span>
                    {criticalPending > 0 && (
                      <span className="text-[8px] font-black text-red-400 flex items-center gap-1">
                        <AlertTriangle className="w-3 h-3" />{criticalPending} kritis belum selesai
                      </span>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button onClick={() => resetList(active.id)} className="p-2 text-arkha-muted hover:text-yellow-400 transition-colors border border-arkha-border hover:border-yellow-500/30" title="Reset semua">
                    <RotateCcw className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Progress */}
              <div className="px-6 py-3 border-b border-arkha-border flex items-center gap-4">
                <div className="flex-1 h-2 bg-arkha-bg border border-arkha-border overflow-hidden">
                  <motion.div className="h-full bg-arkha-accent" animate={{ width: `${progress}%` }} transition={{ duration: 0.3 }} />
                </div>
                <span className={cn("text-sm font-black tabular-nums", progress === 100 ? "text-arkha-accent" : "text-arkha-ink")}>{progress}%</span>
              </div>

              {/* Items */}
              <div className="divide-y divide-arkha-border max-h-[55vh] overflow-y-auto">
                {active.items.map((item, idx) => (
                  <motion.button key={item.id} onClick={() => toggleItem(active.id, item.id)}
                    className={cn("w-full flex items-start gap-4 p-5 text-left transition-all hover:bg-arkha-bg/30",
                      item.done ? "opacity-50" : "")}
                    whileTap={{ scale: 0.99 }}>
                    <div className={cn("w-5 h-5 border flex-shrink-0 flex items-center justify-center mt-0.5 transition-all",
                      item.done ? "bg-arkha-accent border-arkha-accent" : item.critical ? "border-red-500/50" : "border-arkha-border")}>
                      {item.done && <Check className="w-3 h-3 text-arkha-bg" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <span className={cn("text-sm font-mono", item.done ? "line-through text-arkha-muted" : "text-arkha-ink")}>{item.text}</span>
                    </div>
                    {item.critical && !item.done && (
                      <span className="text-[7px] font-black text-red-400 border border-red-500/30 px-1.5 py-0.5 uppercase tracking-widest flex-shrink-0">KRITIS</span>
                    )}
                  </motion.button>
                ))}

                {/* Add item */}
                <div className="p-4 flex gap-3">
                  <input value={newItemText} onChange={e => setNewItemText(e.target.value)}
                    onKeyDown={e => { if (e.key === 'Enter') { addItem(active.id, newItemText); setNewItemText(''); } }}
                    placeholder="Tambah langkah baru... (Enter untuk simpan)"
                    className="flex-1 bg-transparent text-sm font-mono text-arkha-muted placeholder:text-arkha-muted/40 focus:outline-none focus:text-arkha-ink" />
                  <button onClick={() => { addItem(active.id, newItemText); setNewItemText(''); }}
                    className="p-2 text-arkha-muted hover:text-arkha-accent transition-colors">
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {progress === 100 && (
                <div className="p-4 bg-arkha-accent/10 border-t border-arkha-accent/20 text-center">
                  <span className="text-[10px] font-black text-arkha-accent uppercase tracking-[0.3em]">✓ Semua langkah selesai</span>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* New checklist modal */}
      <AnimatePresence>
        {showNew && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <motion.div initial={{ scale: 0.95 }} animate={{ scale: 1 }} exit={{ scale: 0.95 }}
              className="w-full max-w-sm bg-arkha-surface border border-arkha-border p-8 space-y-5">
              <div className="flex justify-between items-center">
                <h3 className="text-sm font-black text-arkha-ink uppercase tracking-[0.2em]">Checklist Baru</h3>
                <button onClick={() => setShowNew(false)} className="text-arkha-muted hover:text-arkha-ink"><X className="w-5 h-5" /></button>
              </div>
              <div className="space-y-1">
                <label className="text-[9px] font-black text-arkha-muted uppercase tracking-widest">Judul</label>
                <input value={newTitle} onChange={e => setNewTitle(e.target.value)} placeholder="Nama checklist..."
                  className="w-full bg-arkha-bg border border-arkha-border p-3 text-sm font-mono focus:outline-none focus:border-arkha-accent/50" />
              </div>
              <div className="space-y-1">
                <label className="text-[9px] font-black text-arkha-muted uppercase tracking-widest">Kategori</label>
                <input value={newCat} onChange={e => setNewCat(e.target.value)} placeholder="Custom"
                  className="w-full bg-arkha-bg border border-arkha-border p-3 text-sm font-mono focus:outline-none focus:border-arkha-accent/50" />
              </div>
              <button onClick={createCustom} disabled={!newTitle.trim()}
                className="w-full py-4 bg-arkha-accent text-arkha-bg font-black uppercase tracking-[0.3em] text-[10px] hover:bg-arkha-accent/90 transition-all disabled:opacity-40">
                Buat Checklist
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
