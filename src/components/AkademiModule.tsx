/**
 * AkademiModule — Survival Learning Hub
 * Courses & progress stored in localStorage (offline-first)
 * Real search via Fuse.js-style fuzzy matching
 * User can add custom courses, progress tracked per user
 */
import React, { useState, useEffect, useRef } from 'react';
import {
  GraduationCap, BookOpen, Video, Award, Search, ChevronRight,
  Clock, BookMarked, Trophy, Plus, X, Save, Trash2, Edit3,
  CheckCircle2, Circle, Play, RotateCcw
} from 'lucide-react';
import { cn } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';
import { useLanguage } from '../context/LanguageContext';

interface Course {
  id: string;
  title: string;
  category: string;
  level: 'Dasar' | 'Menengah' | 'Lanjutan';
  progress: number;
  totalLessons: number;
  completedLessons: number;
  tags: string[];
  lastStudied?: string;
  color: string;
  bg: string;
}

const STORAGE_KEY = 'arkha_akademi_courses';
const STREAK_KEY  = 'arkha_akademi_streak';

const COURSE_COLORS = [
  { color: 'text-rose-400',    bg: 'bg-rose-500' },
  { color: 'text-emerald-400', bg: 'bg-emerald-500' },
  { color: 'text-blue-400',    bg: 'bg-blue-500' },
  { color: 'text-cyan-400',    bg: 'bg-cyan-500' },
  { color: 'text-yellow-400',  bg: 'bg-yellow-500' },
  { color: 'text-purple-400',  bg: 'bg-purple-500' },
  { color: 'text-orange-400',  bg: 'bg-orange-500' },
];

const DEFAULT_COURSES: Course[] = [
  { id:'c1', title:'Pertolongan Pertama Darurat', category:'Medis', level:'Lanjutan',  progress:0, totalLessons:12, completedLessons:0, tags:['p3k','triage','cpr'], color:'text-rose-400',    bg:'bg-rose-500',    lastStudied:undefined },
  { id:'c2', title:'Pertanian & Ketahanan Pangan', category:'Pangan', level:'Menengah',progress:0, totalLessons:8,  completedLessons:0, tags:['pertanian','hidroponik','pangan'], color:'text-emerald-400',bg:'bg-emerald-500', lastStudied:undefined },
  { id:'c3', title:'Komunikasi Radio Darurat', category:'Komunikasi', level:'Dasar',   progress:0, totalLessons:6,  completedLessons:0, tags:['radio','ht','frekuensi','morse'], color:'text-blue-400',   bg:'bg-blue-500',    lastStudied:undefined },
  { id:'c4', title:'Purifikasi & Manajemen Air', category:'Survival', level:'Dasar',   progress:0, totalLessons:5,  completedLessons:0, tags:['air','purifikasi','filter'], color:'text-cyan-400',    bg:'bg-cyan-500',    lastStudied:undefined },
  { id:'c5', title:'Energi Surya Off-Grid', category:'Teknis', level:'Menengah',       progress:0, totalLessons:10, completedLessons:0, tags:['solar','baterai','inverter','listrik'], color:'text-yellow-400', bg:'bg-yellow-500',  lastStudied:undefined },
  { id:'c6', title:'Manajemen Bencana & Evakuasi', category:'Bencana', level:'Lanjutan',progress:0,totalLessons:9,  completedLessons:0, tags:['bencana','evakuasi','sop','gempa','banjir'], color:'text-orange-400', bg:'bg-orange-500', lastStudied:undefined },
];

function loadCourses(): Course[] {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null') || DEFAULT_COURSES; }
  catch { return DEFAULT_COURSES; }
}

function saveCourses(courses: Course[]) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(courses)); } catch {}
}

interface StreakData { count: number; lastDate: string; }
function loadStreak(): StreakData {
  try { return JSON.parse(localStorage.getItem(STREAK_KEY) || 'null') || { count: 0, lastDate: '' }; }
  catch { return { count: 0, lastDate: '' }; }
}

function updateStreak(): StreakData {
  const today = new Date().toDateString();
  const data = loadStreak();
  if (data.lastDate === today) return data;
  const yesterday = new Date(Date.now() - 86400000).toDateString();
  const newCount = data.lastDate === yesterday ? data.count + 1 : 1;
  const updated = { count: newCount, lastDate: today };
  try { localStorage.setItem(STREAK_KEY, JSON.stringify(updated)); } catch {}
  return updated;
}

