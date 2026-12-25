import type { Dept, ModeCategory, ModeDef } from './types';

export const DEPTS: Dept[] = ['CS', 'Stitching', 'Assembly', 'Stockfitting', 'Autocut'];
export const C2B_DEPTS: Dept[] = ['Stitching', 'Assembly'];

export const SF_GROUPS: Record<'dan' | 'son', string[]> = {
  dan: Array.from({ length: 22 }, (_, i) => `E${i + 1}`),
  son: Array.from({ length: 6 }, (_, i) => `Paint${i + 1}`),
};

export const SF_LINES: string[] = [...SF_GROUPS.dan, ...SF_GROUPS.son];

export const C2B_WORKSHOPS: Record<'A' | 'B', string[]> = {
  A: Array.from({ length: 14 }, (_, i) => `A${String(i + 1).padStart(2, '0')}`),
  B: Array.from({ length: 11 }, (_, i) => `B${String(i + 1).padStart(2, '0')}`),
};

export const C2B_LINES: string[] = [...C2B_WORKSHOPS.A, ...C2B_WORKSHOPS.B];

export const CS_LINES: string[] = Array.from({ length: 30 }, (_, i) => `F${String(i + 1).padStart(2, '0')}`);

const C2B_WORKSHOP_MAP = new Map<string, 'A' | 'B'>([
  ...C2B_WORKSHOPS.A.map((l): [string, 'A'] => [l, 'A']),
  ...C2B_WORKSHOPS.B.map((l): [string, 'B'] => [l, 'B']),
]);

export const getC2bWorkshop = (line: string): 'A' | 'B' | null => C2B_WORKSHOP_MAP.get(line.trim()) ?? null;

export const LINE_PREFIX: Record<Dept, string> = {
  CS: 'CS',
  Stitching: 'STT',
  Assembly: 'ASY',
  Stockfitting: 'STF',
  Autocut: '',
};

export const PLANNED_MODES = new Set<string>(['C1', 'C2', 'O2', 'O6', 'P1', 'P2', 'P3', 'P4', 'P5', 'P6', 'P7', 'P8']);
export const AC_PLANNED_CODES = ['P1', 'P2', 'P3', 'P4', 'P5', 'P6', 'P7', 'P8'] as const;

export const AC_TYPES = ['ATOM', 'EMMA', 'EM'] as const;

export const AC_MACHINES: string[] = [
  ...Array.from({ length: 13 }, (_, i) => `ATOM-${String(i + 1).padStart(2, '0')}`),
  ...Array.from({ length: 1 }, (_, i) => `EMMA-${String(i + 1).padStart(2, '0')}`),
  ...Array.from({ length: 10 }, (_, i) => `EM-${String(i + 1).padStart(2, '0')}`),
];

export const QB_LINES: Record<'A' | 'B' | 'C' | 'E', string[]> = {
  A: Array.from({ length: 16 }, (_, i) => `A${String(i + 1).padStart(2, '0')}`),
  B: Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, '0')),
  C: Array.from({ length: 16 }, (_, i) => `C${String(i + 1).padStart(2, '0')}`),
  E: Array.from({ length: 6 }, (_, i) => `E${String(i + 1).padStart(2, '0')}`),
};

export const QB_ALIAS: Record<string, string> = { A16: '16' };

export const qLineKey = (code: string): string => QB_ALIAS[code] ?? code;

export const OEE_THRESHOLDS = {
  good: 78,
  warn: 70,
} as const;

export const MODE_CATEGORIES: ModeCategory[] = ['T', 'Q', 'M', 'C', 'O', 'P'];

