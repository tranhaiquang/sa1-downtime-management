import type { Lang } from '../domain/types';

export interface Translations {
  brand: string;
  plantTag: string;
  offlineBadge: string;
  tursoBadge: string;
  syncing: string;
  nav: {
    dashboard: string;
    quickEntry: string;
    records: string;
    andon: string;
    autocut: string;
    projects: string;
    settings: string;
  };
  depts: {
    C2B: string;
    All: string;
    CS: string;
    Stitching: string;
    Stockfitting: string;
    Assembly: string;
    Autocut: string;
  };
  common: {
    save: string;
    cancel: string;
    delete: string;
    undo: string;
    deletedToast: string;
    savedToast: string;
    conflictError: string;
    minutes: string;
    events: string;
    pairs: string;
    search: string;
    allLines: string;
    noData: string;
    loading: string;
    date: string;
    line: string;
    machine: string;
    process: string;
    mode: string;
    start: string;
    end: string;
    duration: string;
    note: string;
    actions: string;
    status: string;
  };
  dashboard: {
    title: string;
    subtitle: string;
    actionCardTitle: string;
    totalDt: string;
    unplannedDt: string;
    plannedDt: string;
    avgEvent: string;
    affectedLines: string;
    trendTitle: string;
    trendSub: string;
    paretoTitle: string;
    paretoSub: string;
    topMachinesTitle: string;
    topMachinesSub: string;
    drillDownHint: string;
    targetLabel: string;
    uclLabel: string;
    plannedTag: string;
    unplannedTag: string;
    c2bBreakdown: string;
    pairsLostLabel: string;
    noOverdue: string;
    overdueActions: string;
    auditIssues: string;
    highDtDays: string;
  };
  quick: {
    title: string;
    subtitle: string;
    stepStop: string;
    stepStart: string;
    runningTimer: string;
    chooseDept: string;
    chooseLine: string;
    chooseCategory: string;
    chooseMode: string;
    machineCode: string;
    processName: string;
    operatorOptional: string;
    saveEntry: string;
    todaySummary: string;
    savedConfirm: string;
    offlineQueued: string;
    resetTimer: string;
  };
  records: {
    title: string;
    subtitle: string;
    tabAll: string;
    tabAudit: string;
    addRecord: string;
    exportCsv: string;
    issueCount: string;
    noIssues: string;
    error: string;
    warn: string;
  };
  andon: {
    title: string;
    subtitle: string;
    callTime: string;
    arriveTime: string;
    repairTime: string;
    responseMin: string;
    repairMin: string;
    totalCalls: string;
    avgResponse: string;
    avgRepair: string;
    empty: string;
  };
  autocut: {
    title: string;
    subtitle: string;
    oeeFormula: string;
    availability: string;
    performance: string;
    quality: string;
    pairsLost: string;
    goodLabel: string;
    warnLabel: string;
    badLabel: string;
    cycleRefTitle: string;
  };
  projects: {
    title: string;
    subtitle: string;
    addProject: string;
    owner: string;
    dueDate: string;
    targetPct: string;
    open: string;
    inProgress: string;
    done: string;
    empty: string;
  };
  settings: {
    title: string;
    subtitle: string;
    dtLimitTitle: string;
    targetDtMin: string;
    backendStatus: string;
    backendTursoDesc: string;
    backendOfflineDesc: string;
    resetDemo: string;
    exportJson: string;
    importJson: string;
    saveConfig: string;
  };
}

