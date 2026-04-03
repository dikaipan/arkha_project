/**
 * MorseModule — ARKHA Signal & Radio Reference
 * Web Audio API Morse encoder · frekuensi darurat · NATO phonetic
 * 100% offline
 */
import React, { useState, useRef, useCallback } from 'react';
import { Radio, Volume2, VolumeX, Zap, Globe, BookOpen } from 'lucide-react';
import { cn } from '../lib/utils';
import { motion } from 'motion/react';

type Tab = 'encoder' | 'frequencies' | 'nato';

const MORSE: Record<string, string> = {
  'A':'.-','B':'-...','C':'-.-.','D':'-..','E':'.','F':'..-.','G':'--.','H':'....','I':'..','J':'.---',
  'K':'-.-','L':'.-..','M':'--','N':'-.','O':'---','P':'.--.','Q':'--.-','R':'.-.','S':'...','T':'-',
  'U':'..-','V':'...-','W':'.--','X':'-..-','Y':'-.--','Z':'--..',
  '0':'-----','1':'.----','2':'..---','3':'...--','4':'....-','5':'.....','6':'-....','7':'--...','8':'---..','9':'----.',
  '.':'.-.-.-',',':'--..--','?':'..--..','!':'-.-.--','/':'-..-.','@':'.--.-.','=':'-...-',
  'SOS':'...---...',
};

const EMERGENCY_FREQS = [
  { band: 'AM/FM Darurat', freq: '162.550 MHz', name: 'NOAA Weather Radio (US)', use: 'Siaran cuaca & darurat 24/7' },
  { band: 'VHF Marine', freq: '156.800 MHz', name: 'Marine Channel 16', use: 'Distress, safety & calling (internasional)' },
  { band: 'VHF Aviation', freq: '121.500 MHz', name: 'Aviation Guard', use: 'Darurat penerbangan, cari & selamat' },
  { band: 'HF Darurat', freq: '14.300 MHz', name: 'IARU Emergency', use: 'Komunikasi jarak jauh HF amatir' },
  { band: 'HF Darurat', freq: '7.060 MHz', name: 'Region 3 Emergency', use: 'Asia-Pasifik (termasuk Indonesia)' },
  { band: 'VHF Amatir', freq: '144.000 MHz', name: '2m Band', use: 'Komunikasi lokal amatir' },
  { band: 'UHF Amatir', freq: '433.000 MHz', name: '70cm Band', use: 'Repeater lokal & simplex' },
  { band: 'CB Radio', freq: '27.065 MHz', name: 'Channel 9 CB', use: 'Darurat CB radio (US/Eropa)' },
  { band: 'Indonesia RAPI', freq: '143.000 MHz', name: 'RAPI Net Nasional', use: 'Organisasi Radio Antar Penduduk Indonesia' },
  { band: 'Indonesia ORARI', freq: '144.200 MHz', name: 'ORARI Emergency', use: 'Organisasi Amatir Radio Indonesia' },
  { band: 'PMR 446', freq: '446.000 MHz', name: 'PMR446', use: 'Handy talky tanpa lisensi (Eropa)' },
  { band: 'LoRa/Meshtastic', freq: '915.000 MHz', name: 'LoRa 915 (US)', use: 'Mesh network jarak jauh tanpa internet' },
  { band: 'LoRa/Meshtastic', freq: '868.000 MHz', name: 'LoRa 868 (EU)', use: 'Mesh network Eropa' },
  { band: 'LoRa/Meshtastic', freq: '433.175 MHz', name: 'LoRa 433 (Asia)', use: 'Mesh network Asia — termasuk Indonesia' },
];

const NATO = [
  ['A','Alpha'],['B','Bravo'],['C','Charlie'],['D','Delta'],['E','Echo'],['F','Foxtrot'],
  ['G','Golf'],['H','Hotel'],['I','India'],['J','Juliet'],['K','Kilo'],['L','Lima'],
  ['M','Mike'],['N','November'],['O','Oscar'],['P','Papa'],['Q','Quebec'],['R','Romeo'],
  ['S','Sierra'],['T','Tango'],['U','Uniform'],['V','Victor'],['W','Whiskey'],['X','X-ray'],
  ['Y','Yankee'],['Z','Zulu'],
  ['0','Zero'],['1','One'],['2','Two'],['3','Three'],['4','Four'],
  ['5','Five'],['6','Six'],['7','Seven'],['8','Eight'],['9','Nine'],
];

