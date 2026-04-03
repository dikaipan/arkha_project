/**
 * ARKHA Offline Database
 * IndexedDB via Dexie.js - Full offline persistence
 */

import Dexie, { Table } from 'dexie';

// ═══════════════════════════════════════════════════════════════════════
// TYPE DEFINITIONS
// ═══════════════════════════════════════════════════════════════════════

export interface User {
  id: string;
  pinHash: string;
  displayName: string;
  role: 'admin' | 'user' | 'operator';
  createdAt: number;
  lastLogin?: number;
}

export interface Resource {
  id: string;
  name: string;
  stock: number;
  max: number;
  unit: string;
  burnRate: number;
  status: 'nominal' | 'warning' | 'critical';
  iconType: 'food' | 'water' | 'fuel' | 'meds' | 'default';
  updatedAt: number;
}

export interface Contribution {
  id: string;
  authorId: string;
  authorName: string;
  fileName: string;
  fileSize: number;
  category: string;
  status: 'pending' | 'verified' | 'rejected';
  blockId?: string;
  createdAt: number;
}

export interface Marker {
  id: string;
  lat: number;
  lng: number;
  label: string;
  type: 'base' | 'danger' | 'supply' | 'medical' | 'relay' | 'recon' | 'pengungsian' | 'air';
  note: string;
  createdAt: number;
}

export interface LogEntry {
  id: string;
  timestamp: number;
  category: 'event' | 'medical' | 'weather' | 'security' | 'logistics' | 'comms' | 'note';
  severity: 'low' | 'medium' | 'high' | 'critical';
  title: string;
  body: string;
  author: string;
  tags: string[];
}

export interface CheckItem {
  id: string;
  text: string;
  done: boolean;
  critical: boolean;
}

export interface Checklist {
  id: string;
  title: string;
  category: string;
  items: CheckItem[];
  createdAt: number;
  lastUsed?: number;
}

export interface Course {
  id: string;
  title: string;
  category: string;
  level: 'Dasar' | 'Menengah' | 'Lanjutan';
  progress: number;
  completedLessons: number;
  totalLessons: number;
  tags: string[];
  lastStudied?: number;
  color: string;
  bg: string;
}

export interface MeshNode {
  id: string;
  status: 'ONLINE' | 'OFFLINE' | 'DEGRADED';
  type: 'GATEWAY' | 'RELAY' | 'END-NODE' | 'MOBILE';
  signal: number;
  lastSeen: string;
  lat?: number;
  lng?: number;
}

export interface SyncFolder {
  id: string;
  label: string;
  size: string;
  status: 'synced' | 'syncing' | 'pending';
}

export interface Settings {
  key: string;
  value: any;
}

export interface SupplyLog {
  id: string;
  resourceId: string;
  resourceName: string;
  delta: number;
  unit: string;
  type: 'in' | 'out';
  timestamp: number;
  note?: string;
}

// ═══════════════════════════════════════════════════════════════════════
// DATABASE CLASS
// ═══════════════════════════════════════════════════════════════════════

export class ArkhaDB extends Dexie {
  users!: Table<User>;
  resources!: Table<Resource>;
  contributions!: Table<Contribution>;
  markers!: Table<Marker>;
  logs!: Table<LogEntry>;
  checklists!: Table<Checklist>;
  courses!: Table<Course>;
  nodes!: Table<MeshNode>;
  folders!: Table<SyncFolder>;
  settings!: Table<Settings>;
  supplyLogs!: Table<SupplyLog>;

  constructor() {
    super('arkha_offline');

    this.version(2).stores({
      users: 'id, displayName, role',
      resources: 'id, name, status, updatedAt',
      contributions: 'id, category, createdAt, authorId',
      markers: 'id, type, createdAt',
      logs: 'id, timestamp, category, severity',
      checklists: 'id, category, lastUsed',
      courses: 'id, category, lastStudied',
      nodes: 'id, status, type',
      folders: 'id, status',
      settings: 'key',
      supplyLogs: 'id, resourceId, timestamp, type'
    });
  }
}

