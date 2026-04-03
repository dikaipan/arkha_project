/**
 * MedisModule — ARKHA Medical Intelligence
 * Upgraded: AI triase via Anthropic API + medical reference library
 */
import React, { useState } from 'react';
import { Activity, Search, Loader2, Brain, AlertTriangle, Heart, BookOpen } from 'lucide-react';
import { cn } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';
import { useLanguage } from '../context/LanguageContext';

const MEDIS_SYSTEM = `You are ARKHA-MEDIS, an emergency medical triage AI for off-grid and crisis situations.

Given patient symptoms, provide a structured response:
1. **Triage Level**: [GREEN] Minimal / [YELLOW] Delayed / [RED] Immediate / [BLACK] Expectant
2. **Kemungkinan Kondisi**: 2-3 kondisi paling mungkin
3. **Tindakan Segera**: Langkah pertolongan pertama (bernomor, praktis)
4. **Tanda Bahaya**: Kapan harus eskalasi
5. **Kebutuhan Sumber Daya**: Alat dan keahlian yang dibutuhkan

PENTING: Selalu ingatkan bahwa ini hanya panduan darurat, bukan pengganti tenaga medis profesional.
Gunakan bahasa yang jelas dan mudah dipahami. Respond in Bahasa Indonesia.`;

interface TriaseResult { level: 'GREEN' | 'YELLOW' | 'RED' | 'BLACK' | null; content: string; }

const QUICK_REFS = [
  { title: 'CPR Dewasa', level: 'RED', desc: '30 kompresi dada : 2 napas buatan', detail: '5-6cm dalam, 100-120×/menit' },
  { title: 'Tourniquet', level: 'RED', desc: 'Perdarahan masif pada ekstremitas', detail: '5-7cm di atas luka, catat waktu' },
  { title: 'Recovery Position', level: 'YELLOW', desc: 'Tidak sadar namun bernapas', detail: 'Miringkan, jaga jalan napas' },
  { title: 'Syok Hipovolemik', level: 'RED', desc: 'Pucat, lemas, keringat dingin', detail: 'Baringkan, angkat kaki 30cm' },
  { title: 'Luka Bakar', level: 'YELLOW', desc: 'Siram air mengalir 10-20 menit', detail: 'Jangan gunakan es atau pasta gigi' },
  { title: 'Patah Tulang', level: 'YELLOW', desc: 'Imobilisasi dengan bidai darurat', detail: 'Dua sendi di atas & bawah fraktur' },
];

const LEVEL_CFG = {
  GREEN:  { bg: 'bg-emerald-500/10', border: 'border-emerald-500/30', text: 'text-emerald-400', label: 'HIJAU — Minimal' },
  YELLOW: { bg: 'bg-yellow-500/10',  border: 'border-yellow-500/30',  text: 'text-yellow-400',  label: 'KUNING — Tertunda' },
  RED:    { bg: 'bg-red-500/10',     border: 'border-red-500/30',     text: 'text-red-400',     label: 'MERAH — Segera' },
  BLACK:  { bg: 'bg-zinc-800/50',    border: 'border-zinc-600/30',    text: 'text-zinc-400',    label: 'HITAM — Harapan Tipis' },
};

