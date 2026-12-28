export const DEPARTMENTS = [
  { code: 'CS', name: 'CS', linePrefix: 'CS', isC2b: 0 },
  { code: 'Stitching', name: 'Stitching', linePrefix: 'STT', isC2b: 1 },
  { code: 'Assembly', name: 'Assembly', linePrefix: 'ASY', isC2b: 1 },
  { code: 'Stockfitting', name: 'Stockfitting', linePrefix: 'STF', isC2b: 0 },
  { code: 'Autocut', name: 'Autocut', linePrefix: '', isC2b: 0 },
] as const;

export const SHIFTS = [
  { id: 'S1', name: 'Shift 1', start: '07:30', end: '16:30', breakMin: 60 },
  { id: 'S2', name: 'Shift 2', start: '14:00', end: '22:00', breakMin: 30 },
  { id: 'S3', name: 'Shift 3', start: '22:00', end: '06:00', breakMin: 30 },
] as const;

export const MODES = [
  ['T1', 'T', 'Hỏng máy', 'Machine breakdown', '설비 고장', 0],
  ['T2', 'T', 'Điện', 'Electrical', '전기', 0],
  ['T3', 'T', 'Khí nén', 'Compressed air', '압축 공기', 0],
  ['T4', 'T', 'Cảm biến', 'Sensor', '센서', 0],
  ['T5', 'T', 'Chỉnh máy', 'Machine adjustment', '설비 조정', 0],
  ['T6', 'T', 'Thay kim', 'Needle change', '바늘 교체', 0],
  ['T7', 'T', 'Sự cố kỹ thuật khác', 'Other technical issue', '기타 기술 문제', 0],
  ['Q1', 'Q', 'Lỗi chất lượng', 'Quality defect', '품질 불량', 0],
  ['Q2', 'Q', 'Hiệu chuẩn (Calibration)', 'Calibration', '캘리브레이션', 0],
  ['Q3', 'Q', 'Poka-yoke', 'Poka-yoke', '포카요케 (Poka-yoke)', 0],
  ['Q4', 'Q', 'Chỉnh tool / jig', 'Tool / jig adjustment', '툴/지그 조정', 0],
  ['Q5', 'Q', 'Xử lý hàng lỗi', 'Defect handling', '불량 처리', 0],
  ['M1', 'M', 'Thiếu liệu', 'Material shortage', '자재 부족', 0],
  ['M2', 'M', 'Chờ liệu', 'Waiting for material', '자재 대기', 0],
  ['M3', 'M', 'Sai liệu', 'Wrong material', '자재 오류', 0],
  ['M4', 'M', 'Chất lượng vật liệu', 'Material quality', '자재 품질', 0],
  ['C1', 'C', 'Đổi model (theo kế hoạch)', 'Planned model change', '계획 모델 교체', 1],
  ['C2', 'C', 'Đổi style (theo kế hoạch)', 'Planned style change', '계획 스타일 교체', 1],
  ['C3', 'C', 'Changeover ngoài kế hoạch', 'Unplanned changeover', '비계획 교체 (QCO)', 0],
  ['O1', 'O', 'Thiếu công nhân', 'Operator shortage', '작업자 부족', 0],
  ['O2', 'O', 'Họp đầu ngày / họp kế hoạch', 'Planned meeting', '조회 / 계획 회의', 1],
  ['O3', 'O', 'Vệ sinh (5S)', 'Cleaning (5S)', '청소 (5S)', 0],
  ['O4', 'O', 'Chờ hỗ trợ', 'Waiting for support', '지원 대기', 0],
  ['O5', 'O', 'Nguyên nhân khác', 'Other cause', '기타 원인', 0],
  ['O6', 'O', 'Cắt điện có kế hoạch', 'Planned power cut', '계획 정전', 1],
  ['P1', 'P', 'Dừng kế hoạch P1', 'Planned stop P1', '계획 정지 P1', 1],
  ['P2', 'P', 'Dừng kế hoạch P2', 'Planned stop P2', '계획 정지 P2', 1],
  ['P3', 'P', 'Dừng kế hoạch P3', 'Planned stop P3', '계획 정지 P3', 1],
  ['P4', 'P', 'Dừng kế hoạch P4', 'Planned stop P4', '계획 정지 P4', 1],
  ['P5', 'P', 'Dừng kế hoạch P5', 'Planned stop P5', '계획 정지 P5', 1],
  ['P6', 'P', 'Dừng kế hoạch P6', 'Planned stop P6', '계획 정지 P6', 1],
  ['P7', 'P', 'Dừng kế hoạch P7', 'Planned stop P7', '계획 정지 P7', 1],
  ['P8', 'P', 'Dừng kế hoạch P8', 'Planned stop P8', '계획 정지 P8', 1],
] as const;

