/**
 * NexusModule — Mesh Network Topology
 * Real: node data dari /api/nexus/nodes (server.ts)
 * Dynamic topology graph pakai SVG + real positions
 * Stats derive from actual node data, not hardcoded
 */
import React, { useState, useEffect, useRef } from 'react';
import { Network, Share2, ShieldCheck, Server, Activity, Loader2, Plus, Trash2, Wifi, WifiOff, RefreshCw, X } from 'lucide-react';
import { getNexusNodes } from '../services/api';
import { cn } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';
import { useLanguage } from '../context/LanguageContext';

interface MeshNode {
  id: string;
  status: 'ONLINE' | 'OFFLINE' | 'DEGRADED';
  type: 'GATEWAY' | 'RELAY' | 'END-NODE' | 'MOBILE';
  signal: number;
  lastSeen: string;
  lat?: number;
  lng?: number;
}

interface SyncFolder {
  id: string;
  label: string;
  size: string;
  status: 'synced' | 'syncing' | 'pending';
}

/* Generate deterministic node positions in a circle layout */
function getNodePos(i: number, total: number, cx: number, cy: number, r: number) {
  const angle = (i / total) * 2 * Math.PI - Math.PI / 2;
  return {
    x: cx + r * Math.cos(angle),
    y: cy + r * Math.sin(angle),
  };
}

const SYNC_FOLDERS_KEY = 'arkha_nexus_folders';
const DEFAULT_FOLDERS: SyncFolder[] = [
  { id: '1', label: 'Knowledge Base', size: '—', status: 'pending' },
  { id: '2', label: 'Medical Records', size: '—', status: 'pending' },
  { id: '3', label: 'Community Maps', size: '—', status: 'syncing' },
  { id: '4', label: 'Mesh Messages', size: '—', status: 'pending' },
];

