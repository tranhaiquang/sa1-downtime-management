import type { Lang } from '../domain/types';

export interface Translations {
  brand: string;
  plantTag: string;
  offlineBadge: string;
  tursoBadge: string;
  demoData: string;
  syncing: string;
  themeToDark: string;
  themeToLight: string;
  nav: {
    dashboard: string;
    quickEntry: string;
    records: string;
    andon: string;
    autocut: string;
    analytics: string;
    projects: string;
    settings: string;
    more: string;
    dataGroup: string;
    layout: string;
    lineBalancing: string;
    recordsShort: string;
    andonShort: string;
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
    refresh: string;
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
    department: string;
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
    sfBreakdown: string;
    sfDan: string;
    sfSon: string;
    workshop: string;
    pairsLostLabel: string;
    noOverdue: string;
    overdueActions: string;
    auditIssues: string;
    highDtDays: string;
    secTrend: string;
    secCause: string;
    secLine: string;
    secMach: string;
    kTotal: string; kStops: string; kMm: string; kWline: string; kWday: string; kRate: string;
    trDay: string; trWeek: string; trMonth: string; limGo: string; selPeriod: string;
    fFrom: string; fTo: string; fReset: string; filters: string;
    pYday: string; p3: string; p7: string; p30: string; pMonth: string;
    zoneLine: string; zoneLineSub: string; zoneAc: string; zoneAcSub: string;
    trendSubExact: string; machinesHint: string; acrossDays: string; avgPerStop: string;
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
    install: string;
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
    importExcel: string;
    previous: string;
    next: string;
    loading: string;
    imported: string;
    unconfirmed: string;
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
    gantt: string;
    startDate: string;
  };
  analytics: {
    title: string;
    subtitle: string;
    importTitle: string;
    importHint: string;
    template: string;
    append: string;
    replace: string;
    previewRows: string;
    invalidRows: string;
    storedPoints: string;
    corrTitle: string;
    corrSub: string;
    mirrorTitle: string;
    mirrorSub: string;
    dtRate: string;
    planPct: string;
    fitLine: string;
    points: string;
    corrR: string;
    lostPairs: string;
    lostPairsNote: string;
    notSignificant: string;
    perDeptTitle: string;
    perDeptSub: string;
    heatmapTitle: string;
    heatmapSub: string;
    noOutput: string;
    clearOutput: string;
    chooseFile: string;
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
    kwTitle: string;
    kwKeyword: string;
    kwMode: string;
    kwAdd: string;
    kwHint: string;
  };
  balancing: {
    title: string; subtitle: string; newModel: string; modelName: string; demand: string; availMin: string;
    addStation: string; stationName: string; ctSec: string; workers: string; va: string; nva: string; nnva: string;
    theoretical: string; takt: string; efficiency: string; balanceLoss: string; actualWorkers: string; totalCT: string;
    processMatchTitle: string; processCol: string; minutesCol: string; noModels: string; loss: string; delete: string;
  };
  layout: {
    title: string; subtitle: string; edit: string; rotate: string; top: string; persp: string; fit: string;
    reset: string; addMachine: string; selectHint: string; redAt: string; deleteItem: string; empty: string; namePh: string;
  };
}

