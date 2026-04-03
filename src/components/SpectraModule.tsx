/**
 * SpectraModule — RF Signal & Spectrum Analyzer
 * Real: Web Audio API FFT visualizer (microphone input)
 * Reference: frekuensi darurat, band plan Indonesia, APRS frequencies
 */
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Signal, Radio, Zap, AlertTriangle, Activity, Settings, ChevronRight, Mic, MicOff, Volume2 } from 'lucide-react';
import { cn } from '../lib/utils';
import { motion } from 'motion/react';
import { useLanguage } from '../context/LanguageContext';

const FREQ_REFS = [
  { freq: '156.800 MHz', name: 'VHF Marine Ch.16',       use: 'Distress internasional',       color: 'text-red-400' },
  { freq: '121.500 MHz', name: 'Aviation Guard',          use: 'Darurat penerbangan',           color: 'text-red-400' },
  { freq: '143.000 MHz', name: 'RAPI Nasional',           use: 'Radio antar penduduk Indonesia',color: 'text-arkha-accent' },
  { freq: '144.200 MHz', name: 'ORARI Emergency',         use: 'Amatir radio Indonesia',        color: 'text-arkha-accent' },
  { freq: '433.175 MHz', name: 'LoRa/Meshtastic Asia',   use: 'Mesh network tanpa internet',   color: 'text-blue-400' },
  { freq: '14.300 MHz',  name: 'IARU Emergency HF',      use: 'Jarak jauh tanpa relay',        color: 'text-purple-400' },
  { freq: '7.060 MHz',   name: 'Region 3 Emergency',     use: 'Asia-Pasifik HF',               color: 'text-purple-400' },
  { freq: '27.065 MHz',  name: 'CB Channel 9',           use: 'Darurat CB radio',              color: 'text-yellow-400' },
  { freq: '162.550 MHz', name: 'Weather Radio',           use: 'Siaran cuaca 24/7',             color: 'text-cyan-400' },
  { freq: '446.000 MHz', name: 'PMR446',                  use: 'HT tanpa lisensi (Eropa)',      color: 'text-orange-400' },
];

const BAND_PLAN = [
  { band: 'MF', range: '300 kHz – 3 MHz',   use: 'AM broadcast, navigasi maritim' },
  { band: 'HF', range: '3 – 30 MHz',        use: 'Komunikasi jarak jauh, amateur radio' },
  { band: 'VHF',range: '30 – 300 MHz',      use: 'FM radio, TV, aircraft, RAPI, ORARI' },
  { band: 'UHF',range: '300 MHz – 3 GHz',  use: 'HT, LoRa, WiFi, seluler, GPS' },
  { band: 'SHF',range: '3 – 30 GHz',       use: 'Satelit, radar cuaca, microwave' },
];

