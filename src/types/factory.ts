export type MachineStatus =
  | "RUNNING"
  | "IDLE"
  | "ISSUE_REPORTED"
  | "UNDER_MAINTENANCE"
  | "READY_FOR_INSPECTION"
  | "SAFETY_LOCK"
  | "OFFLINE"

export type EmployeeStatus = "ON_FLOOR" | "OFF_DUTY" | "ON_BREAK" | "ABSENT"

export type StaffRole = "ALL" | "SUPERVISOR" | "MACHINE_OFFICER" | "HR" | "MANAGEMENT" | "KIOSK"

export interface Department {
  id: number
  code: string
  name: string
  floor_zone: string
}

export interface Shift {
  id: number
  code: string
  name: string
  start_time: string
  end_time: string
  target_headcount: number
  is_active: boolean
}

export interface Skill {
  id: number
  code: string
  name: string
  category: "MACHINE_OPS" | "SAFETY_CERT" | "MAINTENANCE"
  is_safety_cert: boolean
}

export interface EmployeeSkill {
  employee_id: number
  skill_id: number
  proficiency: number
}

export interface Employee {
  id: number
  emp_code: string
  full_name: string
  role_title: string
  department_id: number
  shift_id: number
  rfid_uid: string | null
  status: EmployeeStatus
  safety_clearance_ok: boolean
  safety_incidents_count: number
  avatar_initials: string
  updated_at: string
}

export interface MachineRequiredSkill {
  machine_id: number
  skill_id: number
  min_proficiency: number
}

export interface Machine {
  id: number
  machine_code: string
  name: string
  machine_type: string
  department_id: number
  bay_label: string
  grid_x: number
  grid_y: number
  status: MachineStatus
  current_sku: string
  shift_target_units: number
  shift_actual_units: number
  units_per_hour: number
  runtime_hours: number
  service_interval_hours: number
  downtime_minutes_shift: number
  temp_c: number
  vibration_mm_s: number
  rpm: number
  health_score: number
  loto_locked: boolean
  updated_at: string
}

export interface WorkerAssignment {
  id: number
  employee_id: number
  machine_id: number
  shift_id: number
  status: "ACTIVE" | "REALLOCATED" | "COMPLETED" | "DISPLACED"
  assigned_by: string
  reason: string | null
  started_at: string
  ended_at: string | null
}

export interface AttendanceLog {
  id: number
  employee_id: number
  shift_id: number
  event_type: "CHECK_IN" | "CHECK_OUT"
  method: "PIN" | "RFID" | "SUPERVISOR"
  logged_at: string
}

export interface MachineIssue {
  id: number
  machine_id: number
  reported_by_employee_id: number | null
  category: "MECHANICAL" | "ELECTRICAL" | "THERMAL" | "SENSOR" | "QUALITY"
  severity: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL"
  description: string
  status: "OPEN" | "IN_PROGRESS" | "RESOLVED"
  reported_at: string
  resolved_at: string | null
}

export interface MaintenanceTask {
  id: number
  machine_id: number
  issue_id: number | null
  task_type: "REACTIVE" | "PREVENTIVE" | "INSPECTION"
  title: string
  assigned_officer: string
  status: "SCHEDULED" | "IN_PROGRESS" | "AWAITING_INSPECTION" | "COMPLETED"
  scheduled_for: string
  completed_at: string | null
  resolution_notes: string | null
}

export interface SafetyIncident {
  id: number
  machine_id: number | null
  employee_id: number | null
  bay_label: string
  hazard_type:
    | "LOTO_VIOLATION"
    | "OIL_SPILL"
    | "GUARD_BYPASS"
    | "THERMAL_HAZARD"
    | "PPE_MISSING"
    | "NEAR_MISS"
  severity: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL"
  description: string
  loto_applied: boolean
  status: "OPEN" | "CONTAINED" | "CLEARED"
  reported_at: string
  cleared_at: string | null
}

export interface ReallocationRecommendation {
  id: number
  displaced_employee_id: number
  source_machine_id: number
  recommended_machine_id: number
  match_score: number
  rationale: string
  status: "PENDING" | "APPROVED" | "DISMISSED"
  created_at: string
  decided_at: string | null
  decided_by: string | null
}

export interface FactoryAlert {
  id: number
  alert_type:
    | "PRODUCTION_BELOW_TARGET"
    | "EXCESSIVE_DOWNTIME"
    | "WORKER_SHORTAGE"
    | "UPCOMING_MAINTENANCE"
    | "SAFETY_INCIDENT"
    | "REALLOCATION_NEEDED"
  severity: "INFO" | "WARNING" | "CRITICAL"
  title: string
  detail: string
  machine_id: number | null
  employee_id: number | null
  is_acknowledged: boolean
  created_at: string
}

export interface AuditLog {
  id: number
  actor: string
  action: string
  entity_type: string
  entity_id: string
  summary: string
  created_at: string
}

export interface KioskSessionResult {
  ok: boolean
  error?: string
  employee?: {
    id: number
    emp_code: string
    full_name: string
    role_title: string
    dept_name: string
    floor_zone: string
    shift_name: string
    status: EmployeeStatus
    safety_clearance_ok: boolean
    rfid_uid: string | null
  }
  activeAssignment?: {
    id: number
    machine_id: number
    machine_code: string
    machine_name: string
    bay_label: string
    machine_status: MachineStatus
    current_sku: string
    shift_target_units: number
    shift_actual_units: number
  } | null
  pendingReallocation?: {
    id: number
    match_score: number
    rationale: string
    recommended_machine_code: string
    recommended_machine_name: string
    bay_label: string
  } | null
}