// Singleton instance
export const db = new ArkhaDB();

// ═══════════════════════════════════════════════════════════════════════
// HELPER FUNCTIONS
// ═══════════════════════════════════════════════════════════════════════

// Generate unique ID
export function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).substring(2, 11)}`;
}

// Hash PIN using SHA-256
export async function hashPin(pin: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(pin);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

// Verify PIN
export async function verifyPin(pin: string, storedHash: string): Promise<boolean> {
  const hash = await hashPin(pin);
  return hash === storedHash;
}

// ═══════════════════════════════════════════════════════════════════════
// USER OPERATIONS
// ═══════════════════════════════════════════════════════════════════════

export async function createUser(displayName: string, pin: string, role: 'admin' | 'user' = 'user'): Promise<User> {
  const pinHash = await hashPin(pin);
  const user: User = {
    id: generateId(),
    displayName,
    pinHash,
    role,
    createdAt: Date.now()
  };
  await db.users.add(user);
  return user;
}

export async function authenticateUser(displayName: string, pin: string): Promise<User | null> {
  const user = await db.users.where('displayName').equals(displayName).first();
  if (!user) return null;
  const valid = await verifyPin(pin, user.pinHash);
  if (!valid) return null;
  await db.users.update(user.id, { lastLogin: Date.now() });
  return user;
}

export async function getFirstUser(): Promise<User | undefined> {
  return await db.users.toCollection().first();
}

export async function getAllUsers(): Promise<User[]> {
  return await db.users.toArray();
}

// ═══════════════════════════════════════════════════════════════════════
// RESOURCE OPERATIONS
// ═══════════════════════════════════════════════════════════════════════

export async function getResources(): Promise<Resource[]> {
  return await db.resources.toArray();
}

export async function addResource(resource: Omit<Resource, 'id' | 'updatedAt'>): Promise<Resource> {
  const newResource: Resource = {
    ...resource,
    id: generateId(),
    updatedAt: Date.now()
  };
  await db.resources.add(newResource);
  return newResource;
}

export async function updateResource(id: string, updates: Partial<Resource>): Promise<void> {
  await db.resources.update(id, { ...updates, updatedAt: Date.now() });
}

export async function deleteResource(id: string): Promise<void> {
  await db.resources.delete(id);
}

// Compute status based on stock percentage
export function computeResourceStatus(stock: number, max: number): Resource['status'] {
  const pct = (stock / max) * 100;
  if (pct <= 15) return 'critical';
  if (pct <= 30) return 'warning';
  return 'nominal';
}

// ═══════════════════════════════════════════════════════════════════════
// CONTRIBUTION OPERATIONS
// ═══════════════════════════════════════════════════════════════════════

export async function getContributions(limit: number = 50): Promise<Contribution[]> {
  return await db.contributions.orderBy('createdAt').reverse().limit(limit).toArray();
}

export async function addContribution(contribution: Omit<Contribution, 'id' | 'createdAt'>): Promise<Contribution> {
  const newContribution: Contribution = {
    ...contribution,
    id: generateId(),
    createdAt: Date.now()
  };
  await db.contributions.add(newContribution);
  return newContribution;
}

// ═══════════════════════════════════════════════════════════════════════
// MARKER OPERATIONS
// ═══════════════════════════════════════════════════════════════════════

export async function getMarkers(): Promise<Marker[]> {
  return await db.markers.toArray();
}

export async function addMarker(marker: Omit<Marker, 'id' | 'createdAt'>): Promise<Marker> {
  const newMarker: Marker = {
    ...marker,
    id: generateId(),
    createdAt: Date.now()
  };
  await db.markers.add(newMarker);
  return newMarker;
}

export async function updateMarker(id: string, updates: Partial<Marker>): Promise<void> {
  await db.markers.update(id, updates);
}

export async function deleteMarker(id: string): Promise<void> {
  await db.markers.delete(id);
}

// ═══════════════════════════════════════════════════════════════════════
// LOG OPERATIONS
// ═══════════════════════════════════════════════════════════════════════

export async function getLogs(limit: number = 100): Promise<LogEntry[]> {
  return await db.logs.orderBy('timestamp').reverse().limit(limit).toArray();
}

export async function addLog(log: Omit<LogEntry, 'id'>): Promise<LogEntry> {
  const newLog: LogEntry = {
    ...log,
    id: generateId()
  };
  await db.logs.add(newLog);
  return newLog;
}

export async function deleteLog(id: string): Promise<void> {
  await db.logs.delete(id);
}

// ═══════════════════════════════════════════════════════════════════════
// CHECKLIST OPERATIONS
// ═══════════════════════════════════════════════════════════════════════

export async function getChecklists(): Promise<Checklist[]> {
  return await db.checklists.toArray();
}

export async function addChecklist(checklist: Omit<Checklist, 'id' | 'createdAt'>): Promise<Checklist> {
  const newChecklist: Checklist = {
    ...checklist,
    id: generateId(),
    createdAt: Date.now()
  };
  await db.checklists.add(newChecklist);
  return newChecklist;
}

export async function updateChecklist(id: string, updates: Partial<Checklist>): Promise<void> {
  await db.checklists.update(id, { ...updates, lastUsed: Date.now() });
}

export async function deleteChecklist(id: string): Promise<void> {
  await db.checklists.delete(id);
}

// ═══════════════════════════════════════════════════════════════════════
// COURSE OPERATIONS
// ═══════════════════════════════════════════════════════════════════════

export async function getCourses(): Promise<Course[]> {
  return await db.courses.toArray();
}

export async function updateCourseProgress(id: string, completedLessons: number): Promise<void> {
  const course = await db.courses.get(id);
  if (course) {
    await db.courses.update(id, {
      completedLessons,
      progress: Math.round((completedLessons / course.totalLessons) * 100),
      lastStudied: Date.now()
    });
  }
}

// ═══════════════════════════════════════════════════════════════════════
// SETTINGS OPERATIONS
// ═══════════════════════════════════════════════════════════════════════

export async function getSetting<T>(key: string, defaultValue: T): Promise<T> {
  const setting = await db.settings.get(key);
  return setting ? setting.value : defaultValue;
}

export async function setSetting(key: string, value: any): Promise<void> {
  await db.settings.put({ key, value });
}

// ═══════════════════════════════════════════════════════════════════════
// SEED DATA
// ═══════════════════════════════════════════════════════════════════════

export async function seedDefaultData(): Promise<void> {
  const resourceCount = await db.resources.count();

  if (resourceCount === 0) {
    const defaultResources: Omit<Resource, 'id' | 'updatedAt'>[] = [
      { name: 'Makanan', stock: 450, max: 1000, unit: 'kg', burnRate: 12.5, status: 'nominal', iconType: 'food' },
      { name: 'Air Bersih', stock: 1200, max: 5000, unit: 'L', burnRate: 85, status: 'nominal', iconType: 'water' },
      { name: 'Bahan Bakar', stock: 85, max: 500, unit: 'L', burnRate: 4.2, status: 'warning', iconType: 'fuel' },
      { name: 'Obat-obatan', stock: 12, max: 100, unit: 'kits', burnRate: 0.5, status: 'critical', iconType: 'meds' },
    ];

    for (const resource of defaultResources) {
      await addResource(resource);
    }
  }
}

// ═══════════════════════════════════════════════════════════════════════
// SUPPLY LOG OPERATIONS
// ═══════════════════════════════════════════════════════════════════════

export async function getSupplyLogs(limit: number = 50): Promise<SupplyLog[]> {
  return await db.supplyLogs.orderBy('timestamp').reverse().limit(limit).toArray();
}

export async function addSupplyLog(log: Omit<SupplyLog, 'id'>): Promise<SupplyLog> {
  const newLog: SupplyLog = {
    ...log,
    id: generateId()
  };
  await db.supplyLogs.add(newLog);
  return newLog;
}

export async function clearSupplyLogs(): Promise<void> {
  await db.supplyLogs.clear();
}