export default function SpectraModule() {
  const { t } = useLanguage();
  const canvasRef   = useRef<HTMLCanvasElement>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const sourceRef   = useRef<MediaStreamAudioSourceNode | null>(null);
  const animRef     = useRef<number>(0);
  const streamRef   = useRef<MediaStream | null>(null);

  const [isListening, setIsListening] = useState(false);
  const [audioError, setAudioError]   = useState('');
  const [gain, setGain]               = useState(32);
  const [smoothing, setSmoothing]     = useState(0.8);
  const [peakFreq, setPeakFreq]       = useState<number | null>(null);
  const [activeTab, setActiveTab]     = useState<'analyzer'|'frequencies'|'bandplan'>('analyzer');

  const drawSpectrum = useCallback(() => {
    const canvas = canvasRef.current;
    const analyser = analyserRef.current;
    if (!canvas || !analyser) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const bufLen = analyser.frequencyBinCount;
    const data = new Uint8Array(bufLen);
    analyser.getByteFrequencyData(data);

    const W = canvas.width, H = canvas.height;
    ctx.clearRect(0, 0, W, H);

    // Background grid
    ctx.strokeStyle = 'rgba(0,255,65,0.06)';
    ctx.lineWidth = 0.5;
    for (let i = 0; i <= 10; i++) {
      ctx.beginPath(); ctx.moveTo(i * W / 10, 0); ctx.lineTo(i * W / 10, H); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, i * H / 10); ctx.lineTo(W, i * H / 10); ctx.stroke();
    }

    // Find peak
    let maxVal = 0, maxIdx = 0;
    for (let i = 0; i < bufLen; i++) { if (data[i] > maxVal) { maxVal = data[i]; maxIdx = i; } }

    // Draw bars
    const barW = W / bufLen;
    for (let i = 0; i < bufLen; i++) {
      const h = (data[i] / 255) * H;
      const hue = 120 - (data[i] / 255) * 60; // green → yellow
      ctx.fillStyle = `hsla(${hue}, 100%, 50%, ${i === maxIdx ? 1 : 0.7})`;
      ctx.fillRect(i * barW, H - h, barW - 0.5, h);
    }

    // Waterfall line at top
    ctx.strokeStyle = 'rgba(0,255,65,0.9)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let i = 0; i < bufLen; i++) {
      const x = i * barW + barW / 2;
      const y = H - (data[i] / 255) * H;
      i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    }
    ctx.stroke();

    // Peak label
    if (maxVal > 30 && audioCtxRef.current) {
      const sr = audioCtxRef.current.sampleRate;
      const freq = maxIdx * sr / (bufLen * 2);
      setPeakFreq(Math.round(freq));
      ctx.fillStyle = 'rgba(0,255,65,0.9)';
      ctx.font = '10px monospace';
      ctx.fillText(`${Math.round(freq)} Hz`, maxIdx * barW, Math.max(20, H - (maxVal / 255) * H - 5));
    }

    animRef.current = requestAnimationFrame(drawSpectrum);
  }, []);

  const startListening = async () => {
    try {
      setAudioError('');
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false } });
      streamRef.current = stream;

      const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
      audioCtxRef.current = ctx;

      const analyser = ctx.createAnalyser();
      analyser.fftSize = 2048;
      analyser.smoothingTimeConstant = smoothing;
      analyserRef.current = analyser;

      const source = ctx.createMediaStreamSource(stream);
      source.connect(analyser);
      sourceRef.current = source;

      setIsListening(true);
      animRef.current = requestAnimationFrame(drawSpectrum);
    } catch (e: any) {
      setAudioError(e?.message || 'Akses mikrofon ditolak');
    }
  };

  const stopListening = () => {
    cancelAnimationFrame(animRef.current);
    streamRef.current?.getTracks().forEach(t => t.stop());
    audioCtxRef.current?.close();
    audioCtxRef.current = null;
    analyserRef.current = null;
    setIsListening(false);
    setPeakFreq(null);
    const canvas = canvasRef.current;
    if (canvas) { const ctx = canvas.getContext('2d'); ctx?.clearRect(0, 0, canvas.width, canvas.height); }
  };

  useEffect(() => {
    if (analyserRef.current) analyserRef.current.smoothingTimeConstant = smoothing;
  }, [smoothing]);

  useEffect(() => { return () => { cancelAnimationFrame(animRef.current); streamRef.current?.getTracks().forEach(t => t.stop()); audioCtxRef.current?.close(); }; }, []);

  return (
    <div className="space-y-6 pb-12">
      {/* Tabs */}
      <div className="flex gap-2 flex-wrap">
        {(['analyzer','frequencies','bandplan'] as const).map(tab => (
          <button key={tab} onClick={() => setActiveTab(tab)}
            className={cn("px-5 py-2.5 border text-[9px] font-black uppercase tracking-widest transition-all",
              activeTab === tab ? "bg-arkha-accent text-arkha-bg border-arkha-accent" : "border-arkha-border text-arkha-muted hover:text-arkha-ink")}>
            {tab === 'analyzer' ? 'Spectrum Analyzer' : tab === 'frequencies' ? 'Frekuensi Darurat' : 'Band Plan'}
          </button>
        ))}
      </div>

      {activeTab === 'analyzer' && (
        <div className="space-y-6">
          <div className="p-6 resilient-card space-y-5">
            <div className="flex justify-between items-center flex-wrap gap-4">
              <div>
                <h3 className="text-[10px] font-black text-arkha-ink uppercase tracking-[0.2em] flex items-center gap-3">
                  <Signal className="w-5 h-5 text-cyan-400"/>{t('rf_analyzer') || 'Audio Spectrum Analyzer'}
                </h3>
                <p className="resilient-label mt-1 ml-8">Input: mikrofon perangkat · FFT real-time via Web Audio API</p>
              </div>
              <div className="flex items-center gap-3">
                {peakFreq && <span className="text-[10px] font-mono text-cyan-400 font-black">Peak: {peakFreq} Hz</span>}
                <button onClick={isListening ? stopListening : startListening}
                  className={cn("px-5 py-2.5 border text-[9px] font-black uppercase tracking-widest flex items-center gap-2 transition-all",
                    isListening ? "bg-red-500/20 border-red-500/40 text-red-400 hover:bg-red-500/30" : "bg-cyan-500/20 border-cyan-500/40 text-cyan-400 hover:bg-cyan-500/30")}>
                  {isListening ? <><MicOff className="w-3.5 h-3.5"/>Stop</> : <><Mic className="w-3.5 h-3.5"/>Mulai Analisis</>}
                </button>
              </div>
            </div>

            {audioError && (
              <div className="p-3 bg-red-500/10 border border-red-500/20 text-[10px] font-mono text-red-400 flex items-center gap-2">
                <AlertTriangle className="w-3.5 h-3.5 flex-shrink-0"/>{audioError}
              </div>
            )}

            <div className="h-64 w-full border border-arkha-border bg-black/80 relative overflow-hidden">
              <canvas ref={canvasRef} width={800} height={256} className="w-full h-full"/>
              {!isListening && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black/40">
                  <Mic className="w-10 h-10 text-cyan-400/30"/>
                  <p className="text-[10px] font-black text-arkha-muted uppercase tracking-[0.3em]">Klik "Mulai Analisis" untuk FFT real-time</p>
                  <p className="text-[9px] text-arkha-muted/60 font-mono">Arahkan perangkat ke sumber suara/sinyal radio</p>
                </div>
              )}
              {isListening && (
                <div className="absolute top-3 left-3 flex items-center gap-2 bg-black/60 px-3 py-1.5 border border-cyan-500/30">
                  <div className="w-1.5 h-1.5 bg-red-500 rounded-full animate-pulse"/>
                  <span className="text-[8px] font-black text-cyan-400 uppercase tracking-widest">LIVE FFT</span>
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <div className="flex justify-between resilient-label"><span>Smoothing</span><span className="text-arkha-ink font-black">{smoothing.toFixed(1)}</span></div>
                <input type="range" min={0} max={0.99} step={0.01} value={smoothing}
                  onChange={e => setSmoothing(parseFloat(e.target.value))} className="w-full"/>
              </div>
              <div className="p-3 bg-arkha-bg/30 border border-arkha-border text-[9px] font-mono text-arkha-muted space-y-1">
                <div>FFT Size: 2048 bins</div>
                <div>Resolusi: ~21 Hz/bin @ 44.1kHz</div>
                <div>Range: 0 – 22 kHz</div>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'frequencies' && (
        <div className="p-6 resilient-card space-y-5">
          <h3 className="text-[10px] font-black text-arkha-ink uppercase tracking-[0.2em]">Frekuensi Darurat Indonesia & Internasional</h3>
          <div className="space-y-2">
            {FREQ_REFS.map((f, i) => (
              <motion.div key={i} initial={{ opacity:0, y:4 }} animate={{ opacity:1, y:0 }} transition={{ delay:i*0.04 }}
                className="grid grid-cols-3 gap-4 p-4 bg-arkha-bg/30 border border-arkha-border hover:border-arkha-accent/20 transition-all">
                <div className={cn("text-sm font-black font-mono tracking-tight", f.color)}>{f.freq}</div>
                <div className="text-[10px] font-black text-arkha-ink uppercase tracking-tight">{f.name}</div>
                <div className="text-[9px] text-arkha-muted font-mono">{f.use}</div>
              </motion.div>
            ))}
          </div>
          <div className="p-4 bg-arkha-bg/20 border border-arkha-border text-[9px] font-mono text-arkha-muted">
            Prioritas utama: VHF Marine 156.800 (Ch.16) · Aviation 121.500 · RAPI 143.000 · LoRa 433.175
          </div>
        </div>
      )}

      {activeTab === 'bandplan' && (
        <div className="p-6 resilient-card space-y-5">
          <h3 className="text-[10px] font-black text-arkha-ink uppercase tracking-[0.2em]">Band Plan Radio Indonesia</h3>
          <div className="space-y-3">
            {BAND_PLAN.map((b, i) => (
              <div key={i} className="flex items-center gap-4 p-4 bg-arkha-bg/30 border border-arkha-border">
                <div className="w-12 text-[10px] font-black text-arkha-accent uppercase">{b.band}</div>
                <div className="w-40 text-[9px] font-mono text-arkha-muted">{b.range}</div>
                <div className="flex-1 text-[10px] text-arkha-ink">{b.use}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