const MODE_CODES = new Set<string>(MODES.map((m) => m[0]));
const DEPT_CODES = new Set<string>(DEPARTMENTS.map((d) => d.code));
const SHIFT_IDS = new Set<string>(SHIFTS.map((s) => s.id));
const LINE_ALIAS: Record<string, string> = { A16: '16' };
const ANDON_RE = /\[Andon\s+(\d{1,2}:\d{2})>(\d{1,2}:\d{2})>(\d{1,2}:\d{2})\]/;

export interface RawRecord {
  id?: string;
  dp?: string;
  d?: string;
  l?: string;
  m?: string;
  p?: string;
  o?: string;
  s?: string;
  e?: string;
  md?: string;
  n?: string;
  g?: string;
  model?: string;
  shiftId?: string;
  andonCall?: string;
  andonArrive?: string;
  andonRepair?: string;
  user?: string;
  updatedAt?: string;
}

export interface NormalizedRecord {
  id: string;
  deptCode: string;
  workDate: string;
  lineCode: string;
  lineId: string;
  machineCode: string;
  processName: string;
  machineId: string | null;
  modeCode: string | null;
  shiftId: string | null;
  model: string;
  operator: string;
  startTime: string;
  endTime: string;
  notes: string;
  groupTag: string;
  andonCall: string;
  andonArrive: string;
  andonRepair: string;
  userName: string;
  updatedAt: string;
}

export function normalizeLineCode(code: string): string {
  const trimmed = code.trim();
  return LINE_ALIAS[trimmed] ?? trimmed;
}

export function normalizeRecord(r: RawRecord, fallbackId: string, defaultUser: string, now: string): NormalizedRecord {
  const dp = DEPT_CODES.has(r.dp ?? '') ? (r.dp as string) : 'CS';
  const lineCode = normalizeLineCode(r.l || '');
  const lineId = `${dp}|${lineCode}`;
  const machineCode = (r.m || '').trim();
  const processName = (r.p || '').trim();
  const machineId = machineCode ? `${dp}|${machineCode}|${processName}` : null;

  // Handle legacy v1 swap where md holds model (e.g. "530") and g holds mode code (e.g. "T1").
  const rawMd = (r.md || '').trim();
  const rawMdUp = rawMd.toUpperCase();
  const rawG = (r.g || '').trim();
  const rawGUp = rawG.toUpperCase();

  let modeCode: string | null = null;
  let model = (r.model || '').trim();
  let groupTag = '';

  if (MODE_CODES.has(rawMdUp)) {
    modeCode = rawMdUp;
    groupTag = rawG;
  } else if (MODE_CODES.has(rawGUp)) {
    modeCode = rawGUp;
    if (!model && rawMd) model = rawMd;
    groupTag = rawGUp;
  } else {
    groupTag = rawG;
    if (!model && rawMd) model = rawMd;
  }

  // Extract shift marker from overloaded Autocut operator field ("oee|1" -> shift "S1").
  const rawO = (r.o || '').trim();
  let shiftId: string | null = SHIFT_IDS.has(r.shiftId ?? '') ? (r.shiftId as string) : null;
  let operator = rawO;
  const oeeMatch = /^oee\|(\d+)$/i.exec(rawO);
  if (oeeMatch) {
    const candidate = `S${oeeMatch[1]}`;
    if (SHIFT_IDS.has(candidate)) shiftId = shiftId ?? candidate;
    operator = '';
  }

  const rawNotes = (r.n || '').trim();
  const andon = ANDON_RE.exec(rawNotes);
  const notes = rawNotes;

  return {
    id: r.id || fallbackId,
    deptCode: dp,
    workDate: (r.d || '').trim(),
    lineCode,
    lineId,
    machineCode,
    processName,
    machineId,
    modeCode,
    shiftId,
    model,
    operator,
    startTime: (r.s || '00:00').trim(),
    endTime: (r.e || '00:00').trim(),
    notes,
    groupTag,
    andonCall: (r.andonCall || andon?.[1] || '').trim(),
    andonArrive: (r.andonArrive || andon?.[2] || '').trim(),
    andonRepair: (r.andonRepair || andon?.[3] || '').trim(),
    userName: (r.user || defaultUser).trim(),
    updatedAt: r.updatedAt || now,
  };
}

