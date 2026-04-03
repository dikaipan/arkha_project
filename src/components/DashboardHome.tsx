import React from 'react';
import { 
  LayoutDashboard, 
  Bot, 
  Radio, 
  Map as MapIcon, 
  Activity, 
  Library, 
  GraduationCap, 
  Zap, 
  Shield, 
  Network,
  ArrowUpRight,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Package,
  Wind,
  BookOpen,
  Calculator,
  ClipboardCheck
} from 'lucide-react';
import { motion } from 'motion/react';
import { cn } from '../lib/utils';
import { ModuleId } from '../types';
import { useLanguage } from '../context/LanguageContext';

interface DashboardHomeProps {
  onNavigate: (id: ModuleId) => void;
}

const MODULES = [
  { id: 'ai', label: 'ai', icon: Bot, desc: 'ai_desc', status: 'READY', color: 'text-arkha-accent' },
  { id: 'pulse', label: 'pulse', icon: Radio, desc: 'pulse_desc', status: 'ACTIVE', color: 'text-blue-400' },
  { id: 'atlas', label: 'atlas', icon: MapIcon, desc: 'atlas_desc', status: 'READY', color: 'text-orange-400' },
  { id: 'medis', label: 'medis', icon: Activity, desc: 'medis_desc', status: 'READY', color: 'text-red-400' },
  { id: 'vault', label: 'vault', icon: Library, desc: 'vault_desc', status: 'READY', color: 'text-purple-400' },
  { id: 'logistics', label: 'logistics', icon: Package, desc: 'logistics_desc', status: 'READY', color: 'text-emerald-400' },
  { id: 'atmos', label: 'atmos', icon: Wind, desc: 'atmos_desc', status: 'READY', color: 'text-cyan-400' },
  { id: 'logbook', label: 'logbook', icon: BookOpen, desc: 'logbook_desc', status: 'READY', color: 'text-amber-400' },
  { id: 'calc', label: 'calc', icon: Calculator, desc: 'calc_desc', status: 'READY', color: 'text-violet-400' },
  { id: 'sop', label: 'sop', icon: ClipboardCheck, desc: 'sop_desc', status: 'READY', color: 'text-rose-400' },
  { id: 'morse', label: 'morse', icon: Radio, desc: 'morse_desc', status: 'READY', color: 'text-cyan-400' },
  { id: 'akademi', label: 'akademi', icon: GraduationCap, desc: 'akademi_desc', status: 'READY', color: 'text-yellow-400' },
  { id: 'spectra', label: 'spectra', icon: Zap, desc: 'spectra_desc', status: 'SCANNING', color: 'text-cyan-400' },
  { id: 'grid', label: 'grid', icon: Zap, desc: 'grid_desc', status: 'OPTIMAL', color: 'text-emerald-400' },
  { id: 'sentinel', label: 'sentinel', icon: Shield, desc: 'sentinel_desc', status: 'ARMED', color: 'text-rose-400' },
  { id: 'nexus', label: 'nexus', icon: Network, desc: 'nexus_desc', status: 'CONNECTED', color: 'text-indigo-400' },
] as const;

