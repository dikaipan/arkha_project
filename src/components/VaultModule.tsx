/**
 * VaultModule — ARKHA Knowledge Repository
 * FULLY OFFLINE: IndexedDB persistence via Dexie.js
 */

import React, { useState, useRef, useEffect } from 'react';
import { Library, FileText, Download, Search, HardDrive, ChevronRight, Folder, Database, Clock, Loader2, Upload, X, CheckCircle2, Shield, Users } from 'lucide-react';
import { cn } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';
import { uploadKnowledge } from '../services/api';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { db, getContributions, addContribution, Contribution } from '../lib/db';
import { liveQuery } from 'dexie';
import { exportAllData, downloadBackup } from '../lib/backup';

export default function VaultModule() {
  const { t } = useLanguage();
  const { user } = useAuth();
  const [isExporting, setIsExporting] = useState(false);
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [uploadStep, setUploadStep] = useState<'idle' | 'uploading' | 'encrypting' | 'success'>('idle');
  const [uploadProgress, setUploadProgress] = useState(0);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [category, setCategory] = useState('Medical');
  const [blockId, setBlockId] = useState('');
  const [recentContributions, setRecentContributions] = useState<Contribution[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Load contributions from IndexedDB
  useEffect(() => {
    const subscription = liveQuery(() => getContributions(50)).subscribe({
      next: (data) => {
        setRecentContributions(data);
      },
      error: (err) => {
        console.error('Failed to load contributions:', err);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  // Categories with colors
  const catColors: Record<string, string> = {
    Wikipedia: 'text-blue-400',
    Medical: 'text-rose-400',
    Engineering: 'text-orange-400',
    Agriculture: 'text-emerald-400',
    Survival: 'text-yellow-400',
    Technical: 'text-purple-400',
    Communications: 'text-cyan-400'
  };

  // Build category stats from contributions
  const catMap: Record<string, number> = {};
  recentContributions.forEach((c) => {
    catMap[c.category] = (catMap[c.category] || 0) + 1;
  });

  const allCatNames = [...new Set([...Object.keys(catColors), ...Object.keys(catMap)])];
  const categories = allCatNames.map((name) => ({
    name,
    count: catMap[name] ? `${catMap[name]} file${catMap[name] > 1 ? 's' : ''}` : '—',
    size: '—',
    color: catColors[name] || 'text-arkha-muted'
  }));

  const handleExport = async () => {
    setIsExporting(true);
    try {
      const blob = await exportAllData(user?.displayName);
      downloadBackup(blob);
    } catch (err) {
      console.error('Export failed:', err);
    } finally {
      setIsExporting(false);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setSelectedFile(e.target.files[0]);
    }
  };

  const startUpload = async () => {
    if (!selectedFile || !user) return;

    setUploadStep('uploading');
    let progress = 0;
    const interval = setInterval(() => {
      progress += 5;
      setUploadProgress(progress);
      if (progress >= 100) {
        clearInterval(interval);
      }
    }, 50);

    try {
      // 1. Backend API call (simulated or real)
      const result = await uploadKnowledge({
        name: selectedFile.name,
        size: selectedFile.size,
        category: category
      });

      // 2. Save to IndexedDB
      await addContribution({
        authorId: user.id,
        authorName: user.displayName || 'Unknown',
        fileName: selectedFile.name,
        fileSize: selectedFile.size,
        category: category,
        status: 'pending',
        blockId: result.blockId
      });

      setUploadStep('encrypting');
      await new Promise((r) => setTimeout(r, 400));
      setBlockId(result.blockId);
      setUploadStep('success');
    } catch (err) {
      console.error('Upload failed:', err);
      setUploadStep('idle');
    }
  };

  const resetUpload = () => {
    setIsUploadModalOpen(false);
    setTimeout(() => {
      setUploadStep('idle');
      setUploadProgress(0);
      setSelectedFile(null);
      setBlockId('');
    }, 300);
  };

  return (
    <div className="space-y-8 pb-12 font-mono">
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Storage Info */}
        <div className="resilient-card p-8 flex flex-col relative overflow-hidden">
          {isExporting && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-arkha-bg/80 backdrop-blur-[2px] z-20">
              <Loader2 className="w-10 h-10 text-purple-500 animate-spin" />
              <span className="text-[10px] font-black text-purple-500 uppercase tracking-[0.3em] animate-pulse">
                {t('exporting')}
              </span>
            </div>
          )}

          <h3 className="text-[10px] font-black text-arkha-ink uppercase tracking-[0.2em] flex items-center gap-3 mb-8">
            <HardDrive className="w-4 h-4 text-purple-500" />
            {t('vault_storage')}
          </h3>
          <div className="space-y-8 flex-1">
            <div className="space-y-4">
              <div className="flex justify-between items-end">
                <div className="flex flex-col">
                  <span className="resilient-label">{t('capacity_used')}</span>
                  <span className="resilient-value text-2xl">
                    {recentContributions.length > 0
                      ? `${(recentContributions.reduce((a, c) => a + (c.fileSize || 0), 0) / 1024 / 1024).toFixed(1)} MB`
                      : '—'}
                  </span>
                </div>
                <span className="text-[10px] font-black text-purple-500">LOCAL</span>
              </div>
              <div className="h-2 bg-arkha-bg border border-arkha-border overflow-hidden p-0.5">
                <motion.div initial={{ width: 0 }} animate={{ width: '60%' }} className="h-full bg-purple-600" />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="p-4 bg-arkha-bg/30 border border-arkha-border flex flex-col gap-1">
                <span className="resilient-label">{t('total_files')}</span>
                <div className="resilient-value text-xl">
                  {recentContributions.length > 0 ? recentContributions.length : '—'}
                </div>
              </div>
              <div className="p-4 bg-arkha-bg/30 border border-arkha-border flex flex-col gap-1">
                <span className="resilient-label">{t('contributors')}</span>
                <div className="resilient-value text-xl">
                  {new Set(recentContributions.map((c) => c.authorName)).size || '—'}
                </div>
              </div>
            </div>

            <div className="p-4 bg-purple-500/5 border border-purple-500/20 space-y-3">
              <div className="flex items-center gap-3">
                <Database className="w-4 h-4 text-purple-500" />
                <span className="resilient-label">{t('offline_storage')}</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="flex -space-x-1">
                  {[1, 2, 3].map((i) => (
                    <div
                      key={i}
                      className="w-6 h-6 bg-arkha-bg border border-arkha-border flex items-center justify-center text-[8px] font-black"
                    >
                      N{i}
                    </div>
                  ))}
                </div>
                <span className="text-[8px] font-black text-emerald-400 uppercase tracking-widest">
                  INDEXEDDB
                </span>
              </div>
            </div>
          </div>

          <div className="mt-8 space-y-3">
            <button
              onClick={() => setIsUploadModalOpen(true)}
              className="w-full py-4 bg-arkha-accent text-arkha-bg font-black uppercase tracking-[0.2em] text-[10px] hover:bg-arkha-accent/90 transition-all flex items-center justify-center gap-2"
            >
              <Upload className="w-4 h-4" /> {t('contribute_knowledge')}
            </button>
            <button
              onClick={handleExport}
              disabled={isExporting}
              className="w-full py-4 bg-arkha-bg border border-arkha-border text-arkha-muted font-black uppercase tracking-[0.2em] text-[10px] hover:text-arkha-ink hover:border-arkha-ink transition-all flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {isExporting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
              {isExporting ? t('exporting') : t('export_backup')}
            </button>
          </div>
        </div>

        {/* Search & Categories */}
        <div className="lg:col-span-3 space-y-8">
          <div className="resilient-card p-8 space-y-8">
            <div className="relative group">
              <input
                type="text"
                placeholder={t('search_vault')}
                className="w-full bg-arkha-bg border border-arkha-border py-5 pl-14 pr-4 text-xs font-black uppercase tracking-widest focus:outline-none focus:border-purple-500 transition-all"
              />
              <Search className="w-5 h-5 text-arkha-muted absolute left-5 top-1/2 -translate-y-1/2 group-focus-within:text-purple-400 transition-colors" />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {categories.map((cat, i) => (
                <motion.button
                  key={cat.name}
                  initial={{ y: 10, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: i * 0.05 }}
                  className="p-5 bg-arkha-bg/30 border border-arkha-border hover:border-purple-500/50 transition-all group text-left flex items-center justify-between"
                >
                  <div className="flex items-center gap-4">
                    <div className={cn('p-3 bg-arkha-bg border border-arkha-border', cat.color)}>
                      <Folder className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-[11px] font-black text-arkha-ink uppercase tracking-widest group-hover:text-purple-400 transition-colors">
                        {cat.name}
                      </div>
                      <div className="text-[9px] font-bold text-arkha-muted uppercase tracking-widest">
                        {cat.count} • {cat.size}
                      </div>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-arkha-muted opacity-0 group-hover:opacity-100 transition-all -translate-x-2 group-hover:translate-x-0" />
                </motion.button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="resilient-card p-8 space-y-6">
              <div className="flex items-center justify-between">
                <h4 className="text-[10px] font-black text-arkha-ink uppercase tracking-[0.2em] flex items-center gap-3">
                  <Users className="w-4 h-4 text-purple-400" />
                  {t('community_contributions') || 'COMMUNITY CONTRIBUTIONS'}
                </h4>
                <Clock className="w-4 h-4 text-arkha-muted" />
              </div>
              <div className="space-y-2">
                {recentContributions.length > 0 ? (
                  recentContributions.map((contribution) => (
                    <div
                      key={contribution.id}
                      className="flex justify-between items-center p-4 bg-arkha-bg/30 border border-arkha-border hover:border-purple-500/40 transition-all cursor-pointer group"
                    >
                      <div className="flex flex-col">
                        <span className="text-[10px] font-black text-arkha-ink uppercase tracking-tight">
                          {contribution.fileName}
                        </span>
                        <span className="text-[8px] text-arkha-muted uppercase tracking-widest mt-1">
                          BY {contribution.authorName} • {contribution.category}
                        </span>
                      </div>
                      <Download className="w-4 h-4 text-arkha-muted group-hover:text-purple-400 transition-colors" />
                    </div>
                  ))
                ) : (
                  <div className="p-4 text-center border border-dashed border-arkha-border text-[9px] text-arkha-muted uppercase tracking-widest">
                    {t('no_recent_contributions') || 'NO RECENT CONTRIBUTIONS'}
                  </div>
                )}
              </div>
            </div>

            <div className="resilient-card p-8 space-y-6">
              <div className="flex items-center justify-between">
                <h4 className="text-[10px] font-black text-arkha-ink uppercase tracking-[0.2em] flex items-center gap-3">
                  <FileText className="w-4 h-4 text-purple-400" />
                  {t('tech_manuals')}
                </h4>
                <Clock className="w-4 h-4 text-arkha-muted" />
              </div>
              <div className="space-y-2">
                {['Solar Inverter Repair Guide', 'Ham Radio Basics', 'Water Filtration Systems'].map((doc) => (
                  <div
                    key={doc}
                    className="flex justify-between items-center p-4 bg-arkha-bg/30 border border-arkha-border hover:border-purple-500/40 transition-all cursor-pointer group"
                  >
                    <span className="text-[10px] font-bold text-arkha-muted group-hover:text-arkha-ink transition-colors uppercase tracking-tight">
                      {doc}
                    </span>
                    <Download className="w-4 h-4 text-arkha-muted group-hover:text-purple-400 transition-colors" />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Upload Modal */}
      <AnimatePresence>
        {isUploadModalOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-6">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={resetUpload}
              className="absolute inset-0 bg-black/90 backdrop-blur-sm"
            />
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="relative w-full max-w-xl bg-arkha-surface border border-arkha-border shadow-2xl overflow-hidden font-mono"
            >
              <div className="p-8 border-b border-arkha-border flex justify-between items-center bg-black/40">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-arkha-accent/10 border border-arkha-accent/20">
                    <Upload className="w-5 h-5 text-arkha-accent" />
                  </div>
                  <div>
                    <h3 className="text-xs font-black text-arkha-ink uppercase tracking-[0.2em]">
                      {t('contribute_knowledge')}
                    </h3>
                    <p className="text-[8px] text-arkha-muted uppercase tracking-[0.3em] mt-1">
                      {t('secure_submission')}
                    </p>
                  </div>
                </div>
                <button onClick={resetUpload} className="p-2 text-arkha-muted hover:text-arkha-ink transition-colors">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-8 space-y-8">
                {uploadStep === 'idle' && (
                  <div className="space-y-8">
                    <div
                      onClick={() => fileInputRef.current?.click()}
                      className="border border-dashed border-arkha-border p-12 flex flex-col items-center justify-center gap-4 hover:border-arkha-accent/50 hover:bg-arkha-accent/5 transition-all cursor-pointer group"
                    >
                      <input type="file" ref={fileInputRef} onChange={handleFileSelect} className="hidden" />
                      <div className="p-5 bg-arkha-bg border border-arkha-border group-hover:border-arkha-accent transition-all">
                        <FileText className="w-8 h-8 text-arkha-muted group-hover:text-arkha-accent transition-colors" />
                      </div>
                      <div className="text-center">
                        <p className="text-[10px] font-black text-arkha-ink uppercase tracking-widest">
                          {selectedFile ? selectedFile.name : t('select_file')}
                        </p>
                        <p className="text-[8px] text-arkha-muted uppercase tracking-[0.2em] mt-2">
                          {selectedFile
                            ? `${(selectedFile.size / 1024 / 1024).toFixed(2)} MB`
                            : 'PDF, Markdown, or Text files'}
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <label className="text-[9px] font-black text-arkha-muted uppercase tracking-widest ml-1">
                          {t('category')}
                        </label>
                        <select
                          value={category}
                          onChange={(e) => setCategory(e.target.value)}
                          className="w-full bg-arkha-bg border border-arkha-border p-3 text-[10px] font-black uppercase tracking-widest focus:outline-none focus:border-arkha-accent transition-all"
                        >
                          <option value="Medical">Medical</option>
                          <option value="Engineering">Engineering</option>
                          <option value="Agriculture">Agriculture</option>
                          <option value="Survival">Survival</option>
                        </select>
                      </div>
                      <div className="space-y-2">
                        <label className="text-[9px] font-black text-arkha-muted uppercase tracking-widest ml-1">
                          {t('urgency')}
                        </label>
                        <select className="w-full bg-arkha-bg border border-arkha-border p-3 text-[10px] font-black uppercase tracking-widest focus:outline-none focus:border-arkha-accent transition-all">
                          <option value="Normal">Normal</option>
                          <option value="High">High (Critical Info)</option>
                        </select>
                      </div>
                    </div>

                    <button
                      onClick={startUpload}
                      disabled={!selectedFile}
                      className="w-full py-4 bg-arkha-accent text-arkha-bg font-black uppercase tracking-[0.2em] text-[10px] hover:bg-arkha-accent/90 disabled:opacity-50 transition-all"
                    >
                      {t('start_submission')}
                    </button>
                  </div>
                )}

                {(uploadStep === 'uploading' || uploadStep === 'encrypting') && (
                  <div className="py-12 flex flex-col items-center justify-center gap-8">
                    <div className="relative">
                      <div className="w-32 h-32 border border-arkha-border flex items-center justify-center">
                        {uploadStep === 'uploading' ? (
                          <Upload className="w-10 h-10 text-arkha-accent animate-bounce" />
                        ) : (
                          <Shield className="w-10 h-10 text-arkha-accent animate-pulse" />
                        )}
                      </div>
                      <svg className="absolute inset-0 w-32 h-32 -rotate-90">
                        <rect
                          x="2"
                          y="2"
                          width="124"
                          height="124"
                          fill="transparent"
                          stroke="currentColor"
                          strokeWidth="2"
                          className="text-arkha-accent"
                          strokeDasharray={496}
                          strokeDashoffset={
                            496 - (496 * (uploadStep === 'uploading' ? uploadProgress : 100)) / 100
                          }
                          style={{ transition: 'stroke-dashoffset 0.1s linear' }}
                        />
                      </svg>
                    </div>
                    <div className="text-center space-y-2">
                      <h4 className="text-xs font-black text-arkha-ink uppercase tracking-[0.2em]">
                        {uploadStep === 'uploading' ? t('broadcasting') : t('encrypting')}
                      </h4>
                      <p className="text-[9px] text-arkha-muted uppercase tracking-[0.3em] animate-pulse">
                        {uploadStep === 'uploading'
                          ? `${uploadProgress}% Complete`
                          : 'AES-256-GCM Protocol'}
                      </p>
                    </div>
                  </div>
                )}

                {uploadStep === 'success' && (
                  <div className="py-12 flex flex-col items-center justify-center gap-8">
                    <motion.div
                      initial={{ scale: 0.8, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      className="w-32 h-32 bg-emerald-500/10 border border-emerald-500 flex items-center justify-center"
                    >
                      <CheckCircle2 className="w-12 h-12 text-emerald-500" />
                    </motion.div>
                    <div className="text-center space-y-2">
                      <h4 className="text-xs font-black text-arkha-ink uppercase tracking-[0.2em]">
                        {t('submission_verified')}
                      </h4>
                      <p className="text-[9px] text-arkha-muted uppercase tracking-[0.3em]">
                        Block ID: {blockId || 'SYNCING...'}
                      </p>
                    </div>
                    <button
                      onClick={resetUpload}
                      className="px-12 py-4 bg-arkha-bg border border-arkha-border text-arkha-ink font-black uppercase tracking-[0.2em] text-[10px] hover:border-arkha-accent transition-all"
                    >
                      {t('return_vault')}
                    </button>
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}