export type ModuleId = 
  | 'dashboard' 
  | 'ai' 
  | 'pulse' 
  | 'atlas' 
  | 'medis' 
  | 'vault' 
  | 'akademi' 
  | 'spectra' 
  | 'grid' 
  | 'sentinel' 
  | 'nexus'
  | 'logistics'
  | 'atmos'
  | 'logbook'
  | 'calc'
  | 'sop'
  | 'morse';

export interface SystemStatus {
  online: boolean;
  latency?: number;
  load?: number;
  battery?: number;
}

export interface ChatMessage {
  role: 'user' | 'model';
  text: string;
  timestamp: number;
  thinking?: string;
}
