import React, { useState, useEffect } from 'react';
import { Shield, Eye, AlertTriangle, Camera, Settings, Loader2, Play, Maximize2, Activity, Bell, History } from 'lucide-react';
import { getSentinelEvents } from '../services/api';
import { cn } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';
import { useLanguage } from '../context/LanguageContext';

export default function SentinelModule() {
  const { t } = useLanguage();
  const [events, setEvents] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeCam, setActiveCam] = useState(1);

  useEffect(() => {
    const fetchEvents = async () => {
      try {
        const data = await getSentinelEvents();
        setEvents(data);
      } catch (err) {
        console.error('Failed to fetch sentinel events:', err);
      } finally {
        setIsLoading(false);
      }
    };

    fetchEvents();
    const interval = setInterval(fetchEvents, 10000);
    return () => clearInterval(interval);
  }, []);

  const [isAlarmTriggered, setIsAlarmTriggered] = useState(false);

  const handleTriggerAlarm = () => {
    setIsAlarmTriggered(true);
    setTimeout(() => setIsAlarmTriggered(false), 3000);
  };

  return (
    <div className="space-y-8 pb-12">
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Main Feed */}
        <div className="lg:col-span-3 space-y-6">
          <div className={cn(
            "aspect-video bg-black border transition-all duration-300 relative overflow-hidden group",
            isAlarmTriggered ? "border-rose-500 ring-4 ring-rose-500/20" : "border-arkha-border"
          )}>
            <div className="absolute inset-0 opacity-10 pointer-events-none grid-bg" />
            
            {isAlarmTriggered && (
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: [0, 0.4, 0] }}
                transition={{ repeat: Infinity, duration: 0.5 }}
                className="absolute inset-0 bg-rose-500 z-30 pointer-events-none"
              />
            )}

            {/* Camera Overlay */}
            <div className="absolute top-6 left-6 flex items-center gap-3 bg-black/60 backdrop-blur-md px-4 py-2 border border-arkha-border z-20">
              <div className={cn(
                "w-2 h-2",
                isAlarmTriggered ? "bg-rose-500 animate-ping" : "bg-red-500 animate-pulse shadow-[0_0_5px_rgba(239,68,68,0.5)]"
              )} />
              <span className="text-[9px] font-black text-white uppercase tracking-[0.2em]">
                {isAlarmTriggered ? `${t('alarm_active')}: ${t('sector')} 7` : `CAM-0${activeCam}: ${t('perimeter_north')}`}
              </span>
            </div>
            
            <div className="absolute top-6 right-6 text-[9px] font-mono text-arkha-muted uppercase bg-black/60 backdrop-blur-md px-4 py-2 border border-arkha-border z-20 tracking-[0.2em]">
              {new Date().toISOString().replace('T', ' ').split('.')[0]}
            </div>

            {/* AI Detection Box Simulation */}
            <motion.div 
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="absolute top-1/3 left-1/4 w-40 h-60 border-2 border-rose-500/50 z-10"
            >
              <div className="absolute -top-8 left-0 bg-rose-500 text-arkha-bg px-3 py-1 text-[8px] font-black uppercase tracking-[0.2em]">
                PERSON 98%
              </div>
              <div className="absolute inset-0 bg-rose-500/5 backdrop-blur-[1px]" />
            </motion.div>

            <div className="absolute inset-0 flex items-center justify-center">
              <div className="flex flex-col items-center gap-4">
                <Activity className="w-12 h-12 text-arkha-muted/20 animate-pulse" />
                <p className="text-arkha-muted font-black text-[10px] uppercase tracking-[0.5em] animate-pulse">
                  {t('ai_vision_stream_active')}
                </p>
              </div>
            </div>

            {/* Controls */}
            <div className="absolute bottom-6 right-6 flex gap-3 z-20">
              <button className="p-3 bg-black/60 backdrop-blur-md border border-arkha-border hover:text-rose-400 hover:border-rose-500/30 transition-all">
                <Camera className="w-5 h-5" />
              </button>
              <button className="p-3 bg-black/60 backdrop-blur-md border border-arkha-border hover:text-rose-400 hover:border-rose-500/30 transition-all">
                <Maximize2 className="w-5 h-5" />
              </button>
              <button className="p-3 bg-black/60 backdrop-blur-md border border-arkha-border hover:text-rose-400 hover:border-rose-500/30 transition-all">
                <Settings className="w-5 h-5" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((cam) => (
              <div 
                key={cam} 
                onClick={() => setActiveCam(cam)}
                className={cn(
                  "aspect-video bg-black/40 border transition-all duration-300 relative overflow-hidden group cursor-pointer",
                  activeCam === cam ? "border-rose-500/50 ring-2 ring-rose-500/10" : "border-arkha-border hover:border-rose-500/30"
                )}
              >
                <div className="absolute top-3 left-3 text-[7px] font-black text-arkha-muted uppercase bg-black/60 px-2 py-1 border border-arkha-border z-10 tracking-[0.2em]">
                  CAM-0{cam}
                </div>
                <div className="absolute inset-0 flex items-center justify-center opacity-10 group-hover:opacity-30 transition-opacity">
                  <Eye className="w-8 h-8" />
                </div>
                {activeCam === cam && (
                  <div className="absolute inset-0 bg-rose-500/5 animate-pulse" />
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Security Intelligence */}
        <div className="p-8 resilient-card flex flex-col">
          <h3 className="text-[10px] font-black text-arkha-ink uppercase tracking-[0.2em] flex items-center gap-3 mb-8">
            <Shield className="w-5 h-5 text-rose-500" />
            {t('security_intel')}
          </h3>
          
          <div className="flex-1 space-y-6 overflow-y-auto pr-2 custom-scrollbar">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="resilient-label">{t('recent_events')}</span>
                <History className="w-4 h-4 text-arkha-muted" />
              </div>
              
              <AnimatePresence mode="popLayout">
                {isLoading ? (
                  <div className="py-12 flex justify-center">
                    <Loader2 className="w-6 h-6 text-rose-500 animate-spin" />
                  </div>
                ) : (
                  events.map((event, i) => (
                    <motion.div 
                      key={event.id}
                      initial={{ x: 20, opacity: 0 }}
                      animate={{ x: 0, opacity: 1 }}
                      transition={{ delay: i * 0.1 }}
                      className="p-4 bg-arkha-bg/30 border border-arkha-border space-y-2 hover:border-rose-500/20 transition-all group"
                    >
                      <div className="flex justify-between items-center">
                        <span className="text-[8px] font-black text-rose-400 uppercase tracking-[0.2em]">{event.type}</span>
                        <span className="text-[7px] font-mono text-arkha-muted">{event.time}</span>
                      </div>
                      <div className="text-[10px] font-black text-arkha-ink group-hover:text-rose-400 transition-colors uppercase tracking-tight">{event.label}</div>
                      <p className="text-[9px] text-arkha-muted font-mono leading-relaxed uppercase tracking-tighter">
                        {event.location}
                      </p>
                    </motion.div>
                  ))
                )}
              </AnimatePresence>
            </div>

            <div className="p-5 bg-arkha-bg/30 border border-arkha-border space-y-3">
              <div className="flex justify-between items-center">
                <span className="resilient-label">{t('system_status')}</span>
                <div className="flex items-center gap-2">
                  <div className="w-1.5 h-1.5 bg-emerald-500 shadow-[0_0_5px_rgba(16,185,129,0.5)]" />
                  <span className="text-[8px] font-black text-emerald-400 uppercase tracking-[0.2em]">{t('armed')}</span>
                </div>
              </div>
              <div className="text-[10px] font-black text-arkha-ink uppercase tracking-tight">{t('ai_detection_active')}</div>
              <p className="text-[9px] text-arkha-muted font-mono leading-relaxed uppercase tracking-tighter">
                {t('nvr_processing_desc')}
              </p>
            </div>
          </div>

          <div className="mt-8 space-y-3">
            <button 
              onClick={handleTriggerAlarm}
              disabled={isAlarmTriggered}
              className={cn(
                "w-full py-4 font-black uppercase tracking-[0.3em] text-[9px] transition-all flex items-center justify-center gap-2",
                isAlarmTriggered ? "bg-rose-600 text-white animate-pulse" : "bg-rose-500 text-arkha-bg hover:bg-rose-400"
              )}
            >
              <Bell className={cn("w-4 h-4", isAlarmTriggered && "animate-bounce")} />
              {isAlarmTriggered ? t('alarm_triggered') : t('trigger_alarm')}
            </button>
            <button className="w-full py-4 bg-arkha-bg border border-arkha-border text-arkha-muted font-black uppercase tracking-[0.3em] text-[9px] hover:text-arkha-ink hover:border-arkha-border transition-all flex items-center justify-center gap-2">
              <History className="w-4 h-4" /> {t('review_footage')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