export function buildDimensionSeedStatements(mode: 'ignore' | 'update' = 'update') {
  const onConflict = (updates: string) => mode === 'ignore' ? 'DO NOTHING' : `DO UPDATE SET ${updates}`;
  return [
    ...DEPARTMENTS.map((d) => ({
      sql: `INSERT INTO departments (code, name, line_prefix, is_c2b)
            VALUES (?, ?, ?, ?)
            ON CONFLICT(code) ${onConflict('name=excluded.name, line_prefix=excluded.line_prefix, is_c2b=excluded.is_c2b')}`,
      args: [d.code, d.name, d.linePrefix, d.isC2b],
    })),
    ...SHIFTS.map((s) => ({
      sql: `INSERT INTO shifts (id, name, start_time, end_time, break_min)
            VALUES (?, ?, ?, ?, ?)
            ON CONFLICT(id) ${onConflict('name=excluded.name, start_time=excluded.start_time, end_time=excluded.end_time, break_min=excluded.break_min')}`,
      args: [s.id, s.name, s.start, s.end, s.breakMin],
    })),
    ...MODES.map(([code, cat, vi, en, ko, isPlanned]) => ({
      sql: `INSERT INTO modes (code, category, name_vi, name_en, name_ko, is_planned)
            VALUES (?, ?, ?, ?, ?, ?)
            ON CONFLICT(code) ${onConflict('category=excluded.category, name_vi=excluded.name_vi, name_en=excluded.name_en, name_ko=excluded.name_ko, is_planned=excluded.is_planned')}`,
      args: [code, cat, vi, en, ko, isPlanned],
    })),
  ];
}

export function buildUpsertRecordStatements(rec: NormalizedRecord, mode: 'ignore' | 'update' = 'update') {
  const stmts: Array<{ sql: string; args: Array<string | number | null> }> = [
    {
      sql: `INSERT OR IGNORE INTO lines (id, dept_code, code) VALUES (?, ?, ?)`,
      args: [rec.lineId, rec.deptCode, rec.lineCode],
    },
  ];

  if (rec.machineId) {
    stmts.push({
      sql: `INSERT OR IGNORE INTO machines (id, dept_code, line_id, code, process_name) VALUES (?, ?, ?, ?, ?)`,
      args: [rec.machineId, rec.deptCode, rec.lineId, rec.machineCode, rec.processName],
    });
  }

  stmts.push({
    sql:
      mode === 'ignore'
        ? `INSERT INTO records (id, dept_code, work_date, line_id, machine_id, mode_code, shift_id, model, operator, start_time, end_time, notes, group_tag, andon_call, andon_arrive, andon_repair, user_name, updated_at, deleted_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL)
           ON CONFLICT(id) DO NOTHING`
        : `INSERT INTO records (id, dept_code, work_date, line_id, machine_id, mode_code, shift_id, model, operator, start_time, end_time, notes, group_tag, andon_call, andon_arrive, andon_repair, user_name, updated_at, deleted_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL)
           ON CONFLICT(id) DO UPDATE SET
             dept_code=excluded.dept_code, work_date=excluded.work_date, line_id=excluded.line_id,
             machine_id=excluded.machine_id, mode_code=excluded.mode_code, shift_id=excluded.shift_id,
             model=excluded.model, operator=excluded.operator, start_time=excluded.start_time,
             end_time=excluded.end_time, notes=excluded.notes, group_tag=excluded.group_tag,
             andon_call=excluded.andon_call, andon_arrive=excluded.andon_arrive, andon_repair=excluded.andon_repair,
             user_name=excluded.user_name, updated_at=excluded.updated_at, deleted_at=NULL`,
    args: [
      rec.id, rec.deptCode, rec.workDate, rec.lineId, rec.machineId, rec.modeCode, rec.shiftId,
      rec.model, rec.operator, rec.startTime, rec.endTime, rec.notes, rec.groupTag,
      rec.andonCall, rec.andonArrive, rec.andonRepair, rec.userName, rec.updatedAt,
    ],
  });

  return stmts;
}