export const FIXED_MODES: ModeDef[] = [
  { code: 'T1', cat: 'T', vi: 'Hỏng máy', en: 'Machine breakdown', ko: '설비 고장' },
  { code: 'T2', cat: 'T', vi: 'Điện', en: 'Electrical', ko: '전기' },
  { code: 'T3', cat: 'T', vi: 'Khí nén', en: 'Compressed air', ko: '압축 공기' },
  { code: 'T4', cat: 'T', vi: 'Cảm biến', en: 'Sensor', ko: '센서' },
  { code: 'T5', cat: 'T', vi: 'Chỉnh máy', en: 'Machine adjustment', ko: '설비 조정' },
  { code: 'T6', cat: 'T', vi: 'Thay kim', en: 'Needle change', ko: '바늘 교체' },
  { code: 'T7', cat: 'T', vi: 'Sự cố kỹ thuật khác', en: 'Other technical issue', ko: '기타 기술 문제' },
  { code: 'Q1', cat: 'Q', vi: 'Lỗi chất lượng', en: 'Quality defect', ko: '품질 불량' },
  { code: 'Q2', cat: 'Q', vi: 'Hiệu chuẩn (Calibration)', en: 'Calibration', ko: '캘리브레이션' },
  { code: 'Q3', cat: 'Q', vi: 'Poka-yoke', en: 'Poka-yoke', ko: '포카요케 (Poka-yoke)' },
  { code: 'Q4', cat: 'Q', vi: 'Chỉnh tool / jig', en: 'Tool / jig adjustment', ko: '툴/지그 조정' },
  { code: 'Q5', cat: 'Q', vi: 'Xử lý hàng lỗi', en: 'Defect handling', ko: '불량 처리' },
  { code: 'M1', cat: 'M', vi: 'Thiếu liệu', en: 'Material shortage', ko: '자재 부족' },
  { code: 'M2', cat: 'M', vi: 'Chờ liệu', en: 'Waiting for material', ko: '자재 대기' },
  { code: 'M3', cat: 'M', vi: 'Sai liệu', en: 'Wrong material', ko: '자재 오류' },
  { code: 'M4', cat: 'M', vi: 'Chất lượng vật liệu', en: 'Material quality', ko: '자재 품질' },
  { code: 'C1', cat: 'C', vi: 'Đổi model (theo kế hoạch)', en: 'Planned model change', ko: '계획 모델 교체', planned: true },
  { code: 'C2', cat: 'C', vi: 'Đổi style (theo kế hoạch)', en: 'Planned style change', ko: '계획 스타일 교체', planned: true },
  { code: 'C3', cat: 'C', vi: 'Changeover ngoài kế hoạch', en: 'Unplanned changeover', ko: '비계획 교체 (QCO)' },
  { code: 'O1', cat: 'O', vi: 'Thiếu công nhân', en: 'Operator shortage', ko: '작업자 부족' },
  { code: 'O2', cat: 'O', vi: 'Họp đầu ngày / họp kế hoạch', en: 'Planned meeting', ko: '조회 / 계획 회의', planned: true },
  { code: 'O3', cat: 'O', vi: 'Vệ sinh (5S)', en: 'Cleaning (5S)', ko: '청소 (5S)' },
  { code: 'O4', cat: 'O', vi: 'Chờ hỗ trợ', en: 'Waiting for support', ko: '지원 대기' },
  { code: 'O5', cat: 'O', vi: 'Nguyên nhân khác', en: 'Other cause', ko: '기타 원인' },
  { code: 'O6', cat: 'O', vi: 'Cắt điện có kế hoạch', en: 'Planned power cut', ko: '계획 정전', planned: true },
  { code: 'P1', cat: 'P', vi: 'Dừng kế hoạch P1', en: 'Planned stop P1', ko: '계획 정지 P1', planned: true },
  { code: 'P2', cat: 'P', vi: 'Dừng kế hoạch P2', en: 'Planned stop P2', ko: '계획 정지 P2', planned: true },
  { code: 'P3', cat: 'P', vi: 'Dừng kế hoạch P3', en: 'Planned stop P3', ko: '계획 정지 P3', planned: true },
  { code: 'P4', cat: 'P', vi: 'Dừng kế hoạch P4', en: 'Planned stop P4', ko: '계획 정지 P4', planned: true },
  { code: 'P5', cat: 'P', vi: 'Dừng kế hoạch P5', en: 'Planned stop P5', ko: '계획 정지 P5', planned: true },
  { code: 'P6', cat: 'P', vi: 'Dừng kế hoạch P6', en: 'Planned stop P6', ko: '계획 정지 P6', planned: true },
  { code: 'P7', cat: 'P', vi: 'Dừng kế hoạch P7', en: 'Planned stop P7', ko: '계획 정지 P7', planned: true },
  { code: 'P8', cat: 'P', vi: 'Dừng kế hoạch P8', en: 'Planned stop P8', ko: '계획 정지 P8', planned: true },
];

export const MODE_MAP = new Map<string, ModeDef>(FIXED_MODES.map((m) => [m.code, m]));

export const DEFAULT_CONFIG = {
  dtLim: {
    C2B: { target: 60 },
    CS: { target: 45 },
    Stitching: { target: 45 },
    Assembly: { target: 40 },
    Stockfitting: { target: 35 },
    Autocut: { target: 30 },
  },
  shifts: [
    { id: 'S1', name: 'Shift 1', start: '07:30', end: '16:30', breakMin: 60 },
    { id: 'S2', name: 'Shift 2', start: '14:00', end: '22:00', breakMin: 30 },
    { id: 'S3', name: 'Shift 3', start: '22:00', end: '06:00', breakMin: 30 },
  ],
  lines: {
    CS: CS_LINES,
    Stitching: C2B_LINES,
    Stockfitting: SF_LINES,
    Assembly: C2B_LINES,
    Autocut: AC_MACHINES,
  },
  models: [
    'GR740',
    'IZ740',
    'MW860 V15',
    'MW880 V15',
    'MW880 V16',
    'MW880G V14 GTX',
    'MW880G V15 GTX',
    'PZ740',
    'U740 V2',
  ],
  proj: [],
  projAc: [],
  acCt: [],
  output: [],
  lbModels: [],
  layout: [],
  kwRules: [],
};

export const isPlannedMode = (code: string): boolean => {
  const norm = code.trim().toUpperCase();
  return PLANNED_MODES.has(norm) || norm === 'QCO';
};

export const getModeCategory = (code: string): ModeCategory => {
  const ch = code.trim().toUpperCase()[0];
  if (ch === 'T' || ch === 'Q' || ch === 'M' || ch === 'C' || ch === 'O' || ch === 'P') return ch;
  return 'O';
};