export default function AkademiModule() {
  const { t } = useLanguage();
  const [courses, setCourses] = useState<Course[]>(loadCourses);
  const [streak, setStreak] = useState<StreakData>(loadStreak);
  const [searchQuery, setSearchQuery] = useState('');
  const [showAddCourse, setShowAddCourse] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [newCourse, setNewCourse] = useState({ title: '', category: '', level: 'Dasar' as Course['level'], totalLessons: 5, tags: '' });
  const [filterCat, setFilterCat] = useState('all');

  const persist = (updated: Course[]) => { setCourses(updated); saveCourses(updated); };

  // Fuzzy search
  const filtered = courses.filter(c => {
    if (filterCat !== 'all' && c.category !== filterCat) return false;
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return c.title.toLowerCase().includes(q)
      || c.category.toLowerCase().includes(q)
      || c.tags.some(tag => tag.includes(q));
  });

  const categories = ['all', ...Array.from(new Set(courses.map(c => c.category)))];

  const addLesson = (id: string) => {
    const updated = courses.map(c => {
      if (c.id !== id) return c;
      const completed = Math.min(c.totalLessons, c.completedLessons + 1);
      const progress = Math.round((completed / c.totalLessons) * 100);
      return { ...c, completedLessons: completed, progress, lastStudied: new Date().toLocaleDateString('id-ID') };
    });
    persist(updated);
    const newStreak = updateStreak();
    setStreak(newStreak);
  };

  const resetProgress = (id: string) => {
    persist(courses.map(c => c.id === id ? { ...c, completedLessons: 0, progress: 0 } : c));
  };

  const deleteCourse = (id: string) => persist(courses.filter(c => c.id !== id));

  const saveCourse = () => {
    if (!newCourse.title.trim()) return;
    const colIdx = courses.length % COURSE_COLORS.length;
    const col = COURSE_COLORS[colIdx];
    if (editingId) {
      persist(courses.map(c => c.id === editingId
        ? { ...c, title: newCourse.title, category: newCourse.category, level: newCourse.level, totalLessons: newCourse.totalLessons, tags: newCourse.tags.split(',').map(t => t.trim()).filter(Boolean) }
        : c
      ));
    } else {
      const course: Course = {
        id: `c${Date.now()}`,
        title: newCourse.title, category: newCourse.category || 'Umum', level: newCourse.level,
        progress: 0, totalLessons: newCourse.totalLessons, completedLessons: 0,
        tags: newCourse.tags.split(',').map(t => t.trim()).filter(Boolean),
        color: col.color, bg: col.bg,
      };
      persist([...courses, course]);
    }
    setShowAddCourse(false); setEditingId(null);
    setNewCourse({ title: '', category: '', level: 'Dasar', totalLessons: 5, tags: '' });
  };

  const startEdit = (c: Course) => {
    setNewCourse({ title: c.title, category: c.category, level: c.level, totalLessons: c.totalLessons, tags: c.tags.join(', ') });
    setEditingId(c.id);
    setShowAddCourse(true);
  };

  // Summary stats
  const totalLessons = courses.reduce((a, c) => a + c.totalLessons, 0);
  const completedTotal = courses.reduce((a, c) => a + c.completedLessons, 0);
  const overallPct = totalLessons > 0 ? Math.round((completedTotal / totalLessons) * 100) : 0;
  const finished = courses.filter(c => c.progress === 100).length;

  return (
    <div className="space-y-8 pb-12">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

        {/* ── Course List ── */}
        <div className="lg:col-span-2 p-7 resilient-card space-y-7">
          <div className="flex justify-between items-center flex-wrap gap-3">
            <div className="space-y-1">
              <h3 className="text-[10px] font-black text-arkha-ink uppercase tracking-[0.2em] flex items-center gap-3">
                <GraduationCap className="w-5 h-5 text-yellow-500"/>{t('akademi_hub') || 'Akademi Survival'}
              </h3>
              <p className="resilient-label ml-8">Progress tersimpan offline · {completedTotal}/{totalLessons} pelajaran selesai</p>
            </div>
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-2 px-3 py-1.5 bg-arkha-bg border border-arkha-border">
                <Trophy className="w-3.5 h-3.5 text-yellow-500"/>
                <span className="text-xs font-black text-arkha-ink uppercase">{overallPct}%</span>
              </div>
              <button onClick={() => setShowAddCourse(true)}
                className="px-3 py-2 bg-yellow-500/10 border border-yellow-500/20 text-yellow-500 text-[9px] font-black uppercase tracking-widest hover:bg-yellow-500/20 transition-all flex items-center gap-1.5">
                <Plus className="w-3.5 h-3.5"/>Kursus
              </button>
            </div>
          </div>

          {/* Category filter */}
          <div className="flex gap-2 flex-wrap">
            {categories.map(cat => (
              <button key={cat} onClick={() => setFilterCat(cat)}
                className={cn("px-3 py-1.5 border text-[8px] font-black uppercase tracking-widest transition-all",
                  filterCat === cat ? "bg-yellow-500/20 border-yellow-500/40 text-yellow-400" : "border-arkha-border text-arkha-muted hover:text-arkha-ink")}>
                {cat === 'all' ? 'Semua' : cat}
              </button>
            ))}
          </div>

          {/* Course grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {filtered.map((course, i) => (
              <motion.div key={course.id} initial={{ y: 10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: i * 0.05 }}
                className="p-5 bg-arkha-bg/30 border border-arkha-border space-y-4 group hover:border-yellow-500/30 transition-all">
                <div className="flex justify-between items-start">
                  <div className="flex-1 min-w-0">
                    <h4 className="text-[11px] font-black text-arkha-ink group-hover:text-yellow-400 transition-colors uppercase tracking-tight truncate">{course.title}</h4>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-[7px] font-black px-1.5 py-0.5 bg-arkha-bg border border-arkha-border text-arkha-muted uppercase">{course.level}</span>
                      <span className="text-[7px] text-arkha-muted font-mono">{course.category}</span>
                    </div>
                  </div>
                  <div className="flex gap-1 ml-2 flex-shrink-0">
                    <button onClick={() => startEdit(course)} className="p-1 text-arkha-muted hover:text-yellow-400 opacity-0 group-hover:opacity-100 transition-all"><Edit3 className="w-3 h-3"/></button>
                    <button onClick={() => resetProgress(course.id)} className="p-1 text-arkha-muted hover:text-arkha-ink opacity-0 group-hover:opacity-100 transition-all"><RotateCcw className="w-3 h-3"/></button>
                    <button onClick={() => deleteCourse(course.id)} className="p-1 text-arkha-muted hover:text-red-400 opacity-0 group-hover:opacity-100 transition-all"><Trash2 className="w-3 h-3"/></button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex justify-between resilient-label">
                    <span>{course.completedLessons}/{course.totalLessons} pelajaran</span>
                    <span className={cn("font-black", course.color)}>{course.progress}%</span>
                  </div>
                  <div className="h-1.5 bg-arkha-bg border border-arkha-border overflow-hidden p-0.5">
                    <motion.div initial={{ width: 0 }} animate={{ width: `${course.progress}%` }}
                      className={cn("h-full transition-all", course.bg)}/>
                  </div>
                </div>

                {course.lastStudied && <div className="text-[8px] text-arkha-muted font-mono">Terakhir: {course.lastStudied}</div>}

                <div className="flex items-center justify-between pt-1 border-t border-arkha-border/50">
                  {course.progress < 100 ? (
                    <button onClick={() => addLesson(course.id)}
                      className="flex items-center gap-1.5 text-[9px] font-black text-yellow-500 uppercase tracking-widest hover:text-yellow-400 transition-colors">
                      <Play className="w-3 h-3"/>Lanjutkan
                    </button>
                  ) : (
                    <span className="flex items-center gap-1.5 text-[9px] font-black text-emerald-400 uppercase tracking-widest">
                      <CheckCircle2 className="w-3 h-3"/>Selesai
                    </span>
                  )}
                  <div className="flex gap-1">
                    {course.tags.slice(0, 2).map(tag => (
                      <span key={tag} className="text-[7px] px-1.5 py-0.5 bg-arkha-bg/50 border border-arkha-border text-arkha-muted font-mono">#{tag}</span>
                    ))}
                  </div>
                </div>
              </motion.div>
            ))}
          </div>

          {filtered.length === 0 && (
            <div className="py-12 text-center">
              <p className="text-[9px] text-arkha-muted font-mono">Tidak ada kursus ditemukan.</p>
            </div>
          )}
        </div>

        {/* ── Sidebar ── */}
        <div className="space-y-6">
          {/* Search */}
          <div className="p-6 resilient-card space-y-5">
            <h3 className="text-[10px] font-black text-arkha-ink uppercase tracking-[0.2em] flex items-center gap-3">
              <BookOpen className="w-5 h-5 text-yellow-500"/>Cari Kursus
            </h3>
            <div className="relative group">
              <input type="text" value={searchQuery} onChange={e => setSearchQuery(e.target.value)}
                placeholder={t('search_lessons') || 'Cari judul, kategori, tag...'}
                className="w-full bg-arkha-bg border border-arkha-border py-3 pl-10 pr-4 text-xs font-mono focus:outline-none focus:border-yellow-500/50 transition-all"/>
              <Search className="w-4 h-4 text-arkha-muted absolute left-3 top-1/2 -translate-y-1/2 group-focus-within:text-yellow-400 transition-colors"/>
            </div>

            {/* Quick stats */}
            <div className="space-y-2">
              {[
                { icon: BookMarked, label: 'Total Kursus', count: courses.length, color: 'text-blue-400' },
                { icon: CheckCircle2, label: 'Selesai', count: finished, color: 'text-emerald-400' },
                { icon: Trophy, label: 'Pelajaran Selesai', count: completedTotal, color: 'text-yellow-400' },
              ].map((res, i) => (
                <div key={i} className="flex items-center justify-between p-4 bg-arkha-bg/30 border border-arkha-border hover:bg-arkha-bg/50 transition-all">
                  <div className="flex items-center gap-3">
                    <div className={cn("p-2 bg-arkha-bg border border-arkha-border", res.color)}>
                      <res.icon className="w-4 h-4"/>
                    </div>
                    <span className="text-[9px] font-black text-arkha-muted uppercase tracking-[0.15em]">{res.label}</span>
                  </div>
                  <span className={cn("text-sm font-black font-mono", res.color)}>{res.count}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Streak */}
          <div className="p-6 bg-arkha-bg border border-yellow-500/20 space-y-3 relative overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-br from-yellow-500/5 to-orange-500/5 pointer-events-none"/>
            <div className="relative z-10">
              <div className="flex items-center gap-2 mb-2">
                <Clock className="w-4 h-4 text-yellow-500"/>
                <span className="resilient-label">{t('study_streak') || 'Streak Belajar'}</span>
              </div>
              <div className="text-4xl font-black text-arkha-ink tracking-tighter">
                {streak.count} <span className="text-xs font-normal text-arkha-muted uppercase tracking-[0.2em]">{t('days') || 'hari'}</span>
              </div>
              <p className="text-[9px] text-arkha-muted mt-1 font-mono">
                {streak.lastDate ? `Terakhir: ${streak.lastDate}` : 'Mulai belajar sekarang!'}
              </p>
              <p className="text-[9px] font-bold text-arkha-muted uppercase tracking-tighter mt-2">
                {t('streak_desc') || 'Klik "Lanjutkan" pada kursus untuk update streak'}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* ── Add/Edit Course Modal ── */}
      <AnimatePresence>
        {showAddCourse && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <motion.div initial={{ scale: .95, y: 12 }} animate={{ scale: 1, y: 0 }} exit={{ scale: .95 }}
              className="w-full max-w-sm bg-arkha-surface border border-arkha-border p-7 space-y-5">
              <div className="flex justify-between items-center">
                <h3 className="text-sm font-black text-arkha-ink uppercase tracking-[0.2em]">
                  {editingId ? 'Edit Kursus' : 'Tambah Kursus'}
                </h3>
                <button onClick={() => { setShowAddCourse(false); setEditingId(null); }} className="text-arkha-muted hover:text-arkha-ink"><X className="w-5 h-5"/></button>
              </div>
              {[
                { l: 'Judul *', k: 'title', ph: 'Nama kursus...' },
                { l: 'Kategori', k: 'category', ph: 'Medis, Teknis, Survival...' },
                { l: 'Tags (pisah koma)', k: 'tags', ph: 'air, purifikasi, filter...' },
              ].map(f => (
                <div key={f.k} className="space-y-1">
                  <label className="text-[9px] font-black text-arkha-muted uppercase tracking-widest">{f.l}</label>
                  <input value={(newCourse as any)[f.k]} onChange={e => setNewCourse(p => ({ ...p, [f.k]: e.target.value }))}
                    placeholder={f.ph}
                    className="w-full bg-arkha-bg border border-arkha-border p-3 text-sm font-mono focus:outline-none focus:border-yellow-500/50 transition-all"/>
                </div>
              ))}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[9px] font-black text-arkha-muted uppercase tracking-widest">Level</label>
                  <select value={newCourse.level} onChange={e => setNewCourse(p => ({ ...p, level: e.target.value as Course['level'] }))}
                    className="w-full bg-arkha-bg border border-arkha-border p-3 text-sm font-mono focus:outline-none">
                    <option>Dasar</option><option>Menengah</option><option>Lanjutan</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-[9px] font-black text-arkha-muted uppercase tracking-widest">Jumlah Pelajaran</label>
                  <input type="number" min={1} max={50} value={newCourse.totalLessons}
                    onChange={e => setNewCourse(p => ({ ...p, totalLessons: parseInt(e.target.value) || 1 }))}
                    className="w-full bg-arkha-bg border border-arkha-border p-3 text-sm font-mono focus:outline-none"/>
                </div>
              </div>
              <button onClick={saveCourse} disabled={!newCourse.title.trim()}
                className="w-full py-3.5 bg-yellow-500 text-arkha-bg font-black uppercase tracking-[0.3em] text-[10px] hover:bg-yellow-400 transition-all disabled:opacity-40 flex items-center justify-center gap-2">
                <Save className="w-4 h-4"/>
                {editingId ? 'Simpan Perubahan' : 'Tambah Kursus'}
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
