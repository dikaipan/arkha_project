import React, { useState, useEffect } from 'react';
import { Radio, Signal, Users, MessageSquare, Zap, Send, Loader2 } from 'lucide-react';
import { getMeshMessages, sendMeshMessage } from '../services/api';
import { cn } from '../lib/utils';
import { useLanguage } from '../context/LanguageContext';

export default function PulseModule() {
  const { t } = useLanguage();
  const [messages, setMessages] = useState<any[]>([]);
  const [signalHistory, setSignalHistory] = useState<number[]>(Array(60).fill(10));
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);

  const fetchMessages = async () => {
    try {
      const data = await getMeshMessages();
      setMessages(data);
      // Derive signal activity from message count change
      setSignalHistory(prev => {
        const activity = data.length > 0 ? Math.min(90, 20 + data.length * 15) : 10;
        const jitter = Math.round(activity + ((Date.now() % 20) - 10));
        return [...prev.slice(1), Math.max(5, Math.min(95, jitter))];
      });
    } catch (err) {
      console.error('Failed to fetch mesh messages:', err);
    }
  };

  useEffect(() => {
    fetchMessages();
    const interval = setInterval(fetchMessages, 3000);
    return () => clearInterval(interval);
  }, []);

  const handleSend = async () => {
    if (!input.trim() || isSending) return;
    setIsSending(true);
    try {
      await sendMeshMessage(input);
      setInput('');
      fetchMessages();
    } catch (err) {
      console.error('Failed to send message:', err);
    } finally {
      setIsSending(false);
    }
  };
  return (
    <div className="space-y-8 pb-12">
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Signal Monitor */}
        <div className="lg:col-span-3 p-8 resilient-card space-y-8">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-arkha-accent/10 border border-arkha-accent/20">
                <Signal className="w-6 h-6 text-arkha-accent" />
              </div>
              <div>
                <h3 className="text-[10px] font-black text-arkha-ink uppercase tracking-[0.2em]">{t('mesh_signal_monitor')}</h3>
                <p className="resilient-label">{t('mesh_protocol_desc')}</p>
              </div>
            </div>
            <div className="flex gap-4 text-[8px] font-black uppercase tracking-[0.2em]">
              <span className="px-3 py-1 bg-arkha-bg/50 border border-arkha-border text-arkha-accent">SNR: 12.4dB</span>
              <span className="px-3 py-1 bg-arkha-bg/50 border border-arkha-border text-arkha-accent">RSSI: -94dBm</span>
            </div>
          </div>
          
          {/* Simulated Signal Graph */}
          <div className="h-48 w-full bg-black/40 border border-arkha-border relative overflow-hidden">
            <div className="absolute inset-0 flex items-end gap-0.5 px-4 pb-4">
              {signalHistory.map((val, i) => (
                <div 
                  key={i} 
                  className="flex-1 bg-arkha-accent/50 transition-all duration-300" 
                  style={{ height: `${val}%` }} 
                />
              ))}
            </div>
            <div className="absolute top-3 left-4 text-[8px] font-mono text-arkha-accent/50 uppercase tracking-widest">
              Signal activity (from mesh messages)
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="p-5 bg-arkha-bg/30 border border-arkha-border flex flex-col gap-1">
              <span className="resilient-label">{t('active_nodes')}</span>
              <div className="resilient-value text-arkha-ink">{new Set(messages.map((m: any) => m.from)).size}</div>
            </div>
            <div className="p-5 bg-arkha-bg/30 border border-arkha-border flex flex-col gap-1">
              <span className="resilient-label">Total Pesan</span>
              <div className="resilient-value text-arkha-ink">{messages.length}</div>
            </div>
            <div className="p-5 bg-arkha-bg/30 border border-arkha-border flex flex-col gap-1">
              <span className="resilient-label">{t('mesh_health')}</span>
              <div className="resilient-value text-arkha-accent">{messages.length > 0 ? 'AKTIF' : 'STANDBY'}</div>
            </div>
          </div>
        </div>

        {/* Node List */}
        <div className="p-8 resilient-card flex flex-col">
          <h3 className="text-[10px] font-black text-arkha-ink uppercase tracking-[0.2em] flex items-center gap-3 mb-8">
            <Users className="w-5 h-5 text-arkha-accent" />
            {t('nearby_nodes')}
          </h3>
          <div className="flex-1 space-y-3">
            {Array.from(new Set(messages.map((m: any) => m.from))).map((node: any, i) => (
              <div key={i} className="p-4 bg-arkha-bg/30 border border-arkha-border flex justify-between items-center group hover:border-arkha-accent/30 transition-all duration-200">
                <span className="text-[10px] font-black text-arkha-ink group-hover:text-arkha-accent transition-colors uppercase tracking-tight">{node}</span>
                <div className="w-1.5 h-1.5 bg-arkha-accent shadow-[0_0_5px_rgba(34,197,94,0.5)]" />
              </div>
            ))}
            {messages.length === 0 && (
              <p className="text-[9px] text-arkha-muted font-mono">Belum ada node terdeteksi</p>
            )}
          </div>
          <button className="mt-8 w-full py-3 bg-arkha-bg border border-arkha-border text-[9px] font-black uppercase tracking-[0.3em] text-arkha-muted hover:text-arkha-accent hover:border-arkha-accent transition-all duration-200">
            {t('scan_for_nodes')}
          </button>
        </div>
      </div>

      {/* Recent Messages */}
      <div className="resilient-card overflow-hidden">
        <div className="p-6 border-b border-arkha-border bg-black/20 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-arkha-accent/10 border border-arkha-accent/20">
              <MessageSquare className="w-6 h-6 text-arkha-accent" />
            </div>
            <h3 className="text-[10px] font-black text-arkha-ink uppercase tracking-[0.2em]">{t('mesh_communications')}</h3>
          </div>
          <div className="flex items-center gap-2 px-4 py-2 bg-arkha-bg/50 border border-arkha-border font-mono text-[8px] text-arkha-muted uppercase tracking-[0.2em]">
            <Zap className="w-3 h-3 text-orange-400" />
            {t('tx_power')}: 20dBm
          </div>
        </div>
        
        <div className="p-8 space-y-4 max-h-[400px] overflow-y-auto">
          {messages.map((chat, i) => (
            <div key={i} className={cn(
              "flex flex-col gap-1 max-w-[80%]",
              chat.from === 'OPERATOR' ? "ml-auto items-end" : "items-start"
            )}>
              <div className="flex items-center gap-2 px-2">
                <span className={cn("text-[8px] font-black uppercase tracking-[0.2em]", chat.from === 'OPERATOR' ? "text-arkha-accent" : "text-blue-400")}>
                  {chat.from}
                </span>
                <span className="text-[7px] text-arkha-muted font-mono">{chat.time}</span>
              </div>
              <div className={cn(
                "p-4 border text-xs leading-relaxed uppercase tracking-tighter",
                chat.from === 'OPERATOR' 
                  ? "bg-arkha-accent/10 border-arkha-accent/20 text-arkha-ink" 
                  : "bg-arkha-bg/40 border-arkha-border text-arkha-ink"
              )}>
                {chat.msg}
              </div>
            </div>
          ))}
          {messages.length === 0 && (
            <div className="flex flex-col items-center justify-center py-12 text-arkha-muted space-y-4 opacity-50">
              <Radio className="w-12 h-12 animate-pulse" />
              <p className="uppercase tracking-[0.5em] text-[10px] font-black">{t('scanning_mesh_frequencies')}</p>
            </div>
          )}
        </div>

        <div className="p-6 border-t border-arkha-border bg-black/20">
          <div className="relative flex items-center max-w-4xl mx-auto">
            <input 
              type="text" 
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSend()}
              placeholder={t('broadcast_placeholder')} 
              className="w-full bg-arkha-bg border border-arkha-border py-4 pl-6 pr-16 focus:outline-none focus:border-arkha-accent transition-all font-mono text-xs"
            />
            <button 
              onClick={handleSend}
              disabled={!input.trim() || isSending}
              className="absolute right-3 p-2.5 bg-arkha-accent text-arkha-bg hover:bg-arkha-accent/90 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
            >
              {isSending ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
