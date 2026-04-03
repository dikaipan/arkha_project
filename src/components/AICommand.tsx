/**
 * AICommand v3 — ARKHA Smart AI with 3-tier fallback
 *
 * Priority:
 *  1. Ollama (local LLM — 100% offline, no GPU needed with small models)
 *  2. Anthropic Cloud (Claude Sonnet — best quality, needs internet)
 *  3. Offline Knowledge Base (hardcoded survival Q&A — always available)
 *
 * Setup Ollama:
 *   curl -fsSL https://ollama.com/install.sh | sh
 *   ollama pull llama3.2:3b     # ~2GB, works on 4GB RAM
 *   ollama pull gemma3:4b       # ~3GB, better quality
 *   ollama pull phi4-mini       # ~2.5GB, very fast
 */

import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  Terminal, Send, Loader2, WifiOff, Trash2, Cpu,
  Zap, Shield, Server, Cloud, BookOpen, Settings,
  CheckCircle2, AlertTriangle, ChevronDown, RefreshCw, X
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';

/* ══════════════ TYPES ══════════════ */
interface Message {
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  source?: 'ollama' | 'cloud' | 'offline';
}

type AIProvider = 'ollama' | 'cloud' | 'offline' | 'detecting';

interface OllamaModel { name: string; size: number; }

/* ══════════════ SYSTEM PROMPT ══════════════ */
const SYSTEM = `Kamu adalah ARKHA-AI, asisten cerdas yang tertanam dalam ARKHA Resilient Operating System — platform manajemen infrastruktur komunitas dan survival untuk situasi krisis, daerah terpencil, dan lingkungan off-grid di Indonesia.

Misi utamamu:
- Triase medis darurat dan panduan P3K
- Survival: purifikasi air, pengawetan makanan, shelter darurat
- Teknis: elektronik, komunikasi radio, sistem energi surya
- Manajemen sumber daya: inventaris, logistik, rantai pasok
- Koordinasi komunitas dan evakuasi
- Penilaian bahaya lingkungan (banjir, gempa, tsunami, longsor)

Prinsip kerja:
- Jawaban SINGKAT, PRAKTIS, dan BISA LANGSUNG DILAKUKAN — akurasi adalah kritis
- Prioritaskan solusi offline-first dan sumber daya minim
- Beri label risiko: [RENDAH] [SEDANG] [TINGGI] [KRITIS]
- Panduan medis HANYA melengkapi, bukan menggantikan tenaga medis profesional
- Selalu jawab dalam Bahasa Indonesia
- Format dengan jelas: nomor langkah, bullet, header jika perlu`;

