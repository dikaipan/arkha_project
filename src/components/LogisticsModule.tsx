/**
 * LogisticsModule — ARKHA Resource Tracking
 * FULLY OFFLINE: IndexedDB persistence via Dexie.js
 */

import React, { useState, useEffect } from 'react';
import { Package, Droplets, Zap, Activity, AlertTriangle, Clock, Plus, X, Loader2, Save, Trash2, Edit3 } from 'lucide-react';
import { cn } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { db, getResources, addResource, updateResource, deleteResource, Resource, computeResourceStatus, seedDefaultData, getSupplyLogs, addSupplyLog, SupplyLog } from '../lib/db';
import { liveQuery } from 'dexie';

const ICON_MAP: Record<string, React.FC<{ className?: string }>> = {
  food: Package,
  water: Droplets,
  fuel: Zap,
  meds: Activity,
  default: Package
};

export default function LogisticsModule() {
  const { t } = useLanguage();
  const { user } = useAuth();
  const [resources, setResources] = useState<Resource[]>([]);
  const [logs, setLogs] = useState<SupplyLog[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    name: '',
    stock: '',
    max: '',
    unit: 'kg',
    burnRate: '',
    iconType: 'food'
  });

  // Load resources and supply logs from IndexedDB
  useEffect(() => {
    async function loadData() {
      try {
        // Seed default data if empty
        await seedDefaultData();

        // Subscribe to live updates for resources
        const resourceSubscription = liveQuery(() => getResources()).subscribe({
          next: (data) => {
            setResources(data);
            setIsLoading(false);
          },
          error: (err) => {
            console.error('Failed to load resources:', err);
            setIsLoading(false);
          }
        });

        // Subscribe to live updates for supply logs
        const logSubscription = liveQuery(() => getSupplyLogs(50)).subscribe({
          next: (data) => {
            setLogs(data);
          },
          error: (err) => {
            console.error('Failed to load supply logs:', err);
          }
        });

        return () => {
          resourceSubscription.unsubscribe();
          logSubscription.unsubscribe();
        };
      } catch (err) {
        console.error('Failed to initialize:', err);
        setIsLoading(false);
      }
    }

    loadData();
  }, []);

  const handleAddOrEdit = async () => {
    if (!form.name || !form.stock || !form.max) return;
    setSaving(true);

    const stock = parseFloat(form.stock);
    const max = parseFloat(form.max);
    const burnRate = parseFloat(form.burnRate) || 0;
    const status = computeResourceStatus(stock, max);

    try {
      if (editingId) {
        await updateResource(editingId, {
          name: form.name,
          stock,
          max,
          unit: form.unit,
          burnRate,
          status,
          iconType: form.iconType as Resource['iconType']
        });
      } else {
        const newResource = await addResource({
          name: form.name,
          stock,
          max,
          unit: form.unit,
          burnRate,
          status,
          iconType: form.iconType as Resource['iconType']
        });

        // Log the addition to IndexedDB
        await addSupplyLog({
          resourceId: newResource.id,
          resourceName: form.name,
          delta: stock,
          unit: form.unit,
          type: 'in',
          timestamp: Date.now()
        });
      }
    } catch (err) {
      console.error('Failed to save resource:', err);
    }

    setSaving(false);
    setShowAddModal(false);
    setEditingId(null);
    setForm({ name: '', stock: '', max: '', unit: 'kg', burnRate: '', iconType: 'food' });
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteResource(id);
    } catch (err) {
      console.error('Failed to delete resource:', err);
    }
  };

  const handleAdjustStock = async (id: string, delta: number) => {
    const res = resources.find(r => r.id === id);
    if (!res) return;

    const newStock = Math.max(0, Math.min(res.max, res.stock + delta));
    const status = computeResourceStatus(newStock, res.max);

    try {
      await updateResource(id, { stock: newStock, status });

      // Log to IndexedDB
      await addSupplyLog({
        resourceId: id,
        resourceName: res.name,
        delta: delta,
        unit: res.unit,
        type: delta > 0 ? 'in' : 'out',
        timestamp: Date.now()
      });
    } catch (err) {
      console.error('Failed to adjust stock:', err);
    }
  };

  const openEdit = (r: Resource) => {
    setForm({
      name: r.name,
      stock: String(r.stock),
      max: String(r.max),
      unit: r.unit,
      burnRate: String(r.burnRate),
      iconType: r.iconType
    });
    setEditingId(r.id);
    setShowAddModal(true);
  };

  const calcDays = (stock: number, burnRate: number) =>
    burnRate > 0 ? Math.floor(stock / burnRate) : 999;

  const criticals = resources.filter(r => r.status === 'critical');
  const warnings = resources.filter(r => r.status === 'warning');

  return (
    <div className="space-y-8 pb-12">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Resource Overview */}
        <div className="lg:col-span-2 p-8 resilient-card space-y-8">
          <div className="flex justify-between items-center">
            <div className="space-y-1">
              <h3 className="text-[10px] font-black text-arkha-ink uppercase tracking-[0.2em] flex items-center gap-3">
                <Package className="w-5 h-5 text-arkha-accent" />
                {t('resource_tracking') || 'Resource Tracking'}
              </h3>
              <p className="resilient-label ml-8">Fully offline • IndexedDB persistence</p>
            </div>
            <button
              onClick={() => {
                setEditingId(null);
                setForm({ name: '', stock: '', max: '', unit: 'kg', burnRate: '', iconType: 'food' });
                setShowAddModal(true);
              }}
              className="px-4 py-2 bg-arkha-accent/10 border border-arkha-accent/20 text-arkha-accent text-[9px] font-black uppercase tracking-widest hover:bg-arkha-accent hover:text-arkha-bg transition-all flex items-center gap-2"
            >
              <Plus className="w-3 h-3" /> {t('add_item') || 'Add Item'}
            </button>
          </div>

          {isLoading ? (
            <div className="py-12 flex items-center justify-center gap-4">
              <Loader2 className="w-6 h-6 text-arkha-accent animate-spin" />
              <span className="text-[10px] font-black text-arkha-muted uppercase tracking-widest">Loading...</span>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {resources.map((res) => {
                const daysLeft = calcDays(res.stock, res.burnRate);
                const pct = (res.stock / res.max) * 100;
                const IconComp = ICON_MAP[res.iconType] || ICON_MAP.default;
                return (
                  <div
                    key={res.id}
                    className="p-6 bg-arkha-bg/30 border border-arkha-border space-y-4 group hover:border-arkha-accent/20 transition-all"
                  >
                    <div className="flex justify-between items-start">
                      <div className="flex items-center gap-3">
                        <div
                          className={cn(
                            'w-10 h-10 border flex items-center justify-center',
                            res.status === 'nominal'
                              ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-500'
                              : res.status === 'warning'
                                ? 'bg-yellow-500/10 border-yellow-500/20 text-yellow-500'
                                : 'bg-red-500/10 border-red-500/20 text-red-500'
                          )}
                        >
                          <IconComp className="w-5 h-5" />
                        </div>
                        <div>
                          <div className="text-sm font-black text-arkha-ink tracking-tight uppercase">
                            {res.name}
                          </div>
                          <div className="resilient-label">
                            {res.stock.toLocaleString()} / {res.max.toLocaleString()} {res.unit}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => openEdit(res)}
                          className="p-1.5 text-arkha-muted hover:text-arkha-accent transition-colors"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDelete(res.id)}
                          className="p-1.5 text-arkha-muted hover:text-red-400 transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <div className="flex justify-between resilient-label">
                        <span>{t('capacity') || 'Capacity'}</span>
                        <span className="text-arkha-ink font-black">{Math.round(pct)}%</span>
                      </div>
                      <div className="h-1 w-full bg-arkha-border overflow-hidden">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${pct}%` }}
                          className={cn(
                            'h-full',
                            res.status === 'nominal'
                              ? 'bg-emerald-500'
                              : res.status === 'warning'
                                ? 'bg-yellow-500'
                                : 'bg-red-500'
                          )}
                        />
                      </div>
                    </div>

                    <div className="pt-3 border-t border-arkha-border flex justify-between items-center">
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => handleAdjustStock(res.id, -10)}
                          className="w-7 h-7 flex items-center justify-center border border-arkha-border text-arkha-muted hover:text-red-400 hover:border-red-500/30 transition-all text-xs"
                        >
                          −
                        </button>
                        <button
                          onClick={() => handleAdjustStock(res.id, 10)}
                          className="w-7 h-7 flex items-center justify-center border border-arkha-border text-arkha-muted hover:text-emerald-400 hover:border-emerald-500/30 transition-all text-xs"
                        >
                          +
                        </button>
                        <span className="resilient-label ml-1">
                          {res.burnRate}/{res.unit} {t('per_day') || 'per day'}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Clock className="w-3 h-3 text-arkha-accent" />
                        <span
                          className={cn(
                            'resilient-value',
                            daysLeft <= 7 ? 'text-red-400' : daysLeft <= 14 ? 'text-yellow-400' : 'text-arkha-accent'
                          )}
                        >
                          {daysLeft} {t('days') || 'days'}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Alerts & Log */}
        <div className="space-y-8">
          {(criticals.length > 0 || warnings.length > 0) && (
            <div className="p-8 resilient-card space-y-6">
              <h3 className="text-[10px] font-black text-arkha-ink uppercase tracking-[0.2em] flex items-center gap-3">
                <AlertTriangle className="w-5 h-5 text-yellow-500" />
                {t('stock_alerts') || 'Stock Alerts'}
              </h3>
              <div className="space-y-4">
                {criticals.map((r) => (
                  <div key={r.id} className="p-4 bg-red-500/5 border border-red-500/20 space-y-1">
                    <div className="text-[9px] font-black text-red-500 uppercase tracking-widest">
                      {t('critical') || 'CRITICAL'} — {r.name}
                    </div>
                    <p className="text-[10px] font-bold text-arkha-muted">
                      {r.stock} {r.unit} {t('remaining') || 'remaining'} • {calcDays(r.stock, r.burnRate)} {t('days_left') || 'days left'}
                    </p>
                  </div>
                ))}
                {warnings.map((r) => (
                  <div key={r.id} className="p-4 bg-yellow-500/5 border border-yellow-500/20 space-y-1">
                    <div className="text-[9px] font-black text-yellow-500 uppercase tracking-widest">
                      {t('warning') || 'WARNING'} — {r.name}
                    </div>
                    <p className="text-[10px] font-bold text-arkha-muted">
                      {r.stock} {r.unit} {t('remaining') || 'remaining'} • {calcDays(r.stock, r.burnRate)} {t('days_left') || 'days left'}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="p-8 resilient-card space-y-6">
            <h4 className="text-[10px] font-black text-arkha-ink uppercase tracking-[0.2em]">
              {t('movement_history') || 'Movement History'}
            </h4>
            <div className="space-y-3">
              {logs.length === 0 ? (
                <p className="text-[10px] text-arkha-muted font-mono">
                  {t('no_logs') || 'No movement logs yet'}
                </p>
              ) : (
                logs.map((log) => (
                  <div key={log.id} className="flex items-center justify-between p-4 bg-arkha-bg/30 border border-arkha-border">
                    <div className="flex flex-col">
                      <span className="text-[10px] font-black text-arkha-ink uppercase tracking-tight">
                        {log.resourceName}
                      </span>
                      <span className="resilient-label">{new Date(log.timestamp).toLocaleDateString('id-ID')}</span>
                    </div>
                    <span
                      className={cn(
                        'resilient-value',
                        log.type === 'in' ? 'text-emerald-500' : 'text-red-400'
                      )}
                    >
                      {log.delta > 0 ? '+' : ''}{log.delta} {log.unit}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Add/Edit Modal */}
      <AnimatePresence>
        {showAddModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ scale: 0.95, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 20 }}
              className="w-full max-w-md bg-arkha-surface border border-arkha-border p-8 space-y-6"
            >
              <div className="flex justify-between items-center">
                <h3 className="text-sm font-black text-arkha-ink uppercase tracking-[0.2em]">
                  {editingId ? (t('edit_item') || 'Edit Item') : (t('add_inventory') || 'Add Inventory')}
                </h3>
                <button
                  onClick={() => {
                    setShowAddModal(false);
                    setEditingId(null);
                  }}
                  className="text-arkha-muted hover:text-arkha-ink"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-4">
                {[
                  { label: t('item_name') || 'Item Name', key: 'name', type: 'text', placeholder: 'e.g. Rice' },
                  { label: t('current_stock') || 'Current Stock', key: 'stock', type: 'number', placeholder: '0' },
                  { label: t('max_capacity') || 'Max Capacity', key: 'max', type: 'number', placeholder: '1000' },
                  { label: t('unit') || 'Unit', key: 'unit', type: 'text', placeholder: 'kg / L / kits' },
                  { label: t('burn_rate') || 'Burn Rate (per day)', key: 'burnRate', type: 'number', placeholder: '10' }
                ].map((field) => (
                  <div key={field.key} className="space-y-1">
                    <label className="text-[9px] font-black text-arkha-muted uppercase tracking-widest">
                      {field.label}
                    </label>
                    <input
                      type={field.type}
                      value={(form as Record<string, string>)[field.key]}
                      onChange={(e) => setForm((prev) => ({ ...prev, [field.key]: e.target.value }))}
                      placeholder={field.placeholder}
                      className="w-full bg-arkha-bg border border-arkha-border p-3 text-sm font-mono focus:outline-none focus:border-arkha-accent/50 transition-all"
                    />
                  </div>
                ))}

                <div className="space-y-1">
                  <label className="text-[9px] font-black text-arkha-muted uppercase tracking-widest">
                    {t('icon_type') || 'Icon Type'}
                  </label>
                  <select
                    value={form.iconType}
                    onChange={(e) => setForm((prev) => ({ ...prev, iconType: e.target.value }))}
                    className="w-full bg-arkha-bg border border-arkha-border p-3 text-sm font-mono focus:outline-none focus:border-arkha-accent/50 transition-all"
                  >
                    <option value="food">{t('food') || 'Food'}</option>
                    <option value="water">{t('water') || 'Water'}</option>
                    <option value="fuel">{t('fuel') || 'Fuel'}</option>
                    <option value="meds">{t('medicine') || 'Medicine'}</option>
                  </select>
                </div>
              </div>

              <button
                onClick={handleAddOrEdit}
                disabled={saving}
                className="w-full py-4 bg-arkha-accent text-arkha-bg font-black uppercase tracking-[0.3em] text-[10px] hover:bg-arkha-accent/90 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                {saving
                  ? t('saving') || 'Saving...'
                  : editingId
                    ? t('save_changes') || 'Save Changes'
                    : t('add_item') || 'Add Item'}
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}