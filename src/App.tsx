/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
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
  Menu, 
  X,
  Settings,
  Power,
  Cpu,
  Signal,
  Battery,
  Package,
  Wind,
  Globe,
  Loader2,
  BookOpen,
  Calculator,
  ClipboardCheck,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from './lib/utils';
import { ModuleId, SystemStatus } from './types';
import { useLanguage } from './context/LanguageContext';

// Components
import DashboardHome from './components/DashboardHome';
import AICommand from './components/AICommand';
import PulseModule from './components/PulseModule';
import AtlasModule from './components/AtlasModule';
import MedisModule from './components/MedisModule';
import VaultModule from './components/VaultModule';
import AkademiModule from './components/AkademiModule';
import SpectraModule from './components/SpectraModule';
import GridModule from './components/GridModule';
import SentinelModule from './components/SentinelModule';
import NexusModule from './components/NexusModule';
import LogisticsModule from './components/LogisticsModule';
import AtmosModule from './components/AtmosModule';
import LogBookModule from './components/LogBookModule';
import CalcModule from './components/CalcModule';
import SOPModule from './components/SOPModule';
import MorseModule from './components/MorseModule';
import LoginPage from './components/LoginPage';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'dashboard', icon: LayoutDashboard },
  { id: 'ai', label: 'ai', icon: Bot },
  { id: 'pulse', label: 'pulse', icon: Radio },
  { id: 'atlas', label: 'atlas', icon: MapIcon },
  { id: 'medis', label: 'medis', icon: Activity },
  { id: 'vault', label: 'vault', icon: Library },
  { id: 'logistics', label: 'logistics', icon: Package },
  { id: 'atmos', label: 'atmos', icon: Wind },
  { id: 'akademi', label: 'akademi', icon: GraduationCap },
  { id: 'spectra', label: 'spectra', icon: Signal },
  { id: 'grid', label: 'grid', icon: Zap },
  { id: 'sentinel', label: 'sentinel', icon: Shield },
  { id: 'nexus', label: 'nexus', icon: Network },
  { id: 'logbook', label: 'logbook', icon: BookOpen },
  { id: 'calc', label: 'calc', icon: Calculator },
  { id: 'sop', label: 'sop', icon: ClipboardCheck },
  { id: 'morse', label: 'morse', icon: Radio },
] as const;

import { getSystemStatus } from './services/api';

import { AuthProvider, useAuth } from './context/AuthContext';

