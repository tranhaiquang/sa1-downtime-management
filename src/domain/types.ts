export type Dept = 'CS' | 'Stitching' | 'Assembly' | 'Stockfitting' | 'Autocut';
export type ViewDept = Dept | 'C2B' | 'All';
export type ModeCategory = 'T' | 'Q' | 'M' | 'C' | 'O' | 'P';
export type Lang = 'vi' | 'en' | 'ko';

export interface DowntimeRecord {
  id: string;
  dp: Dept;
  d: string;          // YYYY-MM-DD
  l: string;          // Line code or Autocut machine ID
  m: string;          // Machine code
  p: string;          // Process name
  o: string;          // Operator or oee|shift marker
  s: string;          // Start HH:mm
  e: string;          // End HH:mm
  md: string;         // Mode code (T1..O6, P1..P8)
  n: string;          // Notes
  g: string;          // Group / shift tag (e.g. T1)
  model?: string;     // Shoe model (e.g. 530, YU680 V6)
  shiftId?: string;   // Normalized shift ID (e.g. S1)
  andonCall?: string;   // Optional HH:mm
  andonArrive?: string; // Optional HH:mm
  andonRepair?: string; // Optional HH:mm
  user?: string;
  updatedAt?: string;
  deletedAt?: string | null;
}

export type MetricRow = Pick<DowntimeRecord, 'dp' | 'd' | 'l' | 'md' | 'm' | 'p' | 'model'> & {
  minutes: number;
  events: number;
  issues: number;
  deletedAt?: never;
};

export interface ModeDef {
  code: string;
  cat: ModeCategory;
  vi: string;
  en: string;
  ko: string;
  planned?: boolean;
}

export interface DailyOutputPoint {
  date: string;
  line: string;
  dp: Dept;
  actual: number;
  target: number;
  downtimeMin: number;
  planPct: number;
}

export interface LBStation {
  id: string;
  name: string;
  ct: number;       // cycle time, seconds per pair
  workers: number;
  kind: 'VA' | 'NVA' | 'NNVA';
}

export interface LBModel {
  id: string;
  name: string;
  demand: number;   // pairs per shift
  availMin: number; // working minutes per shift
  stations: LBStation[];
}

export interface LayoutItem {
  id: string;
  code: string;     // machine code (matches record.m / record.l)
  x: number;
  z: number;
  rot: number;      // degrees
}

export interface ActionProject {
  id: string;
  title: string;
  dept: ViewDept;
  line: string;
  owner: string;
  startDate?: string; // YYYY-MM-DD (Gantt start; defaults to dueDate-based span in UI)
  dueDate: string; // YYYY-MM-DD
  status: 'open' | 'in_progress' | 'done';
  targetPct: number;
  note: string;
}

export interface AppConfig {
  dtLim: Record<string, { target: number; ucl?: number }>;
  shifts: Array<{ id: string; name: string; start: string; end: string; breakMin: number }>;
  lines: Record<string, string[]>;
  models: string[];
  proj: ActionProject[];
  projAc: ActionProject[];
  acCt: Array<[string, string, string, number]>; // [machineType, model, part, cycleSec]
  output?: DailyOutputPoint[];
  lbModels?: LBModel[];
  layout?: LayoutItem[];
  kwRules?: Array<{ keyword: string; mode: string }>;
  [key: string]: unknown;
}

export interface AuditIssue {
  recordId: string;
  field: 's' | 'e' | 'd' | 'l' | 'md' | 'p' | 'duplicate';
  severity: 'error' | 'warn';
  code: string;
  message: string;
}

export interface UpsertResult {
  ok: true;
  n: number;
  conflicts: string[];
  at: Record<string, string>;
}