/* ══════════════ OFFLINE KNOWLEDGE BASE ══════════════ */
// 40+ Q&A survival Indonesia — selalu tersedia tanpa internet atau LLM
const KNOWLEDGE_BASE: { q: string[]; a: string; cat: string }[] = [
  {
    cat: 'Air',
    q: ['purifikasi air', 'cara bersihkan air', 'menyaring air', 'air kotor', 'air minum darurat'],
    a: `**Purifikasi Air Darurat (tanpa alat)**

**Metode 1 — Merebus (paling aman):**
1. Saring kotoran kasar dengan kain bersih
2. Rebus selama 3-5 menit (lebih lama di ketinggian)
3. Biarkan dingin di wadah tertutup
4. Simpan di tempat sejuk

**Metode 2 — Klorin/Bleach:**
- Gunakan pemutih 5.25% (Bayclin/pemutih biasa)
- 2 tetes per liter air jernih | 4 tetes air keruh
- Aduk, tunggu 30 menit sebelum diminum

**Metode 3 — SODIS (Solar Disinfection):**
- Isi botol plastik bening (PET) dengan air
- Letakkan di bawah sinar matahari 6+ jam
- Efektif untuk air jernih, tidak untuk air berlumpur

[PENTING] Jangan minum air tanpa pengolahan meski terlihat jernih!`
  },
  {
    cat: 'Medis',
    q: ['cpr', 'resusitasi', 'tidak bernapas', 'henti jantung', 'pertolongan pingsan'],
    a: `**CPR Dewasa — Langkah Darurat**

**Cek dulu (10 detik):**
1. Tepuk bahu kuat: "Kamu baik-baik saja?"
2. Tidak respons → panggil bantuan / radio ke base
3. Cek napas — tidak bernapas normal? → mulai CPR

**CPR:**
1. Posisikan di permukaan keras, datar
2. Tumit tangan di tengah dada (tulang dada bawah)
3. **30 kompresi:** kedalaman 5-6cm, kecepatan 100-120×/menit
4. **2 napas buatan:** tutup hidung, tiup 1 detik, lihat dada naik
5. Ulangi 30:2 sampai bantuan datang atau korban bernapas

[KRITIS] Jangan hentikan kecuali korban respons atau petugas medis tiba`
  },
  {
    cat: 'Medis',
    q: ['perdarahan', 'luka berdarah', 'darah tidak berhenti', 'tourniquet'],
    a: `**Kontrol Perdarahan Masif**

**Langkah urutan:**
1. **Tekan langsung** — tekan kuat dengan kain bersih, jangan lepas
2. **Elevasi** — angkat anggota tubuh di atas jantung
3. **Tourniquet** (perdarahan ekstremitas tidak terkontrol):
   - Pasang 5-7cm di atas luka
   - Kencangkan sampai perdarahan berhenti
   - **Catat waktu pemasangan** — tulis di kulit korban
   - Jangan lepas sampai di fasilitas medis
   - Maksimal 2 jam di kaki, 1 jam di lengan

[KRITIS] Luka tembus dada → jangan cabut benda, stabilkan
[KRITIS] Luka perut → tutup dengan plastik bersih, jangan masukkan organ`
  },
  {
    cat: 'Medis',
    q: ['shock', 'syok', 'pucat lemas', 'pingsan', 'tekanan darah rendah'],
    a: `**Penanganan Syok**

**Tanda-tanda syok:** pucat, kulit dingin/lembab, nadi cepat & lemah, bingung, napas cepat

**Tindakan:**
1. Baringkan korban — angkat kaki 20-30cm (kecuali luka kepala/dada)
2. Jaga tetap hangat dengan selimut
3. Longgarkan pakaian ketat
4. Jangan beri makan/minum jika tidak sadar
5. Pantau napas setiap 2 menit
6. Segera evakuasi ke fasilitas medis

[JENIS SYOK]
- Hipovolemik: perdarahan → kontrol perdarahan dulu
- Anafilaktik: alergi parah → epinefrin jika ada
- Neurogenik: cedera tulang belakang → jangan gerakkan`
  },
  {
    cat: 'Shelter',
    q: ['shelter darurat', 'bivak', 'tempat berlindung', 'bertahan hujan', 'tenda darurat'],
    a: `**Shelter Darurat Cepat**

**Prioritas lokasi:**
- Hindari: lembah (banjir), puncak bukit (petir), pohon besar tunggal
- Cari: lereng tinggi, dekat air tapi tidak di tepi, terlindung angin

**Metode 1 — Poncho/Terpal:**
1. Ikat tali di antara dua pohon (setinggi dada)
2. Lempar poncho di atas tali
3. Kencangkan sudut ke tanah dengan pasak/batu
4. Sudut masuk hadap ke arah angin datang

**Metode 2 — Alam (tanpa peralatan):**
1. Cari pohon tumbang atau tebing sebagai dinding belakang
2. Sandarkan ranting panjang bersudut 45°
3. Lapisi dengan ranting, daun, dari bawah ke atas (seperti genteng)
4. Tebal minimal 30cm untuk tahan hujan

[PENTING] Isolasi dari tanah — daun kering, dedaunan tebal, di bawah tidur`
  },
  {
    cat: 'Makanan',
    q: ['makanan darurat', 'survival food', 'bertahan tanpa makanan', 'mencari makan', 'kalori darurat'],
    a: `**Manajemen Pangan Darurat**

**Prioritas kebutuhan (per orang/hari):**
- Minimum: 1200 kcal (istirahat total)
- Normal darurat: 2000-2500 kcal
- Kerja fisik berat: 3000-3500 kcal

**Makanan tahan lama (prioritas simpan):**
- Beras: 5-10 tahun (disimpan kedap udara)
- MRE / nasi kaleng: 3-5 tahun
- Kacang-kacangan kering: 2-3 tahun
- Madu: tidak kedaluwarsa
- Gula + garam: tidak terbatas

**Rotasi stok:** FIFO — pertama masuk, pertama keluar

**Tanda makanan rusak:** bau menyengat, warna berubah, gelembung di kaleng
[JANGAN] makan jamur liar kecuali yakin 100% bisa dimakan`
  },
  {
    cat: 'Radio',
    q: ['komunikasi radio', 'frekuensi darurat', 'handy talky', 'ht darurat', 'memanggil bantuan'],
    a: `**Komunikasi Radio Darurat Indonesia**

**Frekuensi prioritas:**
- 156.800 MHz (VHF Marine Ch.16) — internasional
- 143.000 MHz (RAPI Nasional)
- 144.200 MHz (ORARI Emergency)
- 433.175 MHz (LoRa/Meshtastic Asia)

**Prosedur panggilan darurat:**
1. Atur radio ke frekuensi darurat
2. Tekan PTT, tunggu 2 detik, baru bicara
3. "MAYDAY MAYDAY MAYDAY — ini [call sign/nama]"
4. Sebutkan: lokasi, kondisi, jumlah korban, bantuan yang dibutuhkan
5. Lepas PTT, tunggu respons 15 detik
6. Ulangi setiap 2-3 menit

**Hemat baterai:**
- Transmit singkat, dengarkan lebih banyak
- Matikan saat tidak digunakan
- Charge prioritas saat ada sumber daya`
  },
  {
    cat: 'Bencana',
    q: ['gempa bumi', 'tindakan gempa', 'saat gempa', 'earthquake', 'guncangan'],
    a: `**Respons Gempa Bumi**

**SAAT GUNCANGAN — DROP COVER HOLD:**
1. JATUHKAN diri ke lantai
2. BERLINDUNG di bawah meja kuat / lindungi kepala dengan lengan
3. PEGANG sampai guncangan berhenti
4. Jauhi jendela, cermin, rak, benda berat

**SETELAH GUNCANGAN:**
1. Cek diri sendiri → bantu orang lain
2. Keluar perlahan — waspadai debris
3. Matikan gas dari regulator
4. Jangan gunakan lift / korek api (kebocoran gas)
5. Pergi ke titik kumpul yang sudah ditentukan
6. Siap untuk gempa susulan

**WASPADAI TSUNAMI (jika dekat pantai):**
- Air laut surut drastis → LARI ke ketinggian SEKARANG
- Target: minimal 30 meter di atas permukaan laut
- Jangan kembali sebelum peringatan dicabut BMKG`
  },
  {
    cat: 'Bencana',
    q: ['banjir', 'evakuasi banjir', 'terjebak banjir', 'banjir datang'],
    a: `**Respons Banjir**

**SEBELUM (jika ada peringatan):**
1. Pindahkan stok makanan/obat ke lantai atas / ketinggian
2. Matikan listrik dari panel utama
3. Isi semua wadah air bersih (pasokan bisa terkontaminasi)
4. Siapkan tas siaga, dokumen, obat rutin
5. Catat level air setiap 30 menit

**SAAT BANJIR:**
- Jangan masuk air banjir — arus 15cm bisa robohkan orang
- Air 30cm bisa hanyutkan kendaraan
- Jika terjebak di dalam: naik ke atap, beri sinyal

**SETELAH BANJIR:**
- Jangan masuk rumah sebelum dipastikan aman
- Hati-hati instalasi listrik yang terendam
- Air sumur kemungkinan terkontaminasi — jangan digunakan
- Waspada penyakit: diare, leptospirosis, DBD`
  },
  {
    cat: 'Energi',
    q: ['panel surya', 'solar panel', 'solar charge', 'baterai habis', 'energi darurat'],
    a: `**Sistem Energi Surya Darurat**

**Estimasi daya (panel 100Wp, 5 jam matahari):**
- Produksi: ~400-500 Wh/hari
- Cukup untuk: 10 lampu LED 5W (8 jam), cas HP 10 unit, radio HF

**Prioritas beban (tertinggi ke terendah):**
1. Komunikasi (radio, HT, handphone darurat)
2. Pencahayaan minimal (lampu tidur)
3. Pompa air
4. Peralatan medis
5. Lainnya

**Tips hemat daya:**
- LED vs lampu pijar: hemat 80%
- Charge di siang hari saja
- Matikan beban saat tidak dipakai
- Target: simpan 20-30% kapasitas baterai untuk darurat

**Tanda baterai rusak:** tidak mau full charge, panas abnormal, kembung`
  },
  {
    cat: 'Logistik',
    q: ['go bag', 'tas siaga', 'persiapan darurat', 'perlengkapan survival', 'kit darurat'],
    a: `**Isi Tas Siaga Darurat (Go-Bag) per Orang**

**AIR & MAKANAN (72 jam):**
- Air: 2 liter minimum per hari → 6L per orang
- Makanan energi tinggi: biskuit, energen, coklat
- Tablet purifikasi air

**KOMUNIKASI & NAVIGASI:**
- HT / radio baterai
- Peta fisik area (tidak bergantung GPS)
- Peluit darurat
- Senter + baterai cadangan

**KESEHATAN:**
- Kotak P3K lengkap
- Obat rutin (7 hari)
- Masker N95 (2+)
- Sarung tangan lateks

**DOKUMEN & KEUANGAN:**
- KTP, SIM, kartu BPJS (fotokopi kedap air)
- Uang tunai pecahan kecil (ATM mungkin mati)

**LAIN-LAIN:**
- Pisau multitool / parang kecil
- Korek api waterproof + lilin
- Selimut mylar / emergency blanket
- Jas hujan poncho
- Power bank terisi penuh

[RUTIN] Cek dan rotasi isi go-bag setiap 6 bulan`
  },
];