function AppContent() {
  const { user, loading, logout } = useAuth();
  const { language, setLanguage, t } = useLanguage();
  const [activeModule, setActiveModule] = useState<ModuleId>('dashboard');
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [systemStatus, setSystemStatus] = useState<any>({
    online: true,
    latency: 0,
    load: 0,
    battery: 0,
    uptime: 0,
    node: 'ARKHA-BOOTING'
  });

  // Fetch real system status from backend
  useEffect(() => {
    const fetchStatus = async () => {
      try {
        const status = await getSystemStatus();
        setSystemStatus(status);
      } catch (err) {
        console.error('Failed to sync with ARKHA server:', err);
      }
    };

    fetchStatus();
    const interval = setInterval(fetchStatus, 5000);
    return () => clearInterval(interval);
  }, []);

  const formatUptime = (seconds: number) => {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = Math.floor(seconds % 60);
    return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const renderModule = () => {
    switch (activeModule) {
      case 'dashboard': return <DashboardHome onNavigate={setActiveModule} />;
      case 'ai': return <AICommand />;
      case 'pulse': return <PulseModule />;
      case 'atlas': return <AtlasModule />;
      case 'medis': return <MedisModule />;
      case 'vault': return <VaultModule />;
      case 'akademi': return <AkademiModule />;
      case 'spectra': return <SpectraModule />;
      case 'grid': return <GridModule />;
      case 'sentinel': return <SentinelModule />;
      case 'nexus': return <NexusModule />;
      case 'logistics': return <LogisticsModule />;
      case 'atmos': return <AtmosModule />;
      case 'logbook': return <LogBookModule />;
      case 'calc': return <CalcModule />;
      case 'sop': return <SOPModule />;
      case 'morse': return <MorseModule />;
      default: return <DashboardHome onNavigate={setActiveModule} />;
    }
  };

  if (loading) {
    return (
      <div className="h-screen bg-arkha-bg flex flex-col items-center justify-center gap-6 font-mono">
        <div className="scanline pointer-events-none" />
        <Loader2 className="w-12 h-12 text-arkha-accent animate-spin" />
        <span className="text-[10px] font-black text-arkha-accent uppercase tracking-[0.5em] animate-pulse">
          {t('initializing_system') || 'INITIALIZING SYSTEM...'}
        </span>
      </div>
    );
  }

  if (!user) {
    return <LoginPage />;
  }

  return (
    <div className="flex h-screen bg-arkha-bg text-arkha-ink overflow-hidden font-sans selection:bg-arkha-accent selection:text-arkha-bg">
      {/* Scanline Effect */}
      <div className="scanline pointer-events-none" />
      
      {/* Sidebar */}
      <aside 
        className={cn(
          "fixed inset-y-0 left-0 z-50 w-72 bg-arkha-surface border-r border-arkha-border transition-transform duration-300 ease-in-out lg:relative lg:translate-x-0 shadow-[20px_0_40px_rgba(0,0,0,0.8)]",
          !isSidebarOpen && "-translate-x-full lg:hidden"
        )}
      >
        <div className="flex flex-col h-full">
          {/* Logo */}
          <div className="p-8 border-b border-arkha-border flex items-center justify-between bg-black/40">
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 bg-arkha-accent flex items-center justify-center shadow-[0_0_15px_rgba(0,255,65,0.3)]">
                <Power className="w-6 h-6 text-arkha-bg" />
              </div>
              <div>
                <h1 className="text-2xl font-black tracking-tighter text-arkha-ink leading-none">ARKHA</h1>
                <p className="resilient-label mt-1">Resilient OS v1.0</p>
              </div>
            </div>
            <button onClick={() => setIsSidebarOpen(false)} className="lg:hidden text-arkha-muted hover:text-arkha-accent">
              <X className="w-6 h-6" />
            </button>
          </div>

          {/* User Profile */}
          <div className="px-8 py-6 border-b border-arkha-border bg-black/20 flex items-center gap-4">
            <div className="w-10 h-10 border border-arkha-border overflow-hidden bg-arkha-bg flex items-center justify-center">
              <span className="text-sm font-black text-arkha-accent">
                {user.displayName?.charAt(0).toUpperCase() || 'U'}
              </span>
            </div>
            <div className="flex flex-col min-w-0">
              <span className="text-[10px] font-black text-arkha-ink truncate uppercase tracking-tight">{user.displayName || 'AUTHORIZED USER'}</span>
              <span className="text-[8px] text-arkha-accent font-black uppercase tracking-widest">{user.role || 'user'}</span>
            </div>
          </div>

          {/* Navigation */}
          <nav className="flex-1 overflow-y-auto py-6 px-4 space-y-1">
            {NAV_ITEMS.map((item) => (
              <button
                key={item.id}
                onClick={() => setActiveModule(item.id)}
                className={cn(
                  "w-full flex items-center gap-3 px-4 py-3 transition-all duration-200 group text-[11px] font-bold uppercase tracking-widest",
                  activeModule === item.id 
                    ? "bg-arkha-accent text-arkha-bg shadow-[0_0_20px_rgba(0,255,65,0.2)]" 
                    : "text-arkha-muted hover:text-arkha-ink hover:bg-arkha-accent/5"
                )}
              >
                <item.icon className={cn("w-4 h-4 transition-transform duration-200 group-hover:scale-110", activeModule === item.id ? "text-arkha-bg" : "text-arkha-muted group-hover:text-arkha-accent")} />
                {t(item.label)}
              </button>
            ))}
          </nav>

          {/* System Stats Footer */}
          <div className="p-6 border-t border-arkha-border bg-black/40 font-mono text-[9px] space-y-4">
            <div className="flex justify-between items-center">
              <span className="resilient-label">{t('core_status')}</span>
              <span className="text-arkha-accent flex items-center gap-1.5 font-bold">
                <div className="w-1.5 h-1.5 bg-arkha-accent animate-pulse shadow-[0_0_8px_rgba(0,255,65,0.8)]" />
                {t('nominal')}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="flex flex-col gap-1 p-2 bg-arkha-bg/50 border border-arkha-border">
                <div className="flex items-center gap-1.5 text-arkha-muted">
                  <Cpu className="w-3 h-3" />
                  <span>{t('load')}</span>
                </div>
                <span className="text-xs text-arkha-ink font-bold">{systemStatus.load}%</span>
              </div>
              <div className="flex flex-col gap-1 p-2 bg-arkha-bg/50 border border-arkha-border">
                <div className="flex items-center gap-1.5 text-arkha-muted">
                  <Signal className="w-3 h-3" />
                  <span>{t('latency')}</span>
                </div>
                <span className="text-xs text-arkha-ink font-bold">{systemStatus.latency}ms</span>
              </div>
              <div className="flex flex-col gap-1 p-2 bg-arkha-bg/50 border border-arkha-border">
                <div className="flex items-center gap-1.5 text-arkha-muted">
                  <Battery className="w-3 h-3" />
                  <span>{t('power')}</span>
                </div>
                <span className="text-xs text-arkha-ink font-bold">{systemStatus.battery}%</span>
              </div>
              <div className="flex flex-col gap-1 p-2 bg-arkha-bg/50 border border-arkha-border">
                <div className="flex items-center gap-1.5 text-arkha-muted">
                  <Network className="w-3 h-3" />
                  <span>{t('mesh')}</span>
                </div>
                <span className="text-xs text-arkha-ink font-bold">12 NODES</span>
              </div>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 relative overflow-hidden grid-bg">
        {/* Header */}
        <header className="h-14 border-b border-arkha-border bg-arkha-bg/95 backdrop-blur-md flex items-center justify-between px-6 z-10">
          <div className="flex items-center gap-4">
            <button 
              onClick={() => setIsSidebarOpen(true)} 
              className={cn("lg:hidden text-arkha-muted hover:text-arkha-ink", isSidebarOpen && "hidden")}
            >
              <Menu className="w-6 h-6" />
            </button>
            <div className="flex flex-col">
              <span className="resilient-label leading-none">{t('current_module')}</span>
              <h2 className="text-sm font-black tracking-[0.2em] uppercase text-arkha-accent mt-0.5">
                {t(NAV_ITEMS.find(n => n.id === activeModule)?.label || '')}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-4">
            {/* Language Switcher */}
            <div className="flex items-center bg-arkha-surface border border-arkha-border p-0.5">
              <button 
                onClick={() => setLanguage('en')}
                className={cn(
                  "px-3 py-1 text-[9px] font-black uppercase tracking-widest transition-all",
                  language === 'en' ? "bg-arkha-accent text-arkha-bg" : "text-arkha-muted hover:text-arkha-ink"
                )}
              >
                EN
              </button>
              <button 
                onClick={() => setLanguage('id')}
                className={cn(
                  "px-3 py-1 text-[9px] font-black uppercase tracking-widest transition-all",
                  language === 'id' ? "bg-arkha-accent text-arkha-bg" : "text-arkha-muted hover:text-arkha-ink"
                )}
              >
                ID
              </button>
            </div>

            <div className="hidden md:flex items-center gap-4 px-4 py-1.5 border border-arkha-border font-mono text-[10px]">
              <span className="text-arkha-muted uppercase tracking-widest">{t('uptime')}: <span className="text-arkha-ink">{formatUptime(systemStatus.uptime)}</span></span>
              <span className="text-arkha-border">|</span>
              <span className="text-arkha-muted uppercase tracking-widest">{t('node')}: <span className="text-arkha-ink">{systemStatus.node}</span></span>
            </div>
            <button 
              onClick={() => logout()}
              className="p-2 text-arkha-muted hover:text-red-500 transition-colors"
              title={t('logout') || 'LOGOUT'}
            >
              <Settings className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Module Viewport */}
        <div className="flex-1 overflow-y-auto p-6 relative">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeModule}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
              className="h-full"
            >
              {renderModule()}
            </motion.div>
          </AnimatePresence>
        </div>
      </main>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}