export const TRANSLATIONS: Record<Lang, Translations> = {
  vi: {
    brand: 'Downtime Management',
    plantTag: 'SA1',
    offlineBadge: 'Offline · Seed',
    tursoBadge: 'Turso Live',
    demoData: 'Dữ liệu mẫu',
    syncing: 'Đang đồng bộ...',
    themeToDark: 'Chuyển sang chế độ tối',
    themeToLight: 'Chuyển sang chế độ sáng',
    nav: {
      dashboard: 'Tổng quan',
      quickEntry: 'Nhập nhanh',
      records: 'Dữ liệu & Kiểm tra',
      andon: 'Andon',
      autocut: 'Autocut OEE',
      analytics: 'Phân tích',
      projects: 'Dự án Kaizen',
      settings: 'Cài đặt',
      more: 'Thêm',
      dataGroup: 'Dữ liệu',
      layout: 'Layout 3D',
      lineBalancing: 'Line Balancing',
      recordsShort: 'Dữ liệu',
      andonShort: 'Andon',
    },
    depts: {
      C2B: 'C2B',
      All: 'Tất cả (trừ AC)',
      CS: 'CS',
      Stitching: 'May (STT)',
      Stockfitting: 'Dán Đế (STF)',
      Assembly: 'Ráp (ASS)',
      Autocut: 'Autocut',
    },
    common: {
      save: 'Lưu',
      cancel: 'Hủy',
      delete: 'Xóa',
      undo: 'Hoàn tác',
      deletedToast: 'Đã xóa bản ghi',
      savedToast: 'Đã lưu dữ liệu',
      refresh: 'Tải lại',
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
      department: 'Bộ phận',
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
      c2bBreakdown: 'Phân rã luồng C2B (STT · ASS)',
      sfBreakdown: 'Phân rã SF (Dán · Sơn)',
      sfDan: 'Dán',
      sfSon: 'Sơn',
      workshop: 'Xưởng',
      pairsLostLabel: 'Sản lượng mất ước tính',
      noOverdue: 'Không có hành động trễ hạn',
      overdueActions: 'action trễ hạn',
      auditIssues: 'lỗi dữ liệu cần rà soát',
      highDtDays: 'ngày vượt Target DT',
      secTrend: 'Xu hướng',
      secCause: 'Nguyên nhân',
      secLine: 'Chuyền',
      secMach: 'Máy',
      kTotal: 'Tổng phút-chuyền',
      kStops: 'Lượt dừng',
      kMm: 'Phút-máy',
      kWline: 'Chuyền nặng nhất',
      kWday: 'Ngày nặng nhất',
      kRate: 'Tỷ lệ downtime',
      trDay: 'Ngày',
      trWeek: 'Tuần',
      trMonth: 'Tháng',
      limGo: 'Đặt Target / UCL',
      selPeriod: 'Mốc đang chọn',
      fFrom: 'Từ ngày',
      fTo: 'Đến ngày',
      fReset: 'Xoá lọc',
      filters: 'Bộ lọc',
      pYday: 'Hôm qua',
      p3: '3 ngày',
      p7: '7 ngày',
      p30: '30 ngày',
      pMonth: 'Tháng này',
      zoneLine: 'Chuyền sản xuất',
      zoneLineSub: 'dòng chảy liên tục',
      zoneAc: 'Khu cắt tự động',
      zoneAcSub: '{n} máy cắt riêng lẻ',
      trendSubExact: 'Tỷ lệ downtime = phút chuyền ÷ thời gian làm việc của các line có hoạt động · bấm vào từng mốc để xem số liệu',
      machinesHint: 'Bấm vào một máy để xem top 10 mode lỗi',
      acrossDays: 'trong',
      avgPerStop: 'TB / lượt dừng',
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
      install: 'Cài đặt app',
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
      importExcel: 'Nhập Excel',
      previous: 'Trang trước', next: 'Trang sau', loading: 'Đang tải…',
      imported: 'Đã nhập', unconfirmed: 'Chưa xác nhận lưu',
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
      gantt: 'Gantt dự án',
      startDate: 'Ngày bắt đầu',
    },
    analytics: {
      title: 'Phân tích DT ↔ Sản lượng',
      subtitle: 'Tương quan tỷ lệ DT với % đạt kế hoạch, đôi mất ước tính theo bộ phận và heatmap DT theo chuyền/ngày',
      importTitle: 'Nhập sản lượng ngày (Excel/CSV)',
      importHint: 'Cột: date, dp, line, actual, target — ví dụ 2026-12-01, Assembly, 16, 950, 1050. File .xlsx/.xls/.csv, xem trước trước khi lưu.',
      template: 'Tải mẫu CSV',
      append: 'Thêm vào dữ liệu',
      replace: 'Thay thế toàn bộ',
      previewRows: 'dòng hợp lệ',
      invalidRows: 'dòng lỗi (bỏ qua)',
      storedPoints: 'Điểm sản lượng đã lưu',
      corrTitle: 'Biểu đồ tương quan: Tỷ lệ DT → % đạt kế hoạch',
      corrSub: 'Mỗi điểm là 1 ngày; đường đứt là đường hồi quy tuyến tính',
      mirrorTitle: 'Theo ngày: % đạt kế hoạch và tỷ lệ DT',
      mirrorSub: 'Cột % đạt kế hoạch (trái) và đường tỷ lệ DT % (phải, đối xứng nghịch)',
      dtRate: 'Tỷ lệ DT (%)',
      planPct: '% đạt kế hoạch',
      fitLine: 'Đường hồi quy',
      points: 'Số ngày',
      corrR: 'Hệ số tương quan r',
      lostPairs: 'Đôi mất ước tính',
      lostPairsNote: 'Chỉ tính khi độ dốc âm và n ≥ 3 (lostOf)',
      notSignificant: 'Chưa đủ ý nghĩa thống kê (cần n ≥ 3 và dốc âm)',
      perDeptTitle: 'Hồi quy theo bộ phận → Output C2B',
      perDeptSub: 'Ảnh hưởng của DT từng bộ phận tới thành phẩm; đôi mất chỉ hiện khi có ý nghĩa',
      heatmapTitle: 'Heatmap tỷ lệ DT theo chuyền × ngày',
      heatmapSub: 'Tỷ lệ DT = phút dừng ngoài kế hoạch ÷ phút làm việc của ngày; ô trống = chuyền không làm việc',
      noOutput: 'Chưa có dữ liệu sản lượng. Nhập file Excel/CSV ở trên để vẽ biểu đồ tương quan.',
      clearOutput: 'Xóa dữ liệu sản lượng',
      chooseFile: 'Chọn file',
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
      kwTitle: 'Gợi ý mã dừng theo từ khóa',
      kwKeyword: 'Từ khóa',
      kwMode: 'Mã',
      kwAdd: 'Thêm quy tắc',
      kwHint: 'Khi ghi chú/công đoạn chứa từ khóa, app tự chọn mã dừng tương ứng ở Nhập nhanh.',
    },
  balancing: {
    title: 'Line Balancing',
    subtitle: 'Cân bằng chuyền theo Yamazumi: CT, nhu cầu (đôi/ca), VA/NVA và thất thoát cân bằng',
    newModel: 'Tạo model',
    modelName: 'Tên model',
    demand: 'Target output (đôi/ca)',
    availMin: 'Thời gian làm việc (phút/ca)',
    addStation: 'Thêm công đoạn',
    stationName: 'Công đoạn',
    ctSec: 'CT (giây)',
    workers: 'Số người',
    va: 'VA',
    nva: 'NVA',
    nnva: 'NNVA',
    theoretical: 'Theoretical Labor',
    takt: 'Takt (giây/đôi)',
    efficiency: 'Hiệu suất cân bằng',
    balanceLoss: 'Balance loss',
    actualWorkers: 'Tổng người thực tế',
    totalCT: 'Tổng CT (giây)',
    processMatchTitle: 'Ghép công đoạn downtime → Line Balancing',
    processCol: 'Công đoạn (dữ liệu DT)',
    minutesCol: 'Phút dừng',
    noModels: 'Chưa có model nào. Tạo model đầu tiên rồi thêm công đoạn.',
    loss: 'Loss',
    delete: 'Xóa',
  },
  layout: {
    title: 'Layout 3D',
    subtitle: 'Sơ đồ chuyền 3D với cột downtime theo máy; kéo để xoay, bật Chỉnh sửa để di chuyển máy',
    edit: 'Chỉnh sửa layout',
    rotate: 'Xoay',
    top: 'Nhìn từ trên',
    persp: 'Phối cảnh',
    fit: 'Vừa khung',
    reset: 'Đặt lại vị trí',
    addMachine: 'Thêm máy',
    selectHint: 'Bấm máy để chọn; kéo máy khi đang ở chế độ chỉnh sửa.',
    redAt: 'Đỏ khi tỷ lệ DT ≥ (%)',
    deleteItem: 'Xóa máy đã chọn',
    empty: 'Chưa có máy nào trong layout. Bật chỉnh sửa và thêm máy.',
    namePh: 'Mã máy, vd. M1',
  },
  },
  en: {
    brand: 'Downtime Management',
    plantTag: 'SA1',
    offlineBadge: 'Offline · Seed',
    tursoBadge: 'Turso Live',
    demoData: 'Demo data',
    syncing: 'Syncing...',
    themeToDark: 'Switch to dark mode',
    themeToLight: 'Switch to light mode',
    nav: {
      dashboard: 'Dashboard',
      quickEntry: 'Quick Entry',
      records: 'Records & Audit',
      andon: 'Andon',
      autocut: 'Autocut OEE',
      analytics: 'Analytics',
      projects: 'Kaizen Actions',
      settings: 'Settings',
      more: 'More',
      dataGroup: 'Data',
      layout: '3D Layout',
      lineBalancing: 'Line Balancing',
      recordsShort: 'Records',
      andonShort: 'Andon',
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
      refresh: 'Reload',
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
      department: 'Department',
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
      c2bBreakdown: 'C2B Flow Breakdown (STT · ASS)',
      sfBreakdown: 'SF Breakdown (Cementing · Painting)',
      sfDan: 'Cementing',
      sfSon: 'Painting',
      workshop: 'Workshop',
      pairsLostLabel: 'Est. pairs lost',
      noOverdue: 'No overdue actions',
      overdueActions: 'overdue actions',
      auditIssues: 'data audit issues',
      highDtDays: 'days above Target DT',
      secTrend: 'Trend',
      secCause: 'Causes',
      secLine: 'Lines',
      secMach: 'Machines',
      kTotal: 'Total line-min',
      kStops: 'Stops',
      kMm: 'Machine-min',
      kWline: 'Worst line',
      kWday: 'Worst day',
      kRate: 'Downtime rate',
      trDay: 'Day',
      trWeek: 'Week',
      trMonth: 'Month',
      limGo: 'Set target / UCL',
      selPeriod: 'Selected period',
      fFrom: 'From',
      fTo: 'To',
      fReset: 'Clear filters',
      filters: 'Filters',
      pYday: 'Yesterday',
      p3: '3 days',
      p7: '7 days',
      p30: '30 days',
      pMonth: 'This month',
      zoneLine: 'Production lines',
      zoneLineSub: 'continuous flow',
      zoneAc: 'Auto-cutting area',
      zoneAcSub: '{n} standalone cutters',
      trendSubExact: 'Downtime rate = line minutes ÷ available time of active lines · click any period to see its numbers',
      machinesHint: 'Click a machine to see its top 10 failure modes',
      acrossDays: 'across',
      avgPerStop: 'avg / stop',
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
      install: 'Install app',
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
      importExcel: 'Import Excel',
      previous: 'Previous', next: 'Next', loading: 'Loading…',
      imported: 'Imported', unconfirmed: 'Save unconfirmed',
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
      gantt: 'Project Gantt',
      startDate: 'Start date',
    },
    analytics: {
      title: 'DT ↔ Output Analytics',
      subtitle: 'DT-rate vs plan achievement correlation, estimated lost pairs by department, and DT heatmap by line/day',
      importTitle: 'Import daily output (Excel/CSV)',
      importHint: 'Columns: date, dp, line, actual, target — e.g. 2026-12-01, Assembly, 16, 950, 1050. .xlsx/.xls/.csv, preview before saving.',
      template: 'Download CSV template',
      append: 'Append to data',
      replace: 'Replace all',
      previewRows: 'valid rows',
      invalidRows: 'invalid rows (skipped)',
      storedPoints: 'Stored output points',
      corrTitle: 'Correlation: DT rate → % plan achievement',
      corrSub: 'One point per day; dashed line is the linear regression fit',
      mirrorTitle: 'By day: % plan achievement and DT rate',
      mirrorSub: 'Bars % plan achievement (left) and DT rate % line (right, mirrored)',
      dtRate: 'DT rate (%)',
      planPct: '% plan achievement',
      fitLine: 'Regression fit',
      points: 'Days',
      corrR: 'Correlation r',
      lostPairs: 'Est. lost pairs',
      lostPairsNote: 'Only when slope < 0 and n ≥ 3 (lostOf)',
      notSignificant: 'Not statistically significant yet (needs n ≥ 3 and negative slope)',
      perDeptTitle: 'Regression by department → C2B output',
      perDeptSub: 'Each department DT impact on finished output; lost pairs shown only when significant',
      heatmapTitle: 'DT-rate heatmap by line × day',
      heatmapSub: 'DT rate = unplanned stop minutes ÷ working minutes that day; blank = line not working',
      noOutput: 'No output data yet. Import an Excel/CSV file above to draw the correlation chart.',
      clearOutput: 'Clear output data',
      chooseFile: 'Choose file',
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
      kwTitle: 'Keyword mode suggestion',
      kwKeyword: 'Keyword',
      kwMode: 'Mode',
      kwAdd: 'Add rule',
      kwHint: 'When note/process contains the keyword, Quick Entry auto-selects the matching mode.',
    },
  balancing: {
    title: 'Line Balancing',
    subtitle: 'Yamazumi line balancing: cycle time, demand (pairs/shift), VA/NVA and balance loss',
    newModel: 'Create model',
    modelName: 'Model name',
    demand: 'Target output (pairs/shift)',
    availMin: 'Working time (min/shift)',
    addStation: 'Add station',
    stationName: 'Station',
    ctSec: 'CT (sec)',
    workers: 'Workers',
    va: 'VA',
    nva: 'NVA',
    nnva: 'NNVA',
    theoretical: 'Theoretical Labor',
    takt: 'Takt (sec/pair)',
    efficiency: 'Balance efficiency',
    balanceLoss: 'Balance loss',
    actualWorkers: 'Actual total workers',
    totalCT: 'Total CT (sec)',
    processMatchTitle: 'Match downtime processes → Line Balancing',
    processCol: 'Process (DT data)',
    minutesCol: 'Stop minutes',
    noModels: 'No models yet. Create the first model, then add stations.',
    loss: 'Loss',
    delete: 'Delete',
  },
  layout: {
    title: '3D Layout',
    subtitle: '3D line layout with per-machine downtime bars; drag to rotate, enable Edit to move machines',
    edit: 'Edit layout',
    rotate: 'Rotate',
    top: 'Top view',
    persp: 'Perspective',
    fit: 'Fit view',
    reset: 'Reset positions',
    addMachine: 'Add machine',
    selectHint: 'Click a machine to select it; drag machines while in edit mode.',
    redAt: 'Red when DT rate ≥ (%)',
    deleteItem: 'Delete selected machine',
    empty: 'No machines in the layout yet. Enable edit mode and add a machine.',
    namePh: 'Machine code, e.g. M1',
  },
  },
  ko: {
    brand: 'Downtime Management',
    plantTag: 'SA1',
    offlineBadge: '오프라인 · Seed',
    tursoBadge: 'Turso 실시간',
    demoData: '샘플 데이터',
    syncing: '동기화 중...',
    themeToDark: '다크 모드로 전환',
    themeToLight: '라이트 모드로 전환',
    nav: {
      dashboard: '대시보드',
      quickEntry: '빠른 입력',
      records: '데이터 · 점검',
      andon: '안돈 (Andon)',
      autocut: 'Autocut OEE',
      analytics: '분석',
      projects: '개선 과제 (Kaizen)',
      settings: '설정',
      more: '더보기',
      dataGroup: '데이터',
      layout: '3D 레이아웃',
      lineBalancing: '라인 밸런싱',
      recordsShort: '데이터',
      andonShort: '안돈',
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
      refresh: '새로고침',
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
      department: '부서',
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
      c2bBreakdown: 'C2B 흐름별 현황 (STT · ASS)',
      sfBreakdown: 'SF 현황 (접착 · 도장)',
      sfDan: '접착',
      sfSon: '도장',
      workshop: '공장',
      pairsLostLabel: '예상 생산 손실',
      noOverdue: '지연된 개선 과제 없음',
      overdueActions: '지연 과제',
      auditIssues: '데이터 점검 필요 항목',
      highDtDays: '목표 DT 초과 일수',
      secTrend: '추이',
      secCause: '원인',
      secLine: '라인',
      secMach: '설비',
      kTotal: '총 라인-분',
      kStops: '정지 횟수',
      kMm: '설비-분',
      kWline: '최악 라인',
      kWday: '최악 일자',
      kRate: '다운타임 비율',
      trDay: '일',
      trWeek: '주',
      trMonth: '월',
      limGo: '목표 / UCL 설정',
      selPeriod: '선택 기간',
      fFrom: '시작일',
      fTo: '종료일',
      fReset: '필터 초기화',
      filters: '필터',
      pYday: '어제',
      p3: '3일',
      p7: '7일',
      p30: '30일',
      pMonth: '이번 달',
      zoneLine: '생산 라인',
      zoneLineSub: '연속 흐름',
      zoneAc: '자동 재단 구역',
      zoneAcSub: '{n}대 개별 절단기',
      trendSubExact: '다운타임 비율 = 라인 분 ÷ 가동 라인 가용 시간 · 기간을 클릭해 수치를 확인하세요',
      machinesHint: '설비를 클릭해 상위 10개 고장 모드를 확인하세요',
      acrossDays: '기간',
      avgPerStop: '평균/정지',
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
      install: '앱 설치',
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
      importExcel: 'Excel 가져오기',
      previous: '이전 페이지', next: '다음 페이지', loading: '불러오는 중…',
      imported: '가져온 행', unconfirmed: '저장 미확인',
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
      gantt: '프로젝트 간트',
      startDate: '시작일',
    },
    analytics: {
      title: 'DT ↔ 생산량 분석',
      subtitle: 'DT 비율과 계획 달성률 상관관계, 부서별 예상 손실량, 라인/일자별 DT 히트맵',
      importTitle: '일별 생산량 가져오기 (Excel/CSV)',
      importHint: '열: date, dp, line, actual, target — 예) 2026-12-01, Assembly, 16, 950, 1050. .xlsx/.xls/.csv, 저장 전 미리보기.',
      template: 'CSV 템플릿 다운로드',
      append: '데이터에 추가',
      replace: '전체 교체',
      previewRows: '유효 행',
      invalidRows: '오류 행 (건너뜀)',
      storedPoints: '저장된 생산량 포인트',
      corrTitle: '상관 차트: DT 비율 → 계획 달성률',
      corrSub: '점 1개 = 하루; 점선은 선형 회귀 적합선',
      mirrorTitle: '일자별: 계획 달성률 및 DT 비율',
      mirrorSub: '막대 계획 달성률(좌) 및 DT 비율% 라인(우, 역방향)',
      dtRate: 'DT 비율 (%)',
      planPct: '계획 달성률',
      fitLine: '회귀 적합선',
      points: '일수',
      corrR: '상관계수 r',
      lostPairs: '예상 손실 수량',
      lostPairsNote: '기울기 음수이고 n ≥ 3일 때만 계산 (lostOf)',
      notSignificant: '통계적으로 유의하지 않음 (n ≥ 3 및 음의 기울기 필요)',
      perDeptTitle: '부서별 회귀 → C2B 생산량',
      perDeptSub: '부서별 DT가 완성품 생산에 미치는 영향; 유의할 때만 손실 수량 표시',
      heatmapTitle: '라인 × 일자 DT 비율 히트맵',
      heatmapSub: 'DT 비율 = 비계획 정지 분 ÷ 해당일 근무 분; 빈칸 = 비가동 라인',
      noOutput: '생산량 데이터가 없습니다. 위에서 Excel/CSV 파일을 가져오세요.',
      clearOutput: '생산량 데이터 삭제',
      chooseFile: '파일 선택',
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
      kwTitle: '키워드 정지 코드 추천',
      kwKeyword: '키워드',
      kwMode: '코드',
      kwAdd: '규칙 추가',
      kwHint: '비고/공정에 키워드가 포함되면 빠른 입력에서 해당 코드를 자동 선택합니다.',
    },
  balancing: {
    title: '라인 밸런싱',
    subtitle: '야마즈미 라인 밸런싱: 사이클 타임, 수요(쌍/조), VA/NVA 및 밸런스 손실',
    newModel: '모델 만들기',
    modelName: '모델명',
    demand: '목표 생산량 (쌍/조)',
    availMin: '근무 시간 (분/조)',
    addStation: '공정 추가',
    stationName: '공정',
    ctSec: 'CT (초)',
    workers: '작업자 수',
    va: 'VA',
    nva: 'NVA',
    nnva: 'NNVA',
    theoretical: '이론 인원',
    takt: '택트 (초/쌍)',
    efficiency: '밸런스 효율',
    balanceLoss: '밸런스 손실',
    actualWorkers: '실제 총 작업자',
    totalCT: '총 CT (초)',
    processMatchTitle: '다운타임 공정 매칭 → 라인 밸런싱',
    processCol: '공정 (DT 데이터)',
    minutesCol: '정지 분',
    noModels: '모델이 없습니다. 첫 모델을 만들고 공정을 추가하세요.',
    loss: 'Loss',
    delete: '삭제',
  },
  layout: {
    title: '3D 레이아웃',
    subtitle: '설비별 다운타임 막대가 있는 3D 라인 레이아웃; 드래그해 회전, 편집 모드에서 설비 이동',
    edit: '레이아웃 편집',
    rotate: '회전',
    top: '위에서 보기',
    persp: '투시도',
    fit: '화면에 맞춤',
    reset: '위치 초기화',
    addMachine: '설비 추가',
    selectHint: '설비를 클릭해 선택하세요; 편집 모드에서 드래그해 이동합니다.',
    redAt: 'DT 비율 ≥ (%)이면 빨강',
    deleteItem: '선택 설비 삭제',
    empty: '레이아웃에 설비가 없습니다. 편집 모드를 켜고 설비를 추가하세요.',
    namePh: '설비 코드, 예: M1',
  },
  },
};