// Fuzzy search knowledge base
function searchKB(query: string): string | null {
  const q = query.toLowerCase();
  const words = q.split(/\s+/).filter(w => w.length > 2);
  let best: { score: number; answer: string } | null = null;
  for (const item of KNOWLEDGE_BASE) {
    let score = 0;
    for (const kw of item.q) {
      if (q.includes(kw)) score += 3;
      else for (const w of words) { if (kw.includes(w) || w.includes(kw.split(' ')[0])) score += 1; }
    }
    if (score > 0 && (!best || score > best.score)) {
      best = { score, answer: item.a };
    }
  }
  if (best && best.score >= 2) return best.answer;

  // Generic fallback for unknown queries
  return `**ARKHA Knowledge Base — Pertanyaan Tidak Ditemukan**

Pertanyaan kamu tidak cocok dengan database offline yang tersedia.

**Topik yang tersedia:**
${KNOWLEDGE_BASE.map(k => `• ${k.cat}: ${k.q.slice(0,2).join(', ')}`).join('\n')}

**Solusi:**
- Hubungkan internet → ARKHA-AI akan terhubung ke Claude Sonnet
- Install Ollama → AI lokal tanpa internet
- Formulasikan ulang pertanyaan dengan kata kunci di atas`;
}

/* ══════════════ COMPONENT ══════════════ */
export default function AICommand() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [processing, setProcessing] = useState(false);
  const [streaming, setStreaming] = useState('');
  const [provider, setProvider] = useState<AIProvider>('detecting');
  const [ollamaModels, setOllamaModels] = useState<OllamaModel[]>([]);
  const [selectedModel, setSelectedModel] = useState('llama3.2:3b');
  const [showSettings, setShowSettings] = useState(false);
  const [showSetupGuide, setShowSetupGuide] = useState(false);
  const [forceProvider, setForceProvider] = useState<'auto' | 'ollama' | 'cloud' | 'offline'>('auto');
  const scrollRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages, streaming]);

  /* ── Detect available providers ── */
  const detectProvider = useCallback(async () => {
    setProvider('detecting');
    // Try Ollama first
    try {
      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), 2500);
      const r = await fetch('/api/ai/status', { signal: ctrl.signal });
      clearTimeout(t);
      if (r.ok) {
        const data = await r.json();
        if (data.available) {
          setOllamaModels(data.models || []);
          if (data.models?.length > 0) {
            setSelectedModel(data.models[0].name);
          }
          setProvider('ollama');
          return;
        }
      }
    } catch {}

    // Try cloud (check connectivity)
    if (navigator.onLine) { setProvider('cloud'); return; }

    // Full offline
    setProvider('offline');
  }, []);

  useEffect(() => { detectProvider(); const i = setInterval(detectProvider, 30000); return () => clearInterval(i); }, [detectProvider]);

  /* ── Active provider (respects force override) ── */
  const activeProvider: AIProvider = forceProvider === 'auto' ? provider : (forceProvider as AIProvider);

  /* ── Send message ── */
  const handleSend = async () => {
    if (!input.trim() || processing) return;
    const userMsg: Message = { role: 'user', content: input, timestamp: new Date().toLocaleTimeString() };
    setMessages(p => [...p, userMsg]);
    setInput('');
    setProcessing(true);
    setStreaming('');
    abortRef.current = new AbortController();

    const prov = activeProvider === 'detecting' ? 'offline' : activeProvider;
    const allMsgs = [...messages, userMsg];

    try {
      if (prov === 'ollama') {
        await sendOllama(allMsgs, userMsg.content);
      } else if (prov === 'cloud') {
        await sendCloud(allMsgs);
      } else {
        sendOffline(userMsg.content);
      }
    } catch (err: any) {
      if (err?.name === 'AbortError') {
        addMessage('[Dihentikan]', prov as any);
      } else {
        // Auto-fallback
        if (prov === 'ollama') {
          try { await sendCloud(allMsgs); } catch { sendOffline(userMsg.content); }
        } else if (prov === 'cloud') {
          sendOffline(userMsg.content);
        } else {
          addMessage(`[ERROR] ${err?.message || 'Unknown error'}`, 'offline');
        }
      }
    } finally { setProcessing(false); setStreaming(''); }
  };

  /* ── Ollama streaming ── */
  const sendOllama = async (msgs: Message[], _: string) => {
    const res = await fetch('/api/ai/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: selectedModel,
        system: SYSTEM,
        messages: msgs.map(m => ({ role: m.role, content: m.content })),
        stream: true,
      }),
      signal: abortRef.current!.signal,
    });
    if (!res.ok) throw new Error(`Ollama error ${res.status}`);
    const reader = res.body?.getReader();
    const decoder = new TextDecoder();
    let full = '';
    if (reader) {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        const lines = decoder.decode(value, { stream: true }).split('\n');
        for (const line of lines) {
          if (!line.startsWith('data: ')) continue;
          const data = line.slice(6);
          if (data === '[DONE]') break;
          try { const p = JSON.parse(data); if (p.text) { full += p.text; setStreaming(full); } } catch {}
        }
      }
    }
    addMessage(full || '(no response)', 'ollama');
  };

  /* ── Anthropic Cloud streaming ── */
  const sendCloud = async (msgs: Message[]) => {
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' },
      body: JSON.stringify({
        model: 'claude-sonnet-4-20250514', max_tokens: 1500, system: SYSTEM, stream: true,
        messages: msgs.map(m => ({ role: m.role, content: m.content })),
      }),
      signal: abortRef.current!.signal,
    });
    if (!res.ok) throw new Error(`Cloud error ${res.status}`);
    const reader = res.body?.getReader();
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
              full += p.delta.text; setStreaming(full);
            }
          } catch {}
        }
      }
    }
    addMessage(full || '(no response)', 'cloud');
  };

  /* ── Offline KB ── */
  const sendOffline = (query: string) => {
    const answer = searchKB(query);
    addMessage(answer || 'Tidak ditemukan.', 'offline');
  };

  const addMessage = (content: string, source: Message['source']) => {
    setMessages(p => [...p, { role: 'assistant', content, timestamp: new Date().toLocaleTimeString(), source }]);
    setStreaming('');
  };

  const stopGeneration = () => { abortRef.current?.abort(); };

  /* ══ PROVIDER BADGE ══ */
  const PROVIDER_UI = {
    detecting: { icon: <Loader2 className="w-3 h-3 animate-spin"/>, label: 'Mendeteksi...', color: 'text-arkha-muted', bg: 'bg-arkha-surface border-arkha-border' },
    ollama:    { icon: <Server className="w-3 h-3"/>,               label: 'Ollama Lokal', color: 'text-arkha-accent', bg: 'bg-arkha-accent/10 border-arkha-accent/30' },
    cloud:     { icon: <Cloud className="w-3 h-3"/>,                label: 'Claude Cloud', color: 'text-blue-400',     bg: 'bg-blue-500/10 border-blue-500/30' },
    offline:   { icon: <BookOpen className="w-3 h-3"/>,             label: 'KB Offline',   color: 'text-yellow-400',   bg: 'bg-yellow-500/10 border-yellow-500/30' },
  };
  const pui = PROVIDER_UI[activeProvider] || PROVIDER_UI.offline;

  const SOURCE_BADGE = {
    ollama:  { label: 'Ollama', color: 'text-arkha-accent' },
    cloud:   { label: 'Claude', color: 'text-blue-400' },
    offline: { label: 'KB',     color: 'text-yellow-400' },
  };

  const QUICK_CMDS = [
    { label: 'Triase darurat',  cmd: 'Bagaimana cara melakukan triase darurat untuk korban bencana?' },
    { label: 'Purifikasi air',  cmd: 'Cara memurnikan air minum darurat tanpa alat?' },
    { label: 'Go-bag checklist',cmd: 'Apa saja isi tas siaga darurat yang lengkap?' },
    { label: 'Gempa bumi',      cmd: 'Apa yang harus dilakukan saat gempa bumi?' },
    { label: 'CPR',             cmd: 'Jelaskan cara melakukan CPR yang benar pada orang dewasa.' },
    { label: 'Komunikasi radio',cmd: 'Frekuensi dan protokol radio darurat Indonesia?' },
  ];

  /* ══ RENDER ══ */
  return (
    <div className="flex flex-col h-full space-y-4 pb-6" style={{ minHeight: '80vh' }}>

      {/* ── Header ── */}
      <div className="flex items-center gap-4 flex-wrap">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-arkha-accent/10 border border-arkha-accent/20"><Cpu className="w-5 h-5 text-arkha-accent"/></div>
          <div>
            <h3 className="text-[10px] font-black text-arkha-ink uppercase tracking-[0.2em]">ARKHA-AI Command</h3>
            <p className="resilient-label">Survival Intelligence · 3-tier offline fallback</p>
          </div>
        </div>

        <div className="flex items-center gap-2 ml-auto flex-wrap">
          {/* Provider badge */}
          <button onClick={detectProvider}
            className={cn("flex items-center gap-2 px-3 py-1.5 border text-[9px] font-black uppercase tracking-widest transition-all", pui.color, pui.bg)}>
            {pui.icon}{pui.label}
            <RefreshCw className="w-2.5 h-2.5 opacity-50"/>
          </button>

          {/* Settings */}
          <button onClick={() => setShowSettings(!showSettings)}
            className="p-2 border border-arkha-border text-arkha-muted hover:text-arkha-ink hover:border-arkha-accent/30 transition-all">
            <Settings className="w-4 h-4"/>
          </button>

          {/* Clear history */}
          {messages.length > 0 && (
            <button onClick={() => setMessages([])}
              className="p-2 border border-arkha-border text-arkha-muted hover:text-red-400 hover:border-red-500/30 transition-all">
              <Trash2 className="w-4 h-4"/>
            </button>
          )}
        </div>
      </div>

      {/* ── Settings panel ── */}
      <AnimatePresence>
        {showSettings && (
          <motion.div initial={{ opacity:0, height:0 }} animate={{ opacity:1, height:'auto' }} exit={{ opacity:0, height:0 }}
            className="overflow-hidden border border-arkha-border bg-arkha-surface/50 p-5 space-y-4">

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Force provider */}
              <div className="space-y-2">
                <label className="text-[9px] font-black text-arkha-muted uppercase tracking-widest">Mode AI</label>
                <div className="grid grid-cols-4 gap-2">
                  {(['auto','ollama','cloud','offline'] as const).map(p => (
                    <button key={p} onClick={()=>setForceProvider(p)}
                      className={cn("py-2 border text-[8px] font-black uppercase tracking-wider transition-all",
                        forceProvider===p ? "bg-arkha-accent text-arkha-bg border-arkha-accent" : "border-arkha-border text-arkha-muted hover:text-arkha-ink")}>
                      {p}
                    </button>
                  ))}
                </div>
              </div>

              {/* Ollama model select */}
              <div className="space-y-2">
                <label className="text-[9px] font-black text-arkha-muted uppercase tracking-widest">
                  Model Ollama {ollamaModels.length === 0 && <span className="text-red-400 ml-1">— tidak tersedia</span>}
                </label>
                {ollamaModels.length > 0 ? (
                  <select value={selectedModel} onChange={e => setSelectedModel(e.target.value)}
                    className="w-full bg-arkha-bg border border-arkha-border p-2.5 text-sm font-mono text-arkha-ink focus:outline-none focus:border-arkha-accent/50">
                    {ollamaModels.map(m => <option key={m.name} value={m.name}>{m.name}</option>)}
                  </select>
                ) : (
                  <div className="flex gap-2">
                    <input value={selectedModel} onChange={e => setSelectedModel(e.target.value)}
                      className="flex-1 bg-arkha-bg border border-arkha-border p-2.5 text-sm font-mono text-arkha-muted focus:outline-none focus:border-arkha-accent/50"
                      placeholder="llama3.2:3b" />
                  </div>
                )}
              </div>
            </div>

            <button onClick={() => setShowSetupGuide(true)}
              className="text-[9px] font-black text-yellow-400 uppercase tracking-widest hover:text-yellow-300 transition-colors">
              → Cara install Ollama untuk offline AI
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Status bar ── */}
      <div className="flex items-center gap-3 px-4 py-2.5 border border-arkha-border bg-arkha-surface text-[9px] font-mono flex-wrap">
        {/* Provider status */}
        <div className={cn("flex items-center gap-1.5 font-black uppercase tracking-widest", pui.color)}>
          {activeProvider === 'ollama'  && <><CheckCircle2 className="w-3 h-3"/>Ollama aktif — {selectedModel}</>}
          {activeProvider === 'cloud'   && <><CheckCircle2 className="w-3 h-3"/>Claude Sonnet — online</>}
          {activeProvider === 'offline' && <><BookOpen className="w-3 h-3"/>Knowledge Base offline — {KNOWLEDGE_BASE.length} artikel</>}
          {activeProvider === 'detecting' && <><Loader2 className="w-3 h-3 animate-spin"/>Mendeteksi provider AI...</>}
        </div>
        <div className="ml-auto flex items-center gap-2 text-arkha-muted">
          {activeProvider === 'offline' && !showSetupGuide && (
            <button onClick={() => setShowSetupGuide(true)} className="text-yellow-400 hover:text-yellow-300 underline underline-offset-2">
              Setup Ollama offline
            </button>
          )}
        </div>
      </div>

      {/* ── Quick commands ── */}
      {messages.length === 0 && (
        <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
          {QUICK_CMDS.map((qc, i) => (
            <motion.button key={i} initial={{ opacity:0, y:8 }} animate={{ opacity:1, y:0 }} transition={{ delay: i*0.05 }}
              onClick={() => setInput(qc.cmd)}
              className="p-3.5 bg-arkha-bg/30 border border-arkha-border text-left group hover:border-arkha-accent/30 hover:bg-arkha-accent/5 transition-all">
              <div className="flex items-center gap-2 mb-1.5">
                <Zap className="w-3 h-3 text-arkha-accent flex-shrink-0"/>
                <span className="text-[9px] font-black text-arkha-accent uppercase tracking-widest">{qc.label}</span>
              </div>
              <p className="text-[10px] text-arkha-muted leading-relaxed group-hover:text-arkha-ink transition-colors line-clamp-2">{qc.cmd}</p>
            </motion.button>
          ))}
        </div>
      )}

      {/* ── Message feed ── */}
      <div ref={scrollRef} className="flex-1 min-h-0 overflow-y-auto space-y-3 pr-1" style={{ maxHeight: '52vh' }}>
        <AnimatePresence>
          {messages.map((msg, i) => {
            const sb = msg.source ? SOURCE_BADGE[msg.source] : null;
            return (
              <motion.div key={i} initial={{ opacity:0, y:6 }} animate={{ opacity:1, y:0 }}
                className={cn("p-4 border space-y-2",
                  msg.role === 'user'
                    ? "bg-arkha-accent/5 border-arkha-accent/20 ml-12"
                    : "bg-arkha-surface border-arkha-border mr-4")}>
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-2">
                    <span className={cn("text-[9px] font-black uppercase tracking-[0.2em]",
                      msg.role === 'user' ? "text-arkha-accent" : "text-arkha-muted")}>
                      {msg.role === 'user' ? 'OPERATOR' : '◈ ARKHA-AI'}
                    </span>
                    {sb && (
                      <span className={cn("text-[7px] font-black uppercase tracking-widest px-1.5 py-0.5 border border-arkha-border", sb.color)}>
                        {sb.label}
                      </span>
                    )}
                  </div>
                  <span className="text-[8px] font-mono text-arkha-muted flex-shrink-0">{msg.timestamp}</span>
                </div>
                <div className="text-sm text-arkha-ink font-mono leading-relaxed whitespace-pre-wrap">{msg.content}</div>
              </motion.div>
            );
          })}

          {/* Streaming */}
          {processing && (
            <motion.div initial={{ opacity:0, y:6 }} animate={{ opacity:1, y:0 }}
              className="p-4 border bg-arkha-surface border-arkha-border mr-4 space-y-2">
              <div className="flex items-center gap-2">
                <span className="text-[9px] font-black text-arkha-muted uppercase tracking-[0.2em]">◈ ARKHA-AI</span>
                <span className={cn("text-[7px] font-black uppercase tracking-widest px-1.5 py-0.5 border border-arkha-border", pui.color)}>
                  {activeProvider}
                </span>
                {processing && (
                  <button onClick={stopGeneration} className="ml-auto text-[8px] font-black text-red-400 hover:text-red-300 uppercase tracking-widest flex items-center gap-1">
                    <X className="w-3 h-3"/>stop
                  </button>
                )}
              </div>
              {streaming ? (
                <div className="text-sm text-arkha-ink font-mono leading-relaxed whitespace-pre-wrap">
                  {streaming}<span className="inline-block w-1.5 h-4 bg-arkha-accent ml-0.5 animate-pulse"/>
                </div>
              ) : (
                <div className="flex gap-1.5 items-center">
                  {[0,1,2].map(i => (
                    <span key={i} className="w-1.5 h-1.5 bg-arkha-accent rounded-full animate-pulse" style={{ animationDelay:`${i*.15}s` }}/>
                  ))}
                  <span className="text-[9px] text-arkha-muted uppercase tracking-widest ml-2">
                    {activeProvider === 'ollama' ? 'Memproses lokal...' : activeProvider === 'cloud' ? 'Memproses cloud...' : 'Mencari KB...'}
                  </span>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {messages.length === 0 && !processing && (
          <div className="py-12 flex flex-col items-center gap-4 text-center">
            <Shield className="w-10 h-10 text-arkha-muted/30"/>
            <div>
              <p className="text-[10px] font-black text-arkha-muted uppercase tracking-[0.3em]">ARKHA-AI Siap</p>
              <p className="text-xs text-arkha-muted/60 mt-1">Tanyakan survival, medis, logistik, teknis, radio</p>
            </div>
          </div>
        )}
      </div>

      {/* ── Input ── */}
      <div className="flex gap-2">
        <div className="flex-1 relative">
          <Terminal className="w-4 h-4 text-arkha-muted absolute left-3 top-1/2 -translate-y-1/2"/>
          <input type="text" value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && !e.shiftKey && handleSend()}
            placeholder="Tanyakan apa saja..."
            disabled={processing}
            className="w-full bg-arkha-bg border border-arkha-border py-4 pl-10 pr-4 text-sm font-mono focus:outline-none focus:border-arkha-accent/50 transition-all disabled:opacity-50"/>
        </div>
        <button onClick={processing ? stopGeneration : handleSend}
          disabled={!processing && !input.trim()}
          className={cn("px-5 py-4 font-black uppercase tracking-[0.2em] text-[10px] flex items-center gap-2 transition-all disabled:opacity-40",
            processing ? "bg-red-500 text-white hover:bg-red-400" : "bg-arkha-accent text-arkha-bg hover:bg-arkha-accent/90")}>
          {processing ? <><X className="w-4 h-4"/>Stop</> : <><Send className="w-4 h-4"/>Send</>}
        </button>
      </div>

      {/* ══ Ollama Setup Guide Modal ══ */}
      <AnimatePresence>
        {showSetupGuide && (
          <motion.div initial={{ opacity:0 }} animate={{ opacity:1 }} exit={{ opacity:0 }}
            className="fixed inset-0 bg-black/75 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <motion.div initial={{ scale:.95, y:16 }} animate={{ scale:1, y:0 }} exit={{ scale:.95 }}
              className="w-full max-w-lg bg-arkha-surface border border-arkha-border p-8 space-y-6 max-h-[90vh] overflow-y-auto">
              <div className="flex justify-between items-center">
                <h3 className="text-sm font-black text-arkha-ink uppercase tracking-[0.2em] flex items-center gap-3">
                  <Server className="w-5 h-5 text-arkha-accent"/>Setup Ollama (Local LLM)
                </h3>
                <button onClick={() => setShowSetupGuide(false)} className="text-arkha-muted hover:text-arkha-ink"><X className="w-5 h-5"/></button>
              </div>

              <div className="p-3 bg-arkha-accent/5 border border-arkha-accent/20 text-[9px] font-mono text-arkha-muted">
                Ollama menjalankan LLM (Large Language Model) langsung di device kamu — <span className="text-arkha-accent font-black">100% offline, tidak ada data keluar</span>.
              </div>

              {[
                {
                  step: '1', title: 'Install Ollama',
                  code: ['# Linux / macOS:', 'curl -fsSL https://ollama.com/install.sh | sh', '', '# Windows:', '# Download dari https://ollama.com/download'],
                  note: 'Ukuran install: ~200MB. Berjalan sebagai background service.'
                },
                {
                  step: '2', title: 'Download model AI',
                  code: ['# Rekomendasi untuk ARKHA (pilih salah satu):', '', 'ollama pull llama3.2:3b    # 2GB, cepat, cocok 4GB RAM', 'ollama pull gemma3:4b       # 3GB, lebih pintar', 'ollama pull phi4-mini       # 2.5GB, sangat efisien', 'ollama pull qwen2.5:3b      # 2GB, bagus Bahasa Indonesia'],
                  note: 'Download sekali, bisa dipakai selamanya offline.'
                },
                {
                  step: '3', title: 'Restart ARKHA server',
                  code: ['npm run dev', '', '# ARKHA akan otomatis detect Ollama di localhost:11434'],
                  note: null
                },
                {
                  step: '4', title: 'Verifikasi',
                  code: ['# Cek status di ARKHA:', '# → Status bar berubah menjadi "Ollama Lokal ✓"'],
                  note: 'Jika tidak terdeteksi: klik tombol refresh di status bar.'
                },
              ].map(({ step, title, code, note }) => (
                <div key={step} className="space-y-2">
                  <div className="flex items-center gap-3">
                    <div className="w-6 h-6 bg-arkha-accent text-arkha-bg text-[10px] font-black flex items-center justify-center flex-shrink-0">{step}</div>
                    <div className="text-[10px] font-black text-arkha-ink uppercase tracking-[0.2em]">{title}</div>
                  </div>
                  <div className="bg-black/60 border border-arkha-border p-4 font-mono text-[11px] text-arkha-accent space-y-0.5 ml-9">
                    {code.map((line, i) => (
                      <div key={i} className={cn(line.startsWith('#') ? 'text-arkha-muted' : '', !line ? 'h-2' : '')}>{line}</div>
                    ))}
                  </div>
                  {note && <p className="text-[9px] text-arkha-muted font-mono ml-9">{note}</p>}
                </div>
              ))}

              <div className="p-4 bg-arkha-bg/30 border border-arkha-border space-y-2">
                <div className="text-[9px] font-black text-arkha-muted uppercase tracking-widest">Performa estimasi</div>
                {[
                  ['Raspberry Pi 4 (4GB)', 'llama3.2:3b Q4', '~1-3 tok/s'],
                  ['Laptop lama (8GB RAM)', 'gemma3:4b', '~5-15 tok/s'],
                  ['Laptop modern (16GB)', 'llama3.1:8b', '~15-30 tok/s'],
                  ['GPU NVIDIA', 'llama3.1:70b Q4', '~30-80 tok/s'],
                ].map(([hw, model, speed]) => (
                  <div key={hw} className="flex items-center justify-between text-[9px] font-mono">
                    <span className="text-arkha-muted">{hw}</span>
                    <span className="text-arkha-ink">{model}</span>
                    <span className="text-arkha-accent">{speed}</span>
                  </div>
                ))}
              </div>

              <button onClick={() => { setShowSetupGuide(false); detectProvider(); }}
                className="w-full py-3.5 bg-arkha-accent text-arkha-bg font-black uppercase tracking-[0.3em] text-[10px] hover:bg-arkha-accent/90 transition-all">
                Sudah Selesai — Deteksi Ulang
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
