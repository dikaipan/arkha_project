import React, { useState, useEffect } from 'react';
import { Zap, Battery, Sun, Home, AlertCircle, TrendingUp, Loader2, Droplets, Thermometer, Wind, Cloud } from 'lucide-react';
import { getGridStats } from '../services/api';
import { cn } from '../lib/utils';
import { motion } from 'motion/react';
import { useLanguage } from '../context/LanguageContext';

export default function GridModule() {
  const { t } = useLanguage();
  const [stats, setStats] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const data = await getGridStats();
        setStats(data);
      } catch (err) {
        console.error('Failed to fetch grid stats:', err);
      } finally {
        setIsLoading(false);
      }
    };

    fetchStats();
    const interval = setInterval(fetchStats, 5000);
    return () => clearInterval(interval);
  }, []);

  const [isOptimizing, setIsOptimizing] = useState(false);

  const handleOptimize = async () => {
    setIsOptimizing(true);
    try {
      // Re-fetch latest stats to simulate optimization
      const data = await getGridStats();
      setStats(data);
      await new Promise(r => setTimeout(r, 1000));
    } catch {}
    setIsOptimizing(false);
  };

  if (isLoading || !stats) {
    return (
      <div className="h-96 flex flex-col items-center justify-center gap-4">
        <Loader2 className="w-10 h-10 text-emerald-400 animate-spin" />
        <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-[0.3em] animate-pulse">{t('initializing')}...</span>
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-12">
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Power Flow */}
        <div className="lg:col-span-3 p-8 resilient-card space-y-12 relative overflow-hidden">
          {isOptimizing && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-arkha-bg/20 backdrop-blur-[2px] z-20">
              <Loader2 className="w-10 h-10 text-emerald-400 animate-spin" />
              <span className="text-[10px] font-black text-emerald-400 uppercase tracking-[0.3em] animate-pulse">{t('optimizing')}</span>
            </div>
          )}
          
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-emerald-500/10 border border-emerald-500/20">
                <Zap className="w-6 h-6 text-emerald-400" />
              </div>
              <div>
                <h3 className="text-[10px] font-black text-arkha-ink uppercase tracking-[0.2em]">{t('energy_grid_monitor')}</h3>
                <p className="resilient-label">{t('energy_source_desc')}</p>
              </div>
            </div>
            <div className="px-4 py-2 bg-arkha-bg/50 border border-arkha-border font-mono text-[8px] text-arkha-muted uppercase tracking-[0.2em]">
              {t('grid_status')}: <span className="text-emerald-400 font-black">{t('stable')}</span>
            </div>
          </div>

          {/* Power Flow Visualization */}
          <div className="flex flex-col md:flex-row justify-around items-center py-12 relative gap-12 md:gap-0">
            <motion.div 
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              className="flex flex-col items-center gap-4 z-10"
            >
              <div className="p-6 bg-emerald-500/10 border border-emerald-500/20">
                <Sun className="w-10 h-10 text-emerald-400" />
              </div>
              <div className="text-center">
                <span className="resilient-label block mb-1">{t('solar_array')}</span>
                <span className="text-2xl font-black text-emerald-400">+{stats.solar}W</span>
              </div>
            </motion.div>

            <div className="hidden md:block flex-1 h-px bg-arkha-border relative mx-8">
              <div className="absolute inset-0 bg-emerald-500/50 animate-pulse h-full w-1/2" />
            </div>

            <motion.div 
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.1 }}
              className="flex flex-col items-center gap-4 z-10"
            >
              <div className="p-6 bg-blue-500/10 border border-blue-500/20">
                <Battery className="w-10 h-10 text-blue-400" />
              </div>
              <div className="text-center">
                <span className="resilient-label block mb-1">{t('battery_bank')}</span>
                <span className="text-2xl font-black text-blue-400">{stats.battery}%</span>
                <span className="text-[8px] text-arkha-muted font-mono block tracking-tight">2.4kWh</span>
              </div>
            </motion.div>

            <div className="hidden md:block flex-1 h-px bg-arkha-border relative mx-8">
              <div className="absolute inset-0 bg-rose-500/50 animate-pulse h-full w-1/2 right-0" />
            </div>

            <motion.div 
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.2 }}
              className="flex flex-col items-center gap-4 z-10"
            >
              <div className="p-6 bg-rose-500/10 border border-rose-500/20">
                <Home className="w-10 h-10 text-rose-400" />
              </div>
              <div className="text-center">
                <span className="resilient-label block mb-1">{t('system_load')}</span>
                <span className="text-2xl font-black text-rose-400">-{stats.load}W</span>
              </div>
            </motion.div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="p-6 bg-arkha-bg/30 border border-arkha-border flex flex-col gap-1">
              <span className="resilient-label">{t('daily_yield')}</span>
              <div className="resilient-value text-arkha-ink">{((stats.solar * 5) / 1000).toFixed(1)} kWh</div>
            </div>
            <div className="p-6 bg-arkha-bg/30 border border-arkha-border flex flex-col gap-1">
              <span className="resilient-label">{t('peak_power')}</span>
              <div className="resilient-value text-arkha-ink">{stats.solar + 160} W</div>
            </div>
            <div className="p-6 bg-arkha-bg/30 border border-arkha-border flex flex-col gap-1">
              <span className="resilient-label">{t('time_to_empty')}</span>
              <div className="resilient-value text-arkha-ink">{((stats.battery * 2.4) / (stats.load / 1000)).toFixed(1)} hrs</div>
            </div>
          </div>
        </div>

        {/* IoT Sensors */}
        <div className="p-8 resilient-card flex flex-col">
          <h3 className="text-[10px] font-black text-arkha-ink uppercase tracking-[0.2em] flex items-center gap-3 mb-8">
            <TrendingUp className="w-5 h-5 text-emerald-400" />
            {t('iot_sensor_array')}
          </h3>
          <div className="flex-1 space-y-4">
            {[
              { label: t('water_tank'), value: `${stats.battery || 88}%`, status: (stats.battery||88) > 30 ? t('optimal') : 'WARNING', icon: Droplets, color: 'text-blue-400' },
              { label: t('ambient_temp'), value: `${24 + Math.floor((stats.load||50)/20)}°C`, status: t('normal'), icon: Thermometer, color: 'text-orange-400' },
              { label: t('humidity'), value: '65%', status: t('normal'), icon: Wind, color: 'text-emerald-400' },
              { label: t('air_quality'), value: t('good'), status: t('optimal'), icon: Cloud, color: 'text-indigo-400' },
            ].map((sensor, i) => (
              <div key={i} className="group cursor-pointer">
                <div className="flex items-center justify-between p-4 bg-arkha-bg/30 border border-arkha-border hover:border-emerald-500/30 transition-all duration-200">
                  <div className="flex items-center gap-3">
                    <div className={cn("p-2 bg-arkha-bg border border-arkha-border", sensor.color)}>
                      <sensor.icon className="w-4 h-4" />
                    </div>
                    <div className="flex flex-col">
                      <span className="resilient-label">{sensor.label}</span>
                      <span className="text-xs font-black text-arkha-ink uppercase tracking-tight">{sensor.value}</span>
                    </div>
                  </div>
                  <span className="text-[8px] font-black px-2 py-1 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 uppercase tracking-[0.2em]">
                    {sensor.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
          
          <div className="mt-8 space-y-3">
            <button 
              onClick={handleOptimize}
              disabled={isOptimizing}
              className="w-full py-3 bg-emerald-500 text-arkha-bg font-black uppercase tracking-[0.3em] text-[9px] hover:bg-emerald-400 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {isOptimizing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Zap className="w-4 h-4" />}
              {isOptimizing ? t('optimizing') : t('optimize_grid')}
            </button>
          </div>

          <div className="mt-6 p-5 bg-yellow-500/5 border border-yellow-500/20 flex items-start gap-4">
            <div className="p-2 bg-yellow-500/10">
              <AlertCircle className="w-4 h-4 text-yellow-500" />
            </div>
            <p className="text-[8px] font-black text-arkha-muted leading-relaxed uppercase tracking-[0.2em]">
              {t('maintenance_alert')} <span className="text-yellow-500">4 {t('days')}</span>.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
