/**
 * ARKHA Offline Login
 * PIN-based authentication - No internet required
 */

import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { Power, Shield, Loader2, AlertTriangle, User as UserIcon, Lock, Save, Eye, EyeOff } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { getAllUsers, User } from '../lib/db';

export default function LoginPage() {
  const { user, isFirstRun, login, setupFirstUser } = useAuth();
  const { t } = useLanguage();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showPin, setShowPin] = useState(false);
  const [existingUsers, setExistingUsers] = useState<User[]>([]);

  // Form state
  const [displayName, setDisplayName] = useState('');
  const [pin, setPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [selectedUser, setSelectedUser] = useState<User | null>(null);

  // Load existing users for login screen
  useEffect(() => {
    async function loadUsers() {
      if (!isFirstRun) {
        const users = await getAllUsers();
        setExistingUsers(users);
        if (users.length === 1) {
          setSelectedUser(users[0]);
        }
      }
    }
    loadUsers();
  }, [isFirstRun]);

  const handleSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!displayName.trim()) {
      setError(t('enter_name') || 'Please enter your name');
      return;
    }

    if (pin.length < 4) {
      setError(t('pin_min_length') || 'PIN must be at least 4 digits');
      return;
    }

    if (pin !== confirmPin) {
      setError(t('pin_mismatch') || 'PINs do not match');
      return;
    }

    setIsLoading(true);
    try {
      await setupFirstUser(displayName.trim(), pin);
    } catch (err) {
      setError(t('setup_failed') || 'Setup failed. Please try again.');
      setIsLoading(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!selectedUser) {
      setError(t('select_user') || 'Please select a user');
      return;
    }

    if (!pin) {
      setError(t('enter_pin') || 'Please enter your PIN');
      return;
    }

    setIsLoading(true);
    try {
      await login(selectedUser.displayName, pin);
    } catch (err) {
      setError(t('invalid_pin') || 'Invalid PIN. Please try again.');
      setIsLoading(false);
    }
  };

  // Setup screen for first run
  if (isFirstRun) {
    return (
      <div className="min-h-screen bg-arkha-bg flex items-center justify-center p-6 relative overflow-hidden font-mono selection:bg-arkha-accent selection:text-arkha-bg">
        <div className="scanline pointer-events-none" />
        <div className="absolute inset-0 grid-bg opacity-20 pointer-events-none" />

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative w-full max-w-md resilient-card p-10 space-y-8 bg-arkha-surface/80 backdrop-blur-xl"
        >
          <div className="text-center space-y-4">
            <div className="inline-flex items-center justify-center w-16 h-16 bg-arkha-accent border border-arkha-accent/30 shadow-[0_0_30px_rgba(0,255,65,0.2)]">
              <Save className="w-8 h-8 text-arkha-bg" />
            </div>
            <div>
              <h1 className="text-2xl font-black tracking-tighter text-arkha-ink">ARKHA</h1>
              <p className="resilient-label mt-1 tracking-[0.3em]">{t('initial_setup') || 'INITIAL SETUP'}</p>
            </div>
          </div>

          <div className="p-4 bg-arkha-bg/50 border border-arkha-border space-y-2">
            <p className="text-[10px] text-arkha-muted leading-relaxed uppercase tracking-tight">
              {t('setup_desc') || 'CREATE YOUR LOCAL USER PROFILE. THIS WORKS ENTIRELY OFFLINE - NO INTERNET REQUIRED.'}
            </p>
          </div>

          <form onSubmit={handleSetup} className="space-y-6">
            {error && (
              <div className="p-3 bg-red-500/10 border border-red-500/30 flex items-center gap-3 text-red-500">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span className="text-[9px] font-black uppercase tracking-widest">{error}</span>
              </div>
            )}

            <div className="space-y-2">
              <label className="text-[9px] font-black text-arkha-muted uppercase tracking-widest">
                {t('display_name') || 'DISPLAY NAME'}
              </label>
              <div className="relative">
                <UserIcon className="w-4 h-4 text-arkha-muted absolute left-4 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder={t('name_placeholder') || 'Enter your name'}
                  className="w-full bg-arkha-bg border border-arkha-border py-4 pl-12 pr-4 text-xs font-black uppercase tracking-widest focus:outline-none focus:border-arkha-accent transition-all"
                  autoComplete="name"
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-[9px] font-black text-arkha-muted uppercase tracking-widest">
                {t('pin_code') || 'PIN CODE'}
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-arkha-muted absolute left-4 top-1/2 -translate-y-1/2" />
                <input
                  type={showPin ? 'text' : 'password'}
                  value={pin}
                  onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="****"
                  maxLength={6}
                  inputMode="numeric"
                  className="w-full bg-arkha-bg border border-arkha-border py-4 pl-12 pr-12 text-xs font-black uppercase tracking-[0.5em] focus:outline-none focus:border-arkha-accent transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPin(!showPin)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-arkha-muted hover:text-arkha-ink transition-colors"
                >
                  {showPin ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-[9px] font-black text-arkha-muted uppercase tracking-widest">
                {t('confirm_pin') || 'CONFIRM PIN'}
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-arkha-muted absolute left-4 top-1/2 -translate-y-1/2" />
                <input
                  type={showPin ? 'text' : 'password'}
                  value={confirmPin}
                  onChange={(e) => setConfirmPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="****"
                  maxLength={6}
                  inputMode="numeric"
                  className="w-full bg-arkha-bg border border-arkha-border py-4 pl-12 pr-4 text-xs font-black uppercase tracking-[0.5em] focus:outline-none focus:border-arkha-accent transition-all"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-5 bg-arkha-accent text-arkha-bg font-black uppercase tracking-[0.3em] text-xs hover:bg-arkha-accent/90 transition-all flex items-center justify-center gap-3 disabled:opacity-50"
            >
              {isLoading ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <Shield className="w-5 h-5" />
              )}
              {isLoading ? (t('creating') || 'CREATING...') : (t('create_account') || 'CREATE ACCOUNT')}
            </button>
          </form>

          <div className="pt-4 border-t border-arkha-border text-[8px] font-black text-arkha-muted uppercase tracking-[0.2em] text-center">
            {t('offline_notice') || '100% OFFLINE • NO DATA SENT TO SERVERS'}
          </div>
        </motion.div>
      </div>
    );
  }

  // Login screen for existing users
  return (
    <div className="min-h-screen bg-arkha-bg flex items-center justify-center p-6 relative overflow-hidden font-mono selection:bg-arkha-accent selection:text-arkha-bg">
      <div className="scanline pointer-events-none" />
      <div className="absolute inset-0 grid-bg opacity-20 pointer-events-none" />

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative w-full max-w-md resilient-card p-10 space-y-8 bg-arkha-surface/80 backdrop-blur-xl"
      >
        <div className="text-center space-y-4">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-arkha-accent border border-arkha-accent/30 shadow-[0_0_30px_rgba(0,255,65,0.2)]">
            <Power className="w-8 h-8 text-arkha-bg" />
          </div>
          <div>
            <h1 className="text-2xl font-black tracking-tighter text-arkha-ink">ARKHA</h1>
            <p className="resilient-label mt-1 tracking-[0.3em]">{t('resilient_os') || 'RESILIENT OS v1.0'}</p>
          </div>
        </div>

        <div className="p-4 bg-arkha-bg/50 border border-arkha-border space-y-2">
          <div className="flex items-center gap-3 text-arkha-accent">
            <Shield className="w-4 h-4" />
            <span className="text-[10px] font-black uppercase tracking-widest">{t('secure_access') || 'SECURE ACCESS'}</span>
          </div>
          <p className="text-[10px] text-arkha-muted leading-relaxed uppercase tracking-tight">
            {t('login_desc') || 'AUTHENTICATION REQUIRED. ENTER YOUR PIN TO ACCESS.'}
          </p>
        </div>

        <form onSubmit={handleLogin} className="space-y-6">
          {error && (
            <div className="p-3 bg-red-500/10 border border-red-500/30 flex items-center gap-3 text-red-500">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span className="text-[9px] font-black uppercase tracking-widest">{error}</span>
            </div>
          )}

          {/* User selector if multiple users */}
          {existingUsers.length > 1 && (
            <div className="space-y-2">
              <label className="text-[9px] font-black text-arkha-muted uppercase tracking-widest">
                {t('select_user') || 'SELECT USER'}
              </label>
              <div className="grid grid-cols-2 gap-2">
                {existingUsers.map((u) => (
                  <button
                    key={u.id}
                    type="button"
                    onClick={() => setSelectedUser(u)}
                    className={`p-3 border transition-all ${
                      selectedUser?.id === u.id
                        ? 'bg-arkha-accent/10 border-arkha-accent text-arkha-accent'
                        : 'bg-arkha-bg border-arkha-border text-arkha-ink hover:border-arkha-accent/50'
                    }`}
                  >
                    <div className="text-[10px] font-black uppercase tracking-widest truncate">
                      {u.displayName}
                    </div>
                    <div className="text-[8px] text-arkha-muted uppercase tracking-wider">
                      {u.role}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {selectedUser && (
            <div className="text-center py-2">
              <span className="text-[10px] font-black text-arkha-accent uppercase tracking-widest">
                {selectedUser.displayName}
              </span>
            </div>
          )}

          <div className="space-y-2">
            <label className="text-[9px] font-black text-arkha-muted uppercase tracking-widest">
              {t('pin_code') || 'PIN CODE'}
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-arkha-muted absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                type={showPin ? 'text' : 'password'}
                value={pin}
                onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="****"
                maxLength={6}
                inputMode="numeric"
                autoFocus
                className="w-full bg-arkha-bg border border-arkha-border py-4 pl-12 pr-12 text-xs font-black uppercase tracking-[0.5em] focus:outline-none focus:border-arkha-accent transition-all"
              />
              <button
                type="button"
                onClick={() => setShowPin(!showPin)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-arkha-muted hover:text-arkha-ink transition-colors"
              >
                {showPin ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-5 bg-arkha-accent text-arkha-bg font-black uppercase tracking-[0.3em] text-xs hover:bg-arkha-accent/90 transition-all flex items-center justify-center gap-3 disabled:opacity-50"
          >
            {isLoading ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <Power className="w-5 h-5" />
            )}
            {isLoading ? (t('authenticating') || 'AUTHENTICATING...') : (t('login') || 'LOGIN')}
          </button>
        </form>

        <div className="pt-4 border-t border-arkha-border flex justify-between items-center text-[8px] font-black text-arkha-muted uppercase tracking-[0.2em]">
          <span>{t('status') || 'STATUS'}: {t('ready') || 'READY'}</span>
          <span>{t('encryption') || 'ENCRYPTION'}: AES-256</span>
        </div>
      </motion.div>
    </div>
  );
}