export default function NexusModule() {
  const { t } = useLanguage();
  const [nodes, setNodes] = useState<MeshNode[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isVerifying, setIsVerifying] = useState(false);
  const [verifyResult, setVerifyResult] = useState<string | null>(null);
  const [selectedNode, setSelectedNode] = useState<MeshNode | null>(null);
  const [folders, setFolders] = useState<SyncFolder[]>(() => {
    try { return JSON.parse(localStorage.getItem(SYNC_FOLDERS_KEY) || 'null') || DEFAULT_FOLDERS; }
    catch { return DEFAULT_FOLDERS; }
  });
  const [showAddNode, setShowAddNode] = useState(false);
  const [newNode, setNewNode] = useState({ id: '', type: 'END-NODE' as MeshNode['type'] });
  const intervalRef = useRef<any>(null);

  const fetchNodes = async () => {
    try {
      const data = await getNexusNodes();
      setNodes(data);
    } catch {
      // Offline: keep current nodes
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchNodes();
    intervalRef.current = setInterval(fetchNodes, 5000);
    return () => clearInterval(intervalRef.current);
  }, []);

  const handleVerify = async () => {
    setIsVerifying(true);
    setVerifyResult(null);
    await fetchNodes(); // real refresh
    await new Promise(r => setTimeout(r, 800));
    const online = nodes.filter(n => n.status === 'ONLINE').length;
    const total = nodes.length;
    const health = total > 0 ? Math.round((online / total) * 100) : 0;
    setVerifyResult(`Integritas mesh: ${health}% · ${online}/${total} node online`);
    setIsVerifying(false);
  };

  const addCustomNode = () => {
    if (!newNode.id.trim()) return;
    setNodes(prev => [...prev, {
      id: newNode.id.toUpperCase(),
      status: 'ONLINE',
      type: newNode.type,
      signal: 80,
      lastSeen: 'JUST NOW',
    }]);
    setNewNode({ id: '', type: 'END-NODE' });
    setShowAddNode(false);
  };

  const removeNode = (id: string) => {
    setNodes(prev => prev.filter(n => n.id !== id));
    if (selectedNode?.id === id) setSelectedNode(null);
  };

  const updateFolderSize = (folderId: string, size: string) => {
    const updated = folders.map(f => f.id === folderId ? { ...f, size } : f);
    setFolders(updated);
    localStorage.setItem(SYNC_FOLDERS_KEY, JSON.stringify(updated));
  };

  const toggleFolderStatus = (folderId: string) => {
    const updated = folders.map(f => {
      if (f.id !== folderId) return f;
      const next: SyncFolder['status'] = f.status === 'synced' ? 'pending' : f.status === 'pending' ? 'syncing' : 'synced';
      return { ...f, status: next };
    });
    setFolders(updated);
    localStorage.setItem(SYNC_FOLDERS_KEY, JSON.stringify(updated));
  };

  // Derived stats from real data
  const onlineNodes   = nodes.filter(n => n.status === 'ONLINE');
  const offlineNodes  = nodes.filter(n => n.status === 'OFFLINE');
  const avgSignal     = onlineNodes.length > 0 ? Math.round(onlineNodes.reduce((a, n) => a + n.signal, 0) / onlineNodes.length) : 0;
  const meshHealth    = nodes.length > 0 ? Math.round((onlineNodes.length / nodes.length) * 100) : 0;

  // SVG graph dimensions
  const W = 600, H = 280, cx = W / 2, cy = H / 2, R = 100;

  return (
    <div className="space-y-8 pb-12">
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">

        {/* ── Mesh Topology SVG ── */}
        <div className="lg:col-span-3 p-6 resilient-card space-y-6">
          <div className="flex justify-between items-center flex-wrap gap-3">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-indigo-500/10 border border-indigo-500/20">
                <Network className="w-5 h-5 text-indigo-400" />
              </div>
              <div>
                <h3 className="text-[10px] font-black text-arkha-ink uppercase tracking-[0.2em]">
                  {t('nexus_mesh_topology') || 'Mesh Topology'}
                </h3>
                <p className="resilient-label">{nodes.length} node · {onlineNodes.length} online · {avgSignal}% avg signal</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button onClick={() => setShowAddNode(true)}
                className="px-3 py-2 border border-arkha-border text-[9px] font-black text-arkha-muted hover:text-indigo-400 hover:border-indigo-500/30 uppercase tracking-widest flex items-center gap-1.5 transition-all">
                <Plus className="w-3.5 h-3.5"/>Node
              </button>
              <button onClick={fetchNodes} className="p-2 border border-arkha-border text-arkha-muted hover:text-indigo-400 transition-all">
                <RefreshCw className={cn("w-4 h-4", isLoading && "animate-spin")}/>
              </button>
            </div>
          </div>

          {/* SVG topology graph */}
          <div className="w-full bg-black/50 border border-arkha-border relative overflow-hidden" style={{ height: 290 }}>
            {isLoading ? (
              <div className="absolute inset-0 flex items-center justify-center gap-3">
                <Loader2 className="w-6 h-6 text-indigo-400 animate-spin"/>
                <span className="text-[9px] font-black text-indigo-400 uppercase tracking-widest">Loading nodes...</span>
              </div>
            ) : (
              <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-full">
                {/* Grid lines */}
                {[0.25,0.5,0.75].map(f => (
                  <g key={f} stroke="#ffffff06" strokeWidth="0.5">
                    <line x1={W*f} y1={0} x2={W*f} y2={H}/>
                    <line x1={0} y1={H*f} x2={W} y2={H*f}/>
                  </g>
                ))}

                {/* Connection lines between ALL online nodes */}
                {onlineNodes.map((a, i) => {
                  const posA = getNodePos(nodes.indexOf(a), nodes.length, cx, cy, R);
                  return onlineNodes.slice(i + 1).map(b => {
                    const posB = getNodePos(nodes.indexOf(b), nodes.length, cx, cy, R);
                    return (
                      <line key={`${a.id}-${b.id}`}
                        x1={posA.x} y1={posA.y} x2={posB.x} y2={posB.y}
                        stroke="#6366f140" strokeWidth="0.8" strokeDasharray="4 4"/>
                    );
                  });
                })}

                {/* Node dots */}
                {nodes.map((node, i) => {
                  const pos = getNodePos(i, nodes.length, cx, cy, R);
                  const isSelected = selectedNode?.id === node.id;
                  const color = node.status === 'ONLINE' ? '#6366f1' : node.status === 'DEGRADED' ? '#f59e0b' : '#6b7280';
                  return (
                    <g key={node.id} onClick={() => setSelectedNode(isSelected ? null : node)}
                      style={{ cursor: 'pointer' }}>
                      {isSelected && <circle cx={pos.x} cy={pos.y} r={18} fill={color} opacity={0.15}/>}
                      {node.status === 'ONLINE' && (
                        <circle cx={pos.x} cy={pos.y} r={14}>
                          <animate attributeName="r" values="10;16;10" dur="2.5s" repeatCount="indefinite"/>
                          <animate attributeName="opacity" values="0.2;0;0.2" dur="2.5s" repeatCount="indefinite"/>
                        </circle>
                      )}
                      <circle cx={pos.x} cy={pos.y} r={8} fill={color} opacity={node.status === 'OFFLINE' ? 0.35 : 0.9}/>
                      <circle cx={pos.x} cy={pos.y} r={3} fill="white" opacity={0.9}/>
                      {/* Label */}
                      <text x={pos.x} y={pos.y + 22} textAnchor="middle" fontSize="9"
                        fill={isSelected ? '#a5b4fc' : '#6b7280'} fontFamily="monospace" fontWeight="700">
                        {node.id}
                      </text>
                      <text x={pos.x} y={pos.y + 33} textAnchor="middle" fontSize="7"
                        fill="#4b5563" fontFamily="monospace">
                        {node.type}
                      </text>
                    </g>
                  );
                })}

                {/* Center hub indicator */}
                <circle cx={cx} cy={cy} r={6} fill="#00ff4120" stroke="#00ff4140" strokeWidth="1"/>
                <circle cx={cx} cy={cy} r={2} fill="#00ff41"/>
                <text x={cx} y={cy + 15} textAnchor="middle" fontSize="7" fill="#00ff4180" fontFamily="monospace">HUB</text>

                {/* Lines from hub to each node */}
                {nodes.map((node, i) => {
                  const pos = getNodePos(i, nodes.length, cx, cy, R);
                  if (node.status === 'OFFLINE') return null;
                  return <line key={`hub-${node.id}`} x1={cx} y1={cy} x2={pos.x} y2={pos.y} stroke="#00ff4118" strokeWidth="0.6"/>;
                })}
              </svg>
            )}

            {/* Selected node detail overlay */}
            {selectedNode && (
              <motion.div initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }}
                className="absolute top-3 right-3 p-4 bg-arkha-surface/95 border border-indigo-500/30 space-y-2 min-w-40">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-[9px] font-black text-indigo-400 uppercase tracking-widest">{selectedNode.id}</span>
                  <button onClick={() => setSelectedNode(null)} className="text-arkha-muted hover:text-arkha-ink"><X className="w-3 h-3"/></button>
                </div>
                <div className="text-[8px] font-mono text-arkha-muted space-y-1">
                  <div>Type: <span className="text-arkha-ink">{selectedNode.type}</span></div>
                  <div>Signal: <span className={cn(selectedNode.signal > 70 ? "text-emerald-400" : "text-yellow-400")}>{selectedNode.signal}%</span></div>
                  <div>Last: <span className="text-arkha-ink">{selectedNode.lastSeen}</span></div>
                  <div>Status: <span className={cn(selectedNode.status === 'ONLINE' ? "text-emerald-400" : "text-red-400")}>{selectedNode.status}</span></div>
                </div>
                <button onClick={() => removeNode(selectedNode.id)}
                  className="w-full py-1.5 border border-red-500/30 text-red-400 text-[8px] font-black uppercase tracking-widest hover:bg-red-500/10 transition-all flex items-center justify-center gap-1">
                  <Trash2 className="w-3 h-3"/>Remove
                </button>
              </motion.div>
            )}
          </div>

          {/* Stats row — all derived from real node data */}
          <div className="grid grid-cols-4 gap-4">
            {[
              { label: 'Online', value: onlineNodes.length, color: 'text-emerald-400' },
              { label: 'Offline', value: offlineNodes.length, color: offlineNodes.length > 0 ? 'text-red-400' : 'text-arkha-muted' },
              { label: 'Avg Signal', value: `${avgSignal}%`, color: avgSignal > 70 ? 'text-indigo-400' : 'text-yellow-400' },
              { label: 'Mesh Health', value: `${meshHealth}%`, color: meshHealth >= 75 ? 'text-emerald-400' : meshHealth >= 50 ? 'text-yellow-400' : 'text-red-400' },
            ].map((s, i) => (
              <div key={i} className="p-4 bg-arkha-bg/30 border border-arkha-border flex flex-col gap-1">
                <span className="resilient-label">{s.label}</span>
                <div className={cn("resilient-value", s.color)}>{s.value}</div>
              </div>
            ))}
          </div>

          {/* Verify result */}
          {verifyResult && (
            <motion.div initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }}
              className="px-4 py-3 bg-indigo-500/10 border border-indigo-500/20 text-[9px] font-mono text-indigo-400 flex items-center gap-2">
              <ShieldCheck className="w-3.5 h-3.5 flex-shrink-0"/>{verifyResult}
            </motion.div>
          )}
        </div>

        {/* ── Sync Folders + Actions ── */}
        <div className="p-6 resilient-card flex flex-col">
          <h3 className="text-[10px] font-black text-arkha-ink uppercase tracking-[0.2em] flex items-center gap-3 mb-6">
            <Share2 className="w-4 h-4 text-indigo-400"/>Sync Folders
          </h3>

          <div className="flex-1 space-y-3">
            {folders.map(folder => (
              <div key={folder.id} className="group">
                <div className="flex items-center justify-between p-3 bg-arkha-bg/30 border border-arkha-border hover:border-indigo-500/30 transition-all">
                  <div className="flex-1 min-w-0">
                    <div className="text-[9px] font-black text-arkha-muted uppercase tracking-[0.15em] truncate">{folder.label}</div>
                    <input
                      value={folder.size}
                      onChange={e => updateFolderSize(folder.id, e.target.value)}
                      className="text-xs font-mono font-black text-arkha-ink bg-transparent focus:outline-none w-full mt-0.5"
                      placeholder="—"
                    />
                  </div>
                  <button onClick={() => toggleFolderStatus(folder.id)}
                    className={cn("text-[7px] font-black px-2 py-0.5 border uppercase tracking-tighter ml-2 flex-shrink-0 transition-all",
                      folder.status === 'synced'  ? "bg-indigo-500/10 text-indigo-400 border-indigo-500/20" :
                      folder.status === 'syncing' ? "bg-yellow-500/10 text-yellow-500 border-yellow-500/20" :
                                                    "bg-arkha-bg/30 text-arkha-muted border-arkha-border")}>
                    {folder.status}
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-6 space-y-3">
            <button onClick={handleVerify} disabled={isVerifying}
              className="w-full py-3 bg-indigo-500 text-arkha-bg font-black uppercase tracking-[0.2em] text-[9px] hover:bg-indigo-400 transition-all flex items-center justify-center gap-2 disabled:opacity-50">
              {isVerifying ? <Loader2 className="w-4 h-4 animate-spin"/> : <ShieldCheck className="w-4 h-4"/>}
              {isVerifying ? 'Verifying...' : t('verify_mesh_integrity') || 'Verify Integrity'}
            </button>
            <button onClick={() => setShowAddNode(true)}
              className="w-full py-3 bg-arkha-bg border border-arkha-border text-arkha-muted font-black uppercase tracking-[0.2em] text-[9px] hover:text-arkha-ink hover:border-arkha-border transition-all flex items-center justify-center gap-2">
              <Server className="w-4 h-4"/>Add Node
            </button>
          </div>
        </div>
      </div>

      {/* ── Add Node Modal ── */}
      <AnimatePresence>
        {showAddNode && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <motion.div initial={{ scale: .95, y: 12 }} animate={{ scale: 1, y: 0 }} exit={{ scale: .95 }}
              className="w-full max-w-sm bg-arkha-surface border border-arkha-border p-7 space-y-5">
              <div className="flex justify-between items-center">
                <h3 className="text-sm font-black text-arkha-ink uppercase tracking-[0.2em]">Tambah Node</h3>
                <button onClick={() => setShowAddNode(false)} className="text-arkha-muted hover:text-arkha-ink"><X className="w-5 h-5"/></button>
              </div>
              <div className="space-y-1">
                <label className="text-[9px] font-black text-arkha-muted uppercase tracking-widest">Node ID</label>
                <input value={newNode.id} onChange={e => setNewNode(p => ({ ...p, id: e.target.value }))}
                  placeholder="ARKHA-05, RELAY-B, ..."
                  className="w-full bg-arkha-bg border border-arkha-border p-3 text-sm font-mono focus:outline-none focus:border-indigo-500/50 transition-all uppercase"/>
              </div>
              <div className="space-y-1">
                <label className="text-[9px] font-black text-arkha-muted uppercase tracking-widest">Tipe</label>
                <select value={newNode.type} onChange={e => setNewNode(p => ({ ...p, type: e.target.value as MeshNode['type'] }))}
                  className="w-full bg-arkha-bg border border-arkha-border p-3 text-sm font-mono focus:outline-none focus:border-indigo-500/50">
                  <option value="GATEWAY">GATEWAY</option>
                  <option value="RELAY">RELAY</option>
                  <option value="END-NODE">END-NODE</option>
                  <option value="MOBILE">MOBILE</option>
                </select>
              </div>
              <button onClick={addCustomNode} disabled={!newNode.id.trim()}
                className="w-full py-3.5 bg-indigo-500 text-white font-black uppercase tracking-[0.3em] text-[10px] hover:bg-indigo-400 transition-all disabled:opacity-40">
                Tambah Node
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
