-- Turso (libSQL / SQLite) 3NF schema for SA1 Downtime Management v2
-- Lookup tables: departments, lines, machines, modes, shifts
-- Fact table: records (references lookup tables; soft delete via deleted_at)
-- Read view: records_v (projects legacy flat API shape)

PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS departments (
  code        TEXT PRIMARY KEY,          -- CS | Stitching | Assembly | Stockfitting | Autocut
  name        TEXT NOT NULL,
  line_prefix TEXT NOT NULL DEFAULT '',
  is_c2b      INTEGER NOT NULL DEFAULT 0 -- 1 for Stitching, Stockfitting, Assembly
);

CREATE TABLE IF NOT EXISTS lines (
  id        TEXT PRIMARY KEY,            -- "<dept_code>|<code>"
  dept_code TEXT NOT NULL REFERENCES departments(code),
  code      TEXT NOT NULL,               -- Normalized line code (e.g. A16 -> 16) or Autocut machine ID
  UNIQUE (dept_code, code)
);

CREATE TABLE IF NOT EXISTS machines (
  id           TEXT PRIMARY KEY,         -- "<dept_code>|<code>|<process_name>"
  dept_code    TEXT NOT NULL REFERENCES departments(code),
  line_id      TEXT REFERENCES lines(id),
  code         TEXT NOT NULL,            -- Machine code (e.g. M1, ATOM-01)
  process_name TEXT NOT NULL DEFAULT '', -- Process name
  UNIQUE (dept_code, code, process_name)
);

CREATE TABLE IF NOT EXISTS modes (
  code       TEXT PRIMARY KEY,           -- T1..O6, P1..P8
  category   TEXT NOT NULL,              -- T | Q | M | C | O | P
  name_vi    TEXT NOT NULL,
  name_en    TEXT NOT NULL,
  name_ko    TEXT NOT NULL,
  is_planned INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS shifts (
  id         TEXT PRIMARY KEY,           -- S1 | S2 | S3
  name       TEXT NOT NULL,
  start_time TEXT NOT NULL,              -- HH:mm
  end_time   TEXT NOT NULL,              -- HH:mm
  break_min  INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS records (
  id           TEXT PRIMARY KEY,
  dept_code    TEXT NOT NULL REFERENCES departments(code),
  work_date    TEXT NOT NULL,            -- YYYY-MM-DD
  line_id      TEXT NOT NULL REFERENCES lines(id),
  machine_id   TEXT REFERENCES machines(id),
  mode_code    TEXT REFERENCES modes(code),
  shift_id     TEXT REFERENCES shifts(id),
  model        TEXT NOT NULL DEFAULT '', -- Shoe model (e.g. 530, YU680 V6)
  operator     TEXT NOT NULL DEFAULT '', -- Operator name/code (no oee|shift overload)
  start_time   TEXT NOT NULL,            -- HH:mm
  end_time     TEXT NOT NULL,            -- HH:mm
  notes        TEXT NOT NULL DEFAULT '',
  group_tag    TEXT NOT NULL DEFAULT '', -- Group tag when not a mode code
  andon_call   TEXT NOT NULL DEFAULT '', -- Optional HH:mm
  andon_arrive TEXT NOT NULL DEFAULT '', -- Optional HH:mm
  andon_repair TEXT NOT NULL DEFAULT '', -- Optional HH:mm
  user_name    TEXT NOT NULL DEFAULT '',
  updated_at   TEXT NOT NULL,            -- ISO-8601 UTC timestamp for optimistic locking
  deleted_at   TEXT                      -- NULL = active; ISO timestamp = soft deleted
);

CREATE INDEX IF NOT EXISTS idx_records_dept_date ON records (dept_code, work_date);
CREATE INDEX IF NOT EXISTS idx_records_work_date ON records (work_date);
CREATE INDEX IF NOT EXISTS idx_records_mode_code ON records (mode_code);
CREATE INDEX IF NOT EXISTS idx_records_updated_at ON records (updated_at);

CREATE VIEW IF NOT EXISTS records_v AS
SELECT
  r.id,
  r.dept_code                              AS dp,
  r.work_date                              AS d,
  l.code                                   AS l,
  COALESCE(mc.code, '')                    AS m,
  COALESCE(mc.process_name, '')            AS p,
  CASE
    WHEN r.dept_code = 'Autocut' AND r.shift_id IS NOT NULL
      THEN 'oee|' || SUBSTR(r.shift_id, 2)
    ELSE r.operator
  END                                      AS o,
  r.start_time                             AS s,
  r.end_time                               AS e,
  COALESCE(r.mode_code, '')                AS md,
  r.notes                                  AS n,
  COALESCE(NULLIF(r.group_tag, ''), r.mode_code, '') AS g,
  r.model,
  COALESCE(r.shift_id, '')                 AS shift_id,
  r.andon_call,
  r.andon_arrive,
  r.andon_repair,
  r.user_name,
  r.updated_at,
  r.deleted_at
FROM records r
JOIN lines l ON l.id = r.line_id
LEFT JOIN machines mc ON mc.id = r.machine_id;

CREATE TABLE IF NOT EXISTS config_kv (
  key        TEXT PRIMARY KEY,           -- cfg|g, cfg|d|<dept>, lb|<dept>|L|<line>, lb|<dept>|M|<model>
  json_value TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  user_name  TEXT DEFAULT ''
);

CREATE TABLE IF NOT EXISTS audit_log (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  action     TEXT NOT NULL,              -- replaceDept | delete | restore | config_update
  scope      TEXT DEFAULT '',
  payload    TEXT,
  user_name  TEXT DEFAULT '',
  created_at TEXT NOT NULL
);
