/**
 * ARKHA Backup System
 * Export/Import all data as JSON for offline backup
 */

import { db, User, Resource, Contribution, Marker, LogEntry, Checklist, Course, MeshNode, SyncFolder, Settings, SupplyLog } from './db';

export interface BackupData {
  version: number;
  exportedAt: number;
  exportedBy?: string;
  users: User[];
  resources: Resource[];
  contributions: Contribution[];
  markers: Marker[];
  logs: LogEntry[];
  checklists: Checklist[];
  courses: Course[];
  nodes: MeshNode[];
  folders: SyncFolder[];
  settings: Settings[];
  supplyLogs: SupplyLog[];
}

const BACKUP_VERSION = 1;

/**
 * Export all data to JSON
 */
export async function exportAllData(displayName?: string): Promise<Blob> {
  const data: BackupData = {
    version: BACKUP_VERSION,
    exportedAt: Date.now(),
    exportedBy: displayName,
    users: await db.users.toArray(),
    resources: await db.resources.toArray(),
    contributions: await db.contributions.toArray(),
    markers: await db.markers.toArray(),
    logs: await db.logs.toArray(),
    checklists: await db.checklists.toArray(),
    courses: await db.courses.toArray(),
    nodes: await db.nodes.toArray(),
    folders: await db.folders.toArray(),
    settings: await db.settings.toArray(),
    supplyLogs: await db.supplyLogs.toArray(),
  };

  const json = JSON.stringify(data, null, 2);
  return new Blob([json], { type: 'application/json' });
}

/**
 * Import data from backup file
 * @param merge - If true, merge with existing data. If false, replace all.
 */
export async function importBackup(
  file: File,
  options: { merge?: boolean; onProgress?: (pct: number) => void } = {}
): Promise<{ success: boolean; message: string; stats?: Record<string, number> }> {
  const { merge = false, onProgress } = options;

  try {
    const text = await file.text();
    const data = JSON.parse(text) as BackupData;

    // Validate version
    if (data.version > BACKUP_VERSION) {
      return {
        success: false,
        message: `Backup version ${data.version} is newer than supported version ${BACKUP_VERSION}. Please update ARKHA.`
      };
    }

    const stats: Record<string, number> = {};

    // Clear existing data if not merging
    if (!merge) {
      onProgress?.(10);
      await db.transaction('rw', [
        db.users, db.resources, db.contributions, db.markers,
        db.logs, db.checklists, db.courses, db.nodes, db.folders, db.settings, db.supplyLogs
      ], async () => {
        await Promise.all([
          db.users.clear(),
          db.resources.clear(),
          db.contributions.clear(),
          db.markers.clear(),
          db.logs.clear(),
          db.checklists.clear(),
          db.courses.clear(),
          db.nodes.clear(),
          db.folders.clear(),
          db.settings.clear(),
          db.supplyLogs.clear(),
        ]);
      });
    }

    onProgress?.(20);

    // Import each table
    await db.transaction('rw', [db.users, db.resources, db.contributions, db.markers], async () => {
      if (data.users && data.users.length > 0) {
        await db.users.bulkAdd(data.users as User[]);
        stats.users = data.users.length;
      }
      onProgress?.(30);

      if (data.resources && data.resources.length > 0) {
        await db.resources.bulkAdd(data.resources as Resource[]);
        stats.resources = data.resources.length;
      }
      onProgress?.(40);

      if (data.contributions && data.contributions.length > 0) {
        await db.contributions.bulkAdd(data.contributions as Contribution[]);
        stats.contributions = data.contributions.length;
      }
      onProgress?.(50);

      if (data.markers && data.markers.length > 0) {
        await db.markers.bulkAdd(data.markers as Marker[]);
        stats.markers = data.markers.length;
      }
      onProgress?.(60);
    });

    await db.transaction('rw', [db.logs, db.checklists, db.courses], async () => {
      if (data.logs && data.logs.length > 0) {
        await db.logs.bulkAdd(data.logs as LogEntry[]);
        stats.logs = data.logs.length;
      }
      onProgress?.(70);

      if (data.checklists && data.checklists.length > 0) {
        await db.checklists.bulkAdd(data.checklists as Checklist[]);
        stats.checklists = data.checklists.length;
      }
      onProgress?.(80);

      if (data.courses && data.courses.length > 0) {
        await db.courses.bulkAdd(data.courses as Course[]);
        stats.courses = data.courses.length;
      }
      onProgress?.(90);
    });

    await db.transaction('rw', [db.nodes, db.folders, db.settings, db.supplyLogs], async () => {
      if (data.nodes && data.nodes.length > 0) {
        await db.nodes.bulkAdd(data.nodes as MeshNode[]);
        stats.nodes = data.nodes.length;
      }
      if (data.folders && data.folders.length > 0) {
        await db.folders.bulkAdd(data.folders as SyncFolder[]);
        stats.folders = data.folders.length;
      }
      if (data.settings && data.settings.length > 0) {
        await db.settings.bulkAdd(data.settings as Settings[]);
        stats.settings = data.settings.length;
      }
      if (data.supplyLogs && data.supplyLogs.length > 0) {
        await db.supplyLogs.bulkAdd(data.supplyLogs as SupplyLog[]);
        stats.supplyLogs = data.supplyLogs.length;
      }
    });

    onProgress?.(100);

    const totalItems = Object.values(stats).reduce((a, b) => a + b, 0);
    return {
      success: true,
      message: `Successfully imported ${totalItems} items from backup.`,
      stats
    };

  } catch (error) {
    console.error('Import failed:', error);
    return {
      success: false,
      message: error instanceof Error ? error.message : 'Unknown error during import'
    };
  }
}

/**
 * Download backup file
 */
export function downloadBackup(blob: Blob, filename?: string): void {
  const date = new Date().toISOString().split('T')[0];
  const name = filename || `arkha-backup-${date}.json`;
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * Validate backup file structure
 */
export async function validateBackupFile(file: File): Promise<{ valid: boolean; error?: string; info?: string }> {
  try {
    const text = await file.text();
    const data = JSON.parse(text);

    if (!data.version || typeof data.version !== 'number') {
      return { valid: false, error: 'Missing or invalid version field' };
    }

    if (!data.exportedAt || typeof data.exportedAt !== 'number') {
      return { valid: false, error: 'Missing or invalid exportedAt field' };
    }

    const tables = ['users', 'resources', 'contributions', 'markers', 'logs', 'checklists', 'courses', 'settings'];
    const missing = tables.filter(t => !Array.isArray(data[t]));

    if (missing.length === tables.length) {
      return { valid: false, error: 'No valid data tables found in backup' };
    }

    const totalItems = tables.reduce((sum, t) => sum + (data[t]?.length || 0), 0);
    const exportDate = new Date(data.exportedAt).toLocaleString();

    return {
      valid: true,
      info: `Backup from ${exportDate} with ${totalItems} items`
    };

  } catch {
    return {
      valid: false,
      error: 'Invalid JSON file format'
    };
  }
}

/**
 * Auto-backup reminder - check if backup is overdue
 */
export async function isBackupOverdue(days: number = 7): Promise<boolean> {
  const lastBackup = await db.settings.get('lastBackup');
  if (!lastBackup) return true;

  const daysSinceBackup = (Date.now() - lastBackup.value) / (1000 * 60 * 60 * 24);
  return daysSinceBackup >= days;
}

export async function recordBackup(): Promise<void> {
  await db.settings.put({ key: 'lastBackup', value: Date.now() });
}