export default function MorseModule() {
  const [tab, setTab] = useState<Tab>('encoder');
  const [input, setInput] = useState('');
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState(15); // WPM
  const [freq, setFreq] = useState(700);  // Hz tone
  const audioCtxRef = useRef<AudioContext | null>(null);
  const stopRef = useRef(false);

  const toMorse = (text: string): string => {
    return text.toUpperCase().split('').map(ch => {
      if (ch === ' ') return '/';
      return MORSE[ch] || '?';
    }).join(' ');
  };

  const getAudioCtx = () => {
    if (!audioCtxRef.current || audioCtxRef.current.state === 'closed') {
      audioCtxRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    return audioCtxRef.current;
  };

  const playMorse = useCallback(async () => {
    if (isPlaying) { stopRef.current = true; setIsPlaying(false); return; }
    if (!input.trim()) return;

    setIsPlaying(true);
    stopRef.current = false;
    const ctx = getAudioCtx();
    const dotDuration = 1.2 / speed; // seconds per dot at WPM

    const beep = (duration: number) => new Promise<void>(resolve => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.frequency.value = freq;
      osc.type = 'sine';
      gain.gain.setValueAtTime(0.6, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + duration);
      osc.onended = () => resolve();
    });

    const silence = (duration: number) => new Promise<void>(resolve => setTimeout(resolve, duration * 1000));

    const morse = toMorse(input);
    for (const ch of morse) {
      if (stopRef.current) break;
      if (ch === '.') { await beep(dotDuration); await silence(dotDuration); }
      else if (ch === '-') { await beep(dotDuration * 3); await silence(dotDuration); }
      else if (ch === ' ') { await silence(dotDuration * 2); }  // between chars (3 total - 1 already done)
      else if (ch === '/') { await silence(dotDuration * 6); }  // between words (7 total)
    }
    setIsPlaying(false);
  }, [input, isPlaying, speed, freq]);

  const morseOutput = input ? toMorse(input) : '';

  const tabs: Tab[] = ['encoder', 'frequencies', 'nato'];
  const TAB_LABELS = { encoder: 'Encoder Morse', frequencies: 'Frekuensi Darurat', nato: 'NATO Phonetic' };

  return (
    <div className="space-y-8 pb-12">
      {/* Tabs */}
      <div className="flex gap-2 flex-wrap">
        {tabs.map(t => (
          <button key={t} onClick={() => setTab(t)}
            className={cn("px-5 py-3 border text-[9px] font-black uppercase tracking-widest transition-all flex items-center gap-2",
              tab === t ? "bg-arkha-accent text-arkha-bg border-arkha-accent" : "border-arkha-border text-arkha-muted hover:text-arkha-ink hover:border-arkha-accent/30")}>
            {t === 'encoder' && <Zap className="w-3.5 h-3.5" />}
            {t === 'frequencies' && <Globe className="w-3.5 h-3.5" />}
            {t === 'nato' && <BookOpen className="w-3.5 h-3.5" />}
            {TAB_LABELS[t]}
          </button>
        ))}
      </div>

      {tab === 'encoder' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="p-8 resilient-card space-y-6">
            <h3 className="text-[10px] font-black text-arkha-ink uppercase tracking-[0.2em] flex items-center gap-3">
              <Zap className="w-5 h-5 text-cyan-400" />Morse Code Encoder
            </h3>

            <textarea value={input} onChange={e => setInput(e.target.value)}
              placeholder="Ketik pesan (A-Z, 0-9)... atau coba: SOS"
              rows={4}
              className="w-full bg-arkha-bg border border-arkha-border p-4 text-sm font-mono focus:outline-none focus:border-cyan-500/50 transition-all resize-none uppercase" />

            {morseOutput && (
              <div className="p-4 bg-black/40 border border-arkha-border font-mono text-sm text-cyan-400 leading-relaxed tracking-widest break-all">
                {morseOutput}
              </div>
            )}

            <div className="space-y-4">
              <div className="space-y-2">
                <div className="flex justify-between resilient-label">
                  <span>Kecepatan: {speed} WPM</span>
                  <span className="text-[8px]">{speed <= 5 ? 'Sangat Lambat' : speed <= 10 ? 'Lambat' : speed <= 15 ? 'Normal' : speed <= 25 ? 'Cepat' : 'Expert'}</span>
                </div>
                <input type="range" min={5} max={30} value={speed} onChange={e => setSpeed(parseInt(e.target.value))}
                  className="w-full" />
              </div>
              <div className="space-y-2">
                <div className="flex justify-between resilient-label">
                  <span>Frekuensi nada: {freq} Hz</span>
                </div>
                <input type="range" min={400} max={1200} step={50} value={freq} onChange={e => setFreq(parseInt(e.target.value))}
                  className="w-full" />
              </div>
            </div>

            <button onClick={playMorse} disabled={!input.trim()}
              className={cn("w-full py-4 font-black uppercase tracking-[0.3em] text-[10px] flex items-center justify-center gap-2 transition-all disabled:opacity-40",
                isPlaying ? "bg-red-500 text-white hover:bg-red-400" : "bg-cyan-500 text-arkha-bg hover:bg-cyan-400")}>
              {isPlaying ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              {isPlaying ? 'Stop' : 'Play via Speaker'}
            </button>
          </div>

          <div className="p-8 resilient-card space-y-6">
            <h3 className="text-[10px] font-black text-arkha-ink uppercase tracking-[0.2em]">Referensi Kode Morse</h3>
            <div className="grid grid-cols-2 gap-1 max-h-96 overflow-y-auto pr-2">
              {Object.entries(MORSE).map(([char, code]) => (
                <button key={char} onClick={() => setInput(prev => prev + char)}
                  className="flex items-center justify-between px-3 py-2 bg-arkha-bg/30 border border-arkha-border hover:border-cyan-500/30 hover:bg-cyan-500/5 transition-all group">
                  <span className="text-sm font-black text-arkha-ink group-hover:text-cyan-400 transition-colors">{char}</span>
                  <span className="text-xs font-mono text-arkha-muted tracking-widest">{code}</span>
                </button>
              ))}
            </div>
            <p className="text-[9px] text-arkha-muted font-mono">Klik karakter untuk tambah ke input</p>
          </div>
        </div>
      )}

      {tab === 'frequencies' && (
        <div className="p-8 resilient-card space-y-6">
          <h3 className="text-[10px] font-black text-arkha-ink uppercase tracking-[0.2em] flex items-center gap-3">
            <Globe className="w-5 h-5 text-indigo-400" />Frekuensi Radio Darurat Internasional
          </h3>
          <div className="space-y-3">
            {EMERGENCY_FREQS.map((f, i) => (
              <motion.div key={i} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}
                className="p-5 bg-arkha-bg/30 border border-arkha-border grid grid-cols-3 gap-4 hover:border-indigo-500/30 transition-all">
                <div>
                  <div className="text-[8px] font-black text-arkha-muted uppercase tracking-widest mb-1">{f.band}</div>
                  <div className="text-sm font-black text-indigo-400 font-mono">{f.freq}</div>
                </div>
                <div>
                  <div className="text-[10px] font-black text-arkha-ink uppercase tracking-tight">{f.name}</div>
                </div>
                <div>
                  <div className="text-[9px] text-arkha-muted font-mono leading-relaxed">{f.use}</div>
                </div>
              </motion.div>
            ))}
          </div>
          <div className="p-4 bg-arkha-bg/20 border border-arkha-border text-[9px] font-mono text-arkha-muted">
            Frekuensi darurat utama: VHF Marine 156.800 MHz (Ch.16) · Aviation 121.500 MHz · HF 14.300 MHz
          </div>
        </div>
      )}

      {tab === 'nato' && (
        <div className="p-8 resilient-card space-y-6">
          <h3 className="text-[10px] font-black text-arkha-ink uppercase tracking-[0.2em] flex items-center gap-3">
            <BookOpen className="w-5 h-5 text-emerald-400" />NATO Phonetic Alphabet
          </h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {NATO.map(([char, word]) => (
              <div key={char} className="p-4 bg-arkha-bg/30 border border-arkha-border flex items-center gap-4 group hover:border-emerald-500/30 transition-all">
                <span className="text-2xl font-black text-arkha-ink w-8 text-center flex-shrink-0">{char}</span>
                <div>
                  <div className="text-[10px] font-black text-emerald-400 uppercase tracking-tight">{word}</div>
                  <div className="text-[8px] text-arkha-muted font-mono mt-0.5">{word.toUpperCase()}</div>
                </div>
              </div>
            ))}
          </div>
          <div className="p-5 bg-arkha-bg/20 border border-arkha-border space-y-2">
            <div className="text-[9px] font-black text-arkha-muted uppercase tracking-widest">Contoh penggunaan</div>
            <p className="text-xs font-mono text-arkha-ink">"ARKHA" → Alpha · Romeo · Kilo · Hotel · Alpha</p>
            <p className="text-[9px] text-arkha-muted">Digunakan untuk mengeja nama, koordinat, dan kode penting via radio agar tidak salah dengar</p>
          </div>
        </div>
      )}
    </div>
  );
}