export const TRANSLATIONS: Record<Lang, Translations> = {
  vi: {
    brand: 'Downtime Management',
    plantTag: 'SA1',
    offlineBadge: 'Offline · Seed',
    tursoBadge: 'Turso Live',
    syncing: 'Đang đồng bộ...',
    nav: {
      dashboard: 'Tổng quan',
      quickEntry: 'Nhập nhanh',
      records: 'Dữ liệu & Kiểm tra',
      andon: 'Andon',
      autocut: 'Autocut OEE',
      projects: 'Dự án Kaizen',
      settings: 'Cài đặt',
    },
    depts: {
      C2B: 'C2B',
      All: 'Tất cả (trừ AC)',
      CS: 'CS',
      Stitching: 'May (STT)',
      Stockfitting: 'Gá đế (STF)',
      Assembly: 'Gò (ASS)',
      Autocut: 'Autocut',
    },
    common: {
      save: 'Lưu',
      cancel: 'Hủy',
      delete: 'Xóa',
      undo: 'Hoàn tác',
      deletedToast: 'Đã xóa bản ghi',
      savedToast: 'Đã lưu dữ liệu',
      conflictError: 'Xung đột: thiết bị khác vừa sửa bản ghi này. Tải lại rồi thử lại.',
      minutes: 'phút',
      events: 'lần',
      pairs: 'đôi',
      search: 'Tìm máy, công đoạn, mode...',
      allLines: 'Tất cả chuyền',
      noData: 'Chưa có dữ liệu cho bộ lọc hiện tại',
      loading: 'Đang tải dữ liệu...',
      date: 'Ngày',
      line: 'Chuyền',
      machine: 'Máy',
      process: 'Công đoạn',
      mode: 'Mã dừng (Mode)',
      start: 'Bắt đầu',
      end: 'Kết thúc',
      duration: 'Thời lượng',
      note: 'Ghi chú',
      actions: 'Thao tác',
      status: 'Trạng thái',
    },
    dashboard: {
      title: 'Bảng điều khiển Downtime',
      subtitle: 'Theo dõi dừng chuyền, giới hạn kiểm soát UCL, Pareto và hành động cải tiến',
      actionCardTitle: 'Việc cần xử lý tuần này',
      totalDt: 'Tổng Downtime',
      unplannedDt: 'Ngoài kế hoạch',
      plannedDt: 'Có kế hoạch',
      avgEvent: 'TB / lần dừng',
      affectedLines: 'Chuyền phát sinh',
      trendTitle: 'Xu hướng Downtime theo ngày',
      trendSub: 'Dừng ngoài kế hoạch so với Target DT và đường UCL (mean + 3σ)',
      paretoTitle: 'Pareto theo Mode dừng',
      paretoSub: 'Sắp xếp giảm dần theo phút dừng; bấm cột để xem Top công đoạn',
      topMachinesTitle: 'Top 10 máy dừng nhiều nhất',
      topMachinesSub: 'Xếp hạng theo tổng phút dừng để ưu tiên bảo trì (PM)',
      drillDownHint: 'Bấm để xem chi tiết',
      targetLabel: 'Target DT',
      uclLabel: 'UCL (3σ)',
      plannedTag: 'Có kế hoạch',
      unplannedTag: 'Ngoài kế hoạch',
      c2bBreakdown: 'Phân rã luồng C2B (STT · STF · ASS)',
      pairsLostLabel: 'Sản lượng mất ước tính',
      noOverdue: 'Không có hành động trễ hạn',
      overdueActions: 'action trễ hạn',
      auditIssues: 'lỗi dữ liệu cần rà soát',
      highDtDays: 'ngày vượt Target DT',
    },
    quick: {
      title: 'Nhập nhanh tại chuyền',
      subtitle: 'Bấm 2 bước khi máy dừng và chạy lại (< 30 giây)',
      stepStop: 'MÁY DỪNG',
      stepStart: 'ĐÃ CHẠY LẠI',
      runningTimer: 'Thời gian đang dừng',
      chooseDept: 'Bộ phận',
      chooseLine: 'Chuyền',
      chooseCategory: 'Nhóm nguyên nhân',
      chooseMode: 'Chọn mã dừng',
      machineCode: 'Mã máy',
      processName: 'Công đoạn',
      operatorOptional: 'Người ghi (tuỳ chọn)',
      saveEntry: 'Ghi nhận lần dừng',
      todaySummary: 'Tóm tắt hôm nay',
      savedConfirm: 'Đã ghi',
      offlineQueued: 'Đã lưu tạm offline, sẽ tự đồng bộ khi có mạng.',
      resetTimer: 'Đặt lại đồng hồ',
    },
    records: {
      title: 'Dữ liệu & Kiểm tra chất lượng',
      subtitle: 'Quản lý bản ghi dừng chuyền, phát hiện lỗi thời gian, trùng lặp và thiếu công đoạn',
      tabAll: 'Tất cả bản ghi',
      tabAudit: 'Kiểm tra dữ liệu',
      addRecord: 'Thêm dòng',
      exportCsv: 'Xuất CSV',
      issueCount: 'Cảnh báo',
      noIssues: 'Dữ liệu sạch — không phát hiện lỗi.',
      error: 'Lỗi',
      warn: 'Cảnh báo',
    },
    andon: {
      title: 'Bảng theo dõi Andon',
      subtitle: 'Đo thời gian phản hồi (Call → Arrive) và thời gian sửa chữa (Arrive → Repair)',
      callTime: 'Gọi (Call)',
      arriveTime: 'Có mặt (Arrive)',
      repairTime: 'Hoàn tất (Repair)',
      responseMin: 'Phản hồi',
      repairMin: 'Sửa chữa',
      totalCalls: 'Tổng cuộc gọi',
      avgResponse: 'TB phản hồi',
      avgRepair: 'TB sửa chữa',
      empty: 'Chưa có bản ghi Andon (gắn thẻ [Andon HH:mm>HH:mm>HH:mm] hoặc nhập trực tiếp).',
    },
    autocut: {
      title: 'Autocut OEE',
      subtitle: 'Tách riêng khỏi góc nhìn All — tính OEE = Availability × Performance × Quality',
      oeeFormula: 'OEE = A × P × Q',
      availability: 'Availability (A)',
      performance: 'Performance (P)',
      quality: 'Quality (Q)',
      pairsLost: 'Đôi mất (CT)',
      goodLabel: 'Đạt (≥ 78%)',
      warnLabel: 'Theo dõi (70–78%)',
      badLabel: 'Cảnh báo (< 70%)',
      cycleRefTitle: 'Tham chiếu Cycle Time (giây)',
    },
    projects: {
      title: 'Dự án Kaizen & Action Plan',
      subtitle: 'Biến nguyên nhân gốc (Root Cause) thành hành động có người phụ trách và hạn đóng',
      addProject: 'Thêm hành động',
      owner: 'PIC (Phụ trách)',
      dueDate: 'Hạn hoàn thành',
      targetPct: 'Mục tiêu giảm DT (%)',
      open: 'Mở',
      inProgress: 'Đang làm',
      done: 'Hoàn thành',
      empty: 'Chưa có hành động cải tiến nào. Thêm mục đầu tiên để theo dõi tuần.',
    },
    settings: {
      title: 'Cài đặt hệ thống',
      subtitle: 'Cấu hình Target DT, trạng thái kết nối Turso và sao lưu dữ liệu',
      dtLimitTitle: 'Giới hạn Target DT theo bộ phận (phút/ngày)',
      targetDtMin: 'Target DT (phút)',
      backendStatus: 'Trạng thái cơ sở dữ liệu',
      backendTursoDesc: 'Đang kết nối trực tiếp với Turso (libSQL) qua Vercel Serverless API.',
      backendOfflineDesc: 'Chưa cấu hình TURSO_DATABASE_URL — app đang chạy cục bộ bằng seed.json + localStorage.',
      resetDemo: 'Nạp lại dữ liệu seed',
      exportJson: 'Xuất JSON',
      importJson: 'Nhập JSON',
      saveConfig: 'Lưu cấu hình',
    },
  },
  en: {
    brand: 'Downtime Management',
    plantTag: 'SA1',
    offlineBadge: 'Offline · Seed',
    tursoBadge: 'Turso Live',
    syncing: 'Syncing...',
    nav: {
      dashboard: 'Dashboard',
      quickEntry: 'Quick Entry',
      records: 'Records & Audit',
      andon: 'Andon',
      autocut: 'Autocut OEE',
      projects: 'Kaizen Actions',
      settings: 'Settings',
    },
    depts: {
      C2B: 'C2B',
      All: 'All (excl. AC)',
      CS: 'CS',
      Stitching: 'Stitching (STT)',
      Stockfitting: 'Stockfitting (STF)',
      Assembly: 'Assembly (ASS)',
      Autocut: 'Autocut',
    },
    common: {
      save: 'Save',
      cancel: 'Cancel',
      delete: 'Delete',
      undo: 'Undo',
      deletedToast: 'Record deleted',
      savedToast: 'Saved',
      conflictError: 'Conflict: another device updated this record. Reload and retry.',
      minutes: 'min',
      events: 'events',
      pairs: 'pairs',
      search: 'Search machine, process, mode...',
      allLines: 'All lines',
      noData: 'No data for the current filter',
      loading: 'Loading data...',
      date: 'Date',
      line: 'Line',
      machine: 'Machine',
      process: 'Process',
      mode: 'Downtime Mode',
      start: 'Start',
      end: 'End',
      duration: 'Duration',
      note: 'Note',
      actions: 'Actions',
      status: 'Status',
    },
    dashboard: {
      title: 'Downtime Dashboard',
      subtitle: 'Line stop tracking, UCL control limits, Pareto analysis, and Kaizen actions',
      actionCardTitle: 'Action needed this week',
      totalDt: 'Total Downtime',
      unplannedDt: 'Unplanned DT',
      plannedDt: 'Planned DT',
      avgEvent: 'Avg / stop',
      affectedLines: 'Affected lines',
      trendTitle: 'Daily Downtime Trend',
      trendSub: 'Unplanned DT against Target DT and UCL (mean + 3σ)',
      paretoTitle: 'Downtime Mode Pareto',
      paretoSub: 'Ranked by minutes; click a bar to drill down to top processes',
      topMachinesTitle: 'Top 10 Machines by DT',
      topMachinesSub: 'Ranked by total minutes to prioritize Preventive Maintenance (PM)',
      drillDownHint: 'Click to drill down',
      targetLabel: 'Target DT',
      uclLabel: 'UCL (3σ)',
      plannedTag: 'Planned',
      unplannedTag: 'Unplanned',
      c2bBreakdown: 'C2B Flow Breakdown (STT · STF · ASS)',
      pairsLostLabel: 'Est. pairs lost',
      noOverdue: 'No overdue actions',
      overdueActions: 'overdue actions',
      auditIssues: 'data audit issues',
      highDtDays: 'days above Target DT',
    },
    quick: {
      title: 'Line Quick Entry',
      subtitle: '2-tap Stop & Start timer for shop-floor tablets (< 30 sec)',
      stepStop: 'MACHINE STOPPED',
      stepStart: 'RUNNING AGAIN',
      runningTimer: 'Elapsed stop time',
      chooseDept: 'Department',
      chooseLine: 'Line',
      chooseCategory: 'Cause Category',
      chooseMode: 'Select Mode',
      machineCode: 'Machine code',
      processName: 'Process',
      operatorOptional: 'Reporter (optional)',
      saveEntry: 'Log Downtime',
      todaySummary: "Today's summary",
      savedConfirm: 'Logged',
      offlineQueued: 'Queued offline — will sync automatically when online.',
      resetTimer: 'Reset timer',
    },
    records: {
      title: 'Records & Data Audit',
      subtitle: 'Manage downtime entries, invalid timestamps, duplicates, and missing processes',
      tabAll: 'All Records',
      tabAudit: 'Data Audit',
      addRecord: 'Add row',
      exportCsv: 'Export CSV',
      issueCount: 'Issues',
      noIssues: 'Clean dataset — zero issues found.',
      error: 'Error',
      warn: 'Warning',
    },
    andon: {
      title: 'Andon Response Board',
      subtitle: 'Track response time (Call → Arrive) and repair time (Arrive → Repair)',
      callTime: 'Call',
      arriveTime: 'Arrive',
      repairTime: 'Repair',
      responseMin: 'Response',
      repairMin: 'Repair',
      totalCalls: 'Total Calls',
      avgResponse: 'Avg Response',
      avgRepair: 'Avg Repair',
      empty: 'No Andon records yet (native fields or [Andon HH:mm>HH:mm>HH:mm] tag).',
    },
    autocut: {
      title: 'Autocut OEE',
      subtitle: 'Tracked separately from All view — OEE = Availability × Performance × Quality',
      oeeFormula: 'OEE = A × P × Q',
      availability: 'Availability (A)',
      performance: 'Performance (P)',
      quality: 'Quality (Q)',
      pairsLost: 'Pairs Lost (CT)',
      goodLabel: 'Good (≥ 78%)',
      warnLabel: 'Watch (70–78%)',
      badLabel: 'Critical (< 70%)',
      cycleRefTitle: 'Cycle Time Reference (sec)',
    },
    projects: {
      title: 'Kaizen & Action Plan',
      subtitle: 'Convert root causes into owned actions with clear target due dates',
      addProject: 'Add Action',
      owner: 'PIC (Owner)',
      dueDate: 'Due Date',
      targetPct: 'DT Reduction Target (%)',
      open: 'Open',
      inProgress: 'In Progress',
      done: 'Done',
      empty: 'No Kaizen actions yet. Add your first weekly action item.',
    },
    settings: {
      title: 'System Settings',
      subtitle: 'Configure Target DT limits, Turso connection status, and backup tools',
      dtLimitTitle: 'Target DT by Department (min/day)',
      targetDtMin: 'Target DT (min)',
      backendStatus: 'Database Status',
      backendTursoDesc: 'Connected to Turso (libSQL) via Vercel Serverless API.',
      backendOfflineDesc: 'TURSO_DATABASE_URL not detected — running offline with seed.json + localStorage.',
      resetDemo: 'Reload seed data',
      exportJson: 'Export JSON',
      importJson: 'Import JSON',
      saveConfig: 'Save Config',
    },
  },
  ko: {
    brand: 'Downtime Management',
    plantTag: 'SA1',
    offlineBadge: '오프라인 · Seed',
    tursoBadge: 'Turso 실시간',
    syncing: '동기화 중...',
    nav: {
      dashboard: '대시보드',
      quickEntry: '빠른 입력',
      records: '데이터 · 점검',
      andon: '안돈 (Andon)',
      autocut: 'Autocut OEE',
      projects: '개선 과제 (Kaizen)',
      settings: '설정',
    },
    depts: {
      C2B: 'C2B',
      All: '전체 (AC 제외)',
      CS: 'CS',
      Stitching: '재봉 (STT)',
      Stockfitting: '저부 (STF)',
      Assembly: '성형 (ASS)',
      Autocut: 'Autocut',
    },
    common: {
      save: '저장',
      cancel: '취소',
      delete: '삭제',
      undo: '실행 취소',
      deletedToast: '기록이 삭제되었습니다',
      savedToast: '저장 완료',
      conflictError: '충돌: 다른 기기에서 이미 수정되었습니다. 새로고침 후 다시 시도하세요.',
      minutes: '분',
      events: '건',
      pairs: '족',
      search: '설비, 공정, 코드 검색...',
      allLines: '전체 라인',
      noData: '현재 필터에 해당하는 데이터가 없습니다',
      loading: '데이터 로딩 중...',
      date: '일자',
      line: '라인',
      machine: '설비',
      process: '공정',
      mode: '정지 코드 (Mode)',
      start: '시작',
      end: '종료',
      duration: '소요 시간',
      note: '비고',
      actions: '작업',
      status: '상태',
    },
    dashboard: {
      title: '다운타임 대시보드',
      subtitle: '라인 정지 현황, UCL 관리상한선, 파레토 분석 및 개선 활동 추적',
      actionCardTitle: '금주 조치 필요 사항',
      totalDt: '총 다운타임',
      unplannedDt: '비계획 정지',
      plannedDt: '계획 정지',
      avgEvent: '건당 평균',
      affectedLines: '발생 라인 수',
      trendTitle: '일자별 다운타임 추이',
      trendSub: '비계획 정지 vs 목표 DT 및 관리상한선 UCL (mean + 3σ)',
      paretoTitle: '정지 코드 파레토 (Pareto)',
      paretoSub: '정지 시간순 정렬; 막대 클릭 시 상위 공정 조회',
      topMachinesTitle: '상위 10대 정지 설비',
      topMachinesSub: '예방보전(PM) 우선순위 선정을 위한 설비별 누적 시간',
      drillDownHint: '클릭하여 상세 보기',
      targetLabel: '목표 DT',
      uclLabel: 'UCL (3σ)',
      plannedTag: '계획 정지',
      unplannedTag: '비계획 정지',
      c2bBreakdown: 'C2B 흐름별 현황 (STT · STF · ASS)',
      pairsLostLabel: '예상 생산 손실',
      noOverdue: '지연된 개선 과제 없음',
      overdueActions: '지연 과제',
      auditIssues: '데이터 점검 필요 항목',
      highDtDays: '목표 DT 초과 일수',
    },
    quick: {
      title: '현장 빠른 입력',
      subtitle: '태블릿용 2단계 정지/가동 타이머 (< 30초)',
      stepStop: '설비 정지',
      stepStart: '재가동 완료',
      runningTimer: '경과 정지 시간',
      chooseDept: '부서',
      chooseLine: '라인',
      chooseCategory: '원인 분류',
      chooseMode: '정지 코드 선택',
      machineCode: '설비 코드',
      processName: '공정명',
      operatorOptional: '입력자 (선택)',
      saveEntry: '정지 기록 저장',
      todaySummary: '금일 요약',
      savedConfirm: '기록됨',
      offlineQueued: '오프라인 임시 저장됨 — 연결 시 자동 동기화됩니다.',
      resetTimer: '타이머 초기화',
    },
    records: {
      title: '데이터 관리 및 품질 점검',
      subtitle: '정지 기록 수정, 시간 오류·중복·공정 누락 자동 점검',
      tabAll: '전체 기록',
      tabAudit: '데이터 점검',
      addRecord: '행 추가',
      exportCsv: 'CSV 내보내기',
      issueCount: '점검 항목',
      noIssues: '데이터 정상 — 오류 항목이 없습니다.',
      error: '오류',
      warn: '경고',
    },
    andon: {
      title: '안돈 (Andon) 대응 현황',
      subtitle: '호출→도착 대응 시간 및 도착→수리 완료 시간 분석',
      callTime: '호출 (Call)',
      arriveTime: '도착 (Arrive)',
      repairTime: '완료 (Repair)',
      responseMin: '대응',
      repairMin: '수리',
      totalCalls: '총 호출 수',
      avgResponse: '평균 대응',
      avgRepair: '평균 수리',
      empty: '안돈 기록이 없습니다.',
    },
    autocut: {
      title: 'Autocut 설비종합효율 (OEE)',
      subtitle: '전체(All) 뷰와 분리 집계 — OEE = 시간가동률 × 성능가동률 × 양품률',
      oeeFormula: 'OEE = A × P × Q',
      availability: '시간가동률 (A)',
      performance: '성능가동률 (P)',
      quality: '양품률 (Q)',
      pairsLost: '손실 수량 (CT)',
      goodLabel: '양호 (≥ 78%)',
      warnLabel: '주의 (70–78%)',
      badLabel: '위험 (< 70%)',
      cycleRefTitle: '사이클 타임 기준표 (초)',
    },
    projects: {
      title: '개선 과제 (Kaizen) 관리',
      subtitle: '근본 원인(Root Cause)을 담당자와 완료 기한이 있는 실행 과제로 전환',
      addProject: '과제 추가',
      owner: '담당자 (PIC)',
      dueDate: '완료 기한',
      targetPct: 'DT 절감 목표 (%)',
      open: '대기',
      inProgress: '진행 중',
      done: '완료',
      empty: '등록된 개선 과제가 없습니다.',
    },
    settings: {
      title: '시스템 설정',
      subtitle: '부서별 목표 DT, Turso DB 연결 상태 및 백업 관리',
      dtLimitTitle: '부서별 목표 DT (분/일)',
      targetDtMin: '목표 DT (분)',
      backendStatus: '데이터베이스 연결 상태',
      backendTursoDesc: 'Vercel Serverless API를 통해 Turso (libSQL)에 연결되어 있습니다.',
      backendOfflineDesc: 'TURSO_DATABASE_URL이 없어 seed.json + localStorage 오프라인 모드로 실행 중입니다.',
      resetDemo: '시드 데이터 다시 불러오기',
      exportJson: 'JSON 내보내기',
      importJson: 'JSON 가져오기',
      saveConfig: '설정 저장',
    },
  },
};