export default function MedisModule() {
  const { t } = useLanguage();
  const [age, setAge] = useState('');
  const [symptoms, setSymptoms] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [result, setResult] = useState<TriaseResult>({ level: null, content: '' });
  const [streamingContent, setStreamingContent] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  const runTriase = async () => {
    if (!symptoms.trim()) return;
    setIsAnalyzing(true);
    setResult({ level: null, content: '' });
    setStreamingContent('');

    const prompt = `${age ? `Pasien: Usia ${age} tahun\n` : ''}Gejala: ${symptoms}`;

    try {
      const response = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' },
        body: JSON.stringify({
          model: 'claude-sonnet-4-20250514', max_tokens: 1000,
          system: MEDIS_SYSTEM, stream: true,
          messages: [{ role: 'user', content: prompt }]
        })
      });

      if (!response.ok) throw new Error(`API ${response.status}`);
      const reader = response.body?.getReader();
      const decoder = new TextDecoder();
      let full = '';

      if (reader) {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          for (const line of decoder.decode(value, { stream: true }).split('\n')) {
            if (!line.startsWith('data: ')) continue;
            try {
              const p = JSON.parse(line.slice(6));
              if (p.type === 'content_block_delta' && p.delta?.type === 'text_delta') {
                full += p.delta.text;
                setStreamingContent(full);
              }
            } catch { /* skip */ }
          }
        }
      }

      let level: TriaseResult['level'] = null;
      if (full.includes('[RED]') || full.includes('MERAH')) level = 'RED';
      else if (full.includes('[YELLOW]') || full.includes('KUNING')) level = 'YELLOW';
      else if (full.includes('[GREEN]') || full.includes('HIJAU')) level = 'GREEN';
      else if (full.includes('[BLACK]') || full.includes('HITAM')) level = 'BLACK';

      setStreamingContent('');
      setResult({ level, content: full });
    } catch (err) {
      setStreamingContent('');
      setResult({ level: 'YELLOW', content: `[ERROR] Tidak dapat terhubung ke ARKHA-MEDIS AI.\n\nGunakan protokol triase manual:\n1. Airway — Bebaskan jalan napas\n2. Breathing — Periksa pernapasan\n3. Circulation — Kontrol perdarahan` });
    } finally {
      setIsAnalyzing(false);
    }
  };

  const filtered = QUICK_REFS.filter(r =>
    r.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    r.desc.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-8 pb-12">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* AI Triase */}
        <div className="lg:col-span-2 p-8 resilient-card space-y-8">
          <div className="space-y-1">
            <h3 className="text-[10px] font-black text-arkha-ink uppercase tracking-[0.2em] flex items-center gap-3">
              <Brain className="w-5 h-5 text-rose-400" />Triase AI — Analisis Gejala
            </h3>
            <p className="resilient-label ml-8">Powered by Claude Sonnet · Khusus situasi darurat</p>
          </div>

          <div className="space-y-4">
            <input type="number" value={age} onChange={e => setAge(e.target.value)}
              className="w-40 bg-arkha-bg border border-arkha-border p-4 text-sm font-mono focus:outline-none focus:border-rose-500/50 transition-all"
              placeholder="Usia (tahun)" />
            <textarea value={symptoms} onChange={e => setSymptoms(e.target.value)}
              className="w-full bg-arkha-bg border border-arkha-border p-5 text-sm font-mono h-36 focus:outline-none focus:border-rose-500/50 transition-all resize-none"
              placeholder="Deskripsikan gejala: lokasi nyeri, durasi, intensitas, gejala penyerta, riwayat singkat..." />
            <button onClick={runTriase} disabled={isAnalyzing || !symptoms.trim()}
              className="w-full py-4 bg-rose-500 text-white font-black uppercase tracking-[0.3em] text-[10px] hover:bg-rose-400 transition-all flex items-center justify-center gap-2 disabled:opacity-40">
              {isAnalyzing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Brain className="w-4 h-4" />}
              {isAnalyzing ? 'Menganalisis...' : 'Analisis Triase AI'}
            </button>
          </div>

          {/* Result */}
          <AnimatePresence>
            {(streamingContent || result.content) && (
              <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                className={cn("p-6 border space-y-4",
                  result.level ? LEVEL_CFG[result.level].bg + ' ' + LEVEL_CFG[result.level].border : "bg-arkha-bg/30 border-arkha-border")}>
                {result.level && (
                  <div className={cn("text-[9px] font-black uppercase tracking-widest px-3 py-1.5 border inline-flex items-center gap-2",
                    LEVEL_CFG[result.level].text, LEVEL_CFG[result.level].border,
                    LEVEL_CFG[result.level].bg.replace('bg-', 'bg-').replace('/10', '/20'))}>
                    <AlertTriangle className="w-3 h-3" />
                    TRIAGE: {LEVEL_CFG[result.level].label}
                  </div>
                )}
                <div className="text-sm text-arkha-ink font-mono leading-relaxed whitespace-pre-wrap">
                  {streamingContent || result.content}
                  {isAnalyzing && streamingContent && <span className="inline-block w-1.5 h-4 bg-rose-400 ml-1 animate-pulse" />}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Quick Reference */}
        <div className="space-y-8">
          <div className="p-8 resilient-card space-y-6">
            <div className="flex items-center gap-3">
              <BookOpen className="w-5 h-5 text-rose-400" />
              <h3 className="text-[10px] font-black text-arkha-ink uppercase tracking-[0.2em]">Referensi Cepat</h3>
            </div>
            <div className="relative">
              <Search className="w-4 h-4 text-arkha-muted absolute left-4 top-1/2 -translate-y-1/2" />
              <input type="text" value={searchQuery} onChange={e => setSearchQuery(e.target.value)}
                placeholder={t('search_medis_library') || 'Cari prosedur...'}
                className="w-full bg-arkha-bg border border-arkha-border py-3 pl-11 pr-4 text-xs font-mono focus:outline-none focus:border-rose-500/50 transition-all" />
            </div>
            <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
              {filtered.map((ref, i) => (
                <motion.div key={i} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.05 }}
                  className={cn("p-5 border space-y-2 cursor-pointer group hover:bg-arkha-bg/50 transition-all",
                    ref.level === 'RED' ? "border-red-500/20 hover:border-red-500/40" : "border-yellow-500/20 hover:border-yellow-500/40")}>
                  <div className="flex items-start justify-between gap-2">
                    <h4 className="text-[11px] font-black text-arkha-ink uppercase tracking-tight">{ref.title}</h4>
                    <span className={cn("text-[7px] font-black px-1.5 py-0.5 border flex-shrink-0",
                      ref.level === 'RED' ? "text-red-400 border-red-500/30 bg-red-500/10" : "text-yellow-400 border-yellow-500/30 bg-yellow-500/10")}>
                      {ref.level}
                    </span>
                  </div>
                  <p className="text-[10px] text-arkha-muted leading-relaxed">{ref.desc}</p>
                  <p className="text-[9px] text-arkha-muted/60 font-mono">{ref.detail}</p>
                </motion.div>
              ))}
            </div>
          </div>

          <div className="p-6 bg-red-500/5 border border-red-500/20 space-y-3">
            <div className="flex items-center gap-2">
              <Heart className="w-4 h-4 text-red-400" />
              <span className="text-[9px] font-black text-red-400 uppercase tracking-widest">Disclaimer</span>
            </div>
            <p className="text-[9px] font-bold text-arkha-muted leading-relaxed uppercase tracking-tighter">
              ARKHA-MEDIS adalah alat bantu darurat. Selalu cari tenaga medis profesional bila tersedia.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