export default function DashboardHome({ onNavigate }: DashboardHomeProps) {
  const { t } = useLanguage();
  return (
    <div className="space-y-8 pb-12">
      {/* Hero Section - Bento Grid Style */}
      <section className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        <div className="lg:col-span-3 p-10 resilient-card relative overflow-hidden group">
          <div className="absolute -top-12 -right-12 p-4 opacity-[0.02] group-hover:opacity-[0.05] transition-opacity duration-700">
            <LayoutDashboard className="w-96 h-96 text-arkha-accent" />
          </div>
          <div className="relative z-10">
            <div className="flex items-center gap-3 mb-6">
              <div className="px-3 py-1 bg-arkha-accent/10 border border-arkha-accent/20 text-[9px] font-black text-arkha-accent uppercase tracking-widest">
                {t('system_operational')}
              </div>
              <div className="px-3 py-1 bg-blue-500/10 border border-blue-500/20 text-[9px] font-black text-blue-400 uppercase tracking-widest">
                Mesh v2.4
              </div>
            </div>
            <h3 className="text-5xl font-black mb-4 text-arkha-ink tracking-tighter leading-none">
              {t('resilient_infra')} <br/>
              <span className="text-arkha-accent">{t('command_center')}</span>
            </h3>
            <p className="text-arkha-muted max-w-2xl mb-8 text-base font-medium leading-relaxed">
              {t('resilient_mode_desc')}
            </p>
            <div className="flex flex-wrap gap-4">
              <div className="flex items-center gap-3 px-5 py-3 bg-arkha-bg/50 border border-arkha-border">
                <div className="p-2 bg-arkha-accent/10 border border-arkha-accent/20">
                  <CheckCircle2 className="w-4 h-4 text-arkha-accent" />
                </div>
                <div className="flex flex-col">
                  <span className="resilient-label">{t('local_storage')}</span>
                  <span className="resilient-value text-arkha-ink">1.2TB / 2.0TB</span>
                </div>
              </div>
              <div className="flex items-center gap-3 px-5 py-3 bg-arkha-bg/50 border border-arkha-border">
                <div className="p-2 bg-blue-500/10 border border-blue-500/20">
                  <Radio className="w-4 h-4 text-blue-400" />
                </div>
                <div className="flex flex-col">
                  <span className="resilient-label">{t('lora_mesh')}</span>
                  <span className="resilient-value text-blue-400">STABLE (98%)</span>
                </div>
              </div>
              <div className="flex items-center gap-3 px-5 py-3 bg-arkha-bg/50 border border-arkha-border">
                <div className="p-2 bg-orange-500/10 border border-orange-500/20">
                  <Zap className="w-4 h-4 text-orange-400" />
                </div>
                <div className="flex flex-col">
                  <span className="resilient-label">{t('solar_input')}</span>
                  <span className="resilient-value text-orange-400">420W (PEAK)</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="p-8 resilient-card flex flex-col">
          <h4 className="text-[10px] font-black text-arkha-ink uppercase tracking-[0.2em] flex items-center gap-2 mb-6">
            <AlertTriangle className="w-4 h-4 text-yellow-500" />
            {t('system_alerts')}
          </h4>
          <div className="flex-1 space-y-3">
            {[
              { msg: t('alert_interference'), time: `2m ${t('ago')}`, type: 'warning' },
              { msg: t('alert_node_disconnected'), time: `15m ${t('ago')}`, type: 'error' },
              { msg: t('alert_backup_success'), time: `1h ${t('ago')}`, type: 'info' },
            ].map((alert, i) => (
              <div key={i} className="group cursor-pointer">
                <div className="flex justify-between items-start gap-3 p-4 bg-arkha-bg/30 border border-arkha-border hover:border-arkha-accent/30 transition-all duration-200">
                  <div className="flex flex-col">
                    <span className="text-[11px] font-bold leading-tight text-arkha-ink group-hover:text-arkha-accent transition-colors">{alert.msg}</span>
                    <span className="resilient-label flex items-center gap-1 mt-2">
                      <Clock className="w-3 h-3" /> {alert.time}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
          <button className="mt-6 w-full py-3 bg-arkha-bg border border-arkha-border text-[9px] font-black uppercase tracking-[0.3em] text-arkha-muted hover:text-arkha-accent hover:border-arkha-accent transition-all duration-200">
            {t('view_all_logs')}
          </button>
        </div>
      </section>

      {/* Modules Grid */}
      <section>
        <div className="flex items-center justify-between mb-8">
          <h3 className="text-[10px] font-black text-arkha-muted uppercase tracking-[0.4em]">{t('operational_modules')}</h3>
          <div className="h-px flex-1 mx-6 bg-arkha-border" />
          <span className="resilient-label">13 {t('active_modules')}</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5 gap-6">
          {MODULES.map((module) => (
            <motion.button
              key={module.id}
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => onNavigate(module.id as ModuleId)}
              className="p-6 resilient-card text-left group relative flex flex-col justify-between min-h-[220px]"
            >
              <div className="flex justify-between items-start mb-6">
                <div className={cn("p-3 bg-arkha-bg border border-arkha-border group-hover:border-arkha-accent/30 transition-all duration-300", module.color)}>
                  <module.icon className="w-6 h-6" />
                </div>
                <div className="p-1 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                  <ArrowUpRight className="w-4 h-4 text-arkha-accent" />
                </div>
              </div>
              <div>
                <h4 className="font-black text-base text-arkha-ink mb-2 group-hover:text-arkha-accent transition-colors tracking-tight">
                  {t(module.label)}
                </h4>
                <p className="text-[11px] text-arkha-muted font-medium leading-relaxed uppercase tracking-tighter">
                  {t(module.desc)}
                </p>
              </div>
              <div className="mt-4 pt-4 border-t border-arkha-border/50 flex items-center justify-between">
                 <span className={cn("text-[8px] font-black px-2 py-0.5 border uppercase tracking-widest", 
                   module.status === 'READY' || module.status === 'ACTIVE' || module.status === 'OPTIMAL' || module.status === 'ARMED' || module.status === 'CONNECTED'
                    ? "border-arkha-accent/20 bg-arkha-accent/5 text-arkha-accent" 
                    : "border-yellow-500/20 bg-yellow-500/5 text-yellow-500"
                 )}>
                   {module.status}
                 </span>
                 <div className="w-1 h-1 bg-arkha-accent animate-pulse" />
              </div>
            </motion.button>
          ))}
        </div>
      </section>
    </div>
  );
}

