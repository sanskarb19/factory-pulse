import { useCallback, useEffect, useRef, useState } from "react"
import { supabase } from "@/lib/supabase"
import { speakAnnouncement } from "@/lib/factory-ui"
import type {
  AttendanceLog,
  AuditLog,
  Department,
  Employee,
  EmployeeSkill,
  FactoryAlert,
  KioskSessionResult,
  Machine,
  MachineIssue,
  MachineRequiredSkill,
  MaintenanceTask,
  ReallocationRecommendation,
  SafetyIncident,
  Shift,
  Skill,
  WorkerAssignment,
} from "@/types/factory"

export interface FactorySnapshot {
  departments: Department[]
  shifts: Shift[]
  skills: Skill[]
  employees: Employee[]
  employeeSkills: EmployeeSkill[]
  machines: Machine[]
  machineRequiredSkills: MachineRequiredSkill[]
  assignments: WorkerAssignment[]
  attendanceLogs: AttendanceLog[]
  issues: MachineIssue[]
  maintenanceTasks: MaintenanceTask[]
  safetyIncidents: SafetyIncident[]
  recommendations: ReallocationRecommendation[]
  alerts: FactoryAlert[]
  auditLogs: AuditLog[]
}

const EMPTY_SNAPSHOT: FactorySnapshot = {
  departments: [],
  shifts: [],
  skills: [],
  employees: [],
  employeeSkills: [],
  machines: [],
  machineRequiredSkills: [],
  assignments: [],
  attendanceLogs: [],
  issues: [],
  maintenanceTasks: [],
  safetyIncidents: [],
  recommendations: [],
  alerts: [],
  auditLogs: [],
}

export function useFactoryData(options: {
  liveSimulation: boolean
  voiceAlerts: boolean
}) {
  const [data, setData] = useState<FactorySnapshot>(EMPTY_SNAPSHOT)
  const [loading, setLoading] = useState(true)
  const [realtimeStatus, setRealtimeStatus] = useState<
    "CONNECTING" | "LIVE" | "RECONNECTING"
  >("CONNECTING")
  const [busyAction, setBusyAction] = useState<string | null>(null)
  const [lastError, setLastError] = useState<string | null>(null)

  const seenCriticalAlertIds = useRef<Set<number>>(new Set())
  const initializedAlerts = useRef(false)
  const voiceRef = useRef(options.voiceAlerts)

  useEffect(() => {
    voiceRef.current = options.voiceAlerts
  }, [options.voiceAlerts])

  const refreshTimer = useRef<number | null>(null)

  const fetchAll = useCallback(async () => {
    const [
      departmentsRes,
      shiftsRes,
      skillsRes,
      employeesRes,
      empSkillsRes,
      machinesRes,
      machReqSkillsRes,
      assignmentsRes,
      attendanceRes,
      issuesRes,
      maintRes,
      safetyRes,
      recsRes,
      alertsRes,
      auditRes,
    ] = await Promise.all([
      supabase.from("departments").select("*").order("id"),
      supabase.from("shifts").select("*").order("id"),
      supabase.from("skills").select("*").order("id"),
      supabase.from("employees").select("*").order("emp_code"),
      supabase.from("employee_skills").select("*"),
      supabase.from("machines").select("*").order("machine_code"),
      supabase.from("machine_required_skills").select("*"),
      supabase
        .from("worker_assignments")
        .select("*")
        .order("started_at", { ascending: false })
        .limit(80),
      supabase
        .from("attendance_logs")
        .select("*")
        .order("logged_at", { ascending: false })
        .limit(50),
      supabase
        .from("machine_issues")
        .select("*")
        .order("reported_at", { ascending: false })
        .limit(40),
      supabase
        .from("maintenance_tasks")
        .select("*")
        .order("id", { ascending: false })
        .limit(50),
      supabase
        .from("safety_incidents")
        .select("*")
        .order("id", { ascending: false })
        .limit(40),
      supabase
        .from("reallocation_recommendations")
        .select("*")
        .order("id", { ascending: false })
        .limit(30),
      supabase
        .from("alerts")
        .select("*")
        .order("id", { ascending: false })
        .limit(40),
      supabase
        .from("audit_logs")
        .select("*")
        .order("id", { ascending: false })
        .limit(40),
    ])

    const alerts = (alertsRes.data ?? []) as FactoryAlert[]
    if (!initializedAlerts.current) {
      alerts.forEach((a) => seenCriticalAlertIds.current.add(a.id))
      initializedAlerts.current = true
    } else if (voiceRef.current) {
      const freshCritical = alerts.find(
        (a) =>
          !a.is_acknowledged &&
          a.severity === "CRITICAL" &&
          !seenCriticalAlertIds.current.has(a.id)
      )
      if (freshCritical) {
        seenCriticalAlertIds.current.add(freshCritical.id)
        speakAnnouncement(`Attention. ${freshCritical.title}`)
      }
      alerts.forEach((a) => seenCriticalAlertIds.current.add(a.id))
    }

    setData({
      departments: (departmentsRes.data ?? []) as Department[],
      shifts: (shiftsRes.data ?? []) as Shift[],
      skills: (skillsRes.data ?? []) as Skill[],
      employees: (employeesRes.data ?? []) as Employee[],
      employeeSkills: (empSkillsRes.data ?? []) as EmployeeSkill[],
      machines: (machinesRes.data ?? []) as Machine[],
      machineRequiredSkills: (machReqSkillsRes.data ??
        []) as MachineRequiredSkill[],
      assignments: (assignmentsRes.data ?? []) as WorkerAssignment[],
      attendanceLogs: (attendanceRes.data ?? []) as AttendanceLog[],
      issues: (issuesRes.data ?? []) as MachineIssue[],
      maintenanceTasks: (maintRes.data ?? []) as MaintenanceTask[],
      safetyIncidents: (safetyRes.data ?? []) as SafetyIncident[],
      recommendations: (recsRes.data ?? []) as ReallocationRecommendation[],
      alerts,
      auditLogs: (auditRes.data ?? []) as AuditLog[],
    })
    setLoading(false)
  }, [])

  const scheduleRefresh = useCallback(() => {
    if (refreshTimer.current !== null) {
      window.clearTimeout(refreshTimer.current)
    }
    refreshTimer.current = window.setTimeout(() => {
      void fetchAll()
    }, 180)
  }, [fetchAll])

  useEffect(() => {
    const initTimer = window.setTimeout(() => {
      void fetchAll()
    }, 0)

    const tables = [
      "employees",
      "machines",
      "worker_assignments",
      "attendance_logs",
      "machine_issues",
      "maintenance_tasks",
      "safety_incidents",
      "reallocation_recommendations",
      "alerts",
      "audit_logs",
    ]

    let channel = supabase.channel("factory-pulse-live")
    for (const table of tables) {
      channel = channel.on(
        "postgres_changes",
        { event: "*", schema: "public", table },
        () => scheduleRefresh()
      )
    }

    channel.subscribe((status) => {
      if (status === "SUBSCRIBED") setRealtimeStatus("LIVE")
      else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT")
        setRealtimeStatus("RECONNECTING")
    })

    return () => {
      window.clearTimeout(initTimer)
      if (refreshTimer.current !== null) window.clearTimeout(refreshTimer.current)
      void supabase.removeChannel(channel)
    }
  }, [fetchAll, scheduleRefresh])

  const callRpc = useCallback(
    async <T = Record<string, unknown>>(
      fnName: string,
      args: Record<string, unknown>,
      label?: string
    ): Promise<T & { ok: boolean; error?: string }> => {
      if (label) setBusyAction(label)
      setLastError(null)
      try {
        const { data: rpcData, error } = await supabase.rpc(fnName, args)
        if (error) {
          setLastError(error.message)
          return { ok: false, error: error.message } as T & {
            ok: boolean
            error?: string
          }
        }
        const parsed = (rpcData ?? { ok: true }) as T & {
          ok: boolean
          error?: string
        }
        if (parsed.ok === false && parsed.error) {
          setLastError(parsed.error)
        }
        await fetchAll()
        return parsed
      } finally {
        if (label) setBusyAction(null)
      }
    },
    [fetchAll]
  )

  useEffect(() => {
    if (!options.liveSimulation) return
    const id = window.setInterval(() => {
      void supabase.rpc("fp_simulation_tick").then(() => fetchAll())
    }, 5500)
    return () => window.clearInterval(id)
  }, [options.liveSimulation, fetchAll])

  const actions = {
    kioskCheckin: (params: {
      method: "PIN" | "RFID"
      emp_code?: string
      pin?: string
      rfid_uid?: string
      event_type?: "CHECK_IN" | "CHECK_OUT"
    }) =>
      callRpc<KioskSessionResult>(
        "fp_kiosk_checkin",
        {
          p_method: params.method,
          p_emp_code: params.emp_code ?? null,
          p_pin: params.pin ?? null,
          p_rfid_uid: params.rfid_uid ?? null,
          p_event_type: params.event_type ?? "CHECK_IN",
        },
        "kiosk"
      ),

    reportMachineFault: (params: {
      machine_code: string
      reported_by_emp_code?: string
      category: string
      severity: string
      description: string
      actor?: string
    }) =>
      callRpc(
        "fp_report_machine_fault",
        {
          p_machine_code: params.machine_code,
          p_reported_by_emp_code: params.reported_by_emp_code ?? null,
          p_category: params.category,
          p_severity: params.severity,
          p_description: params.description,
          p_actor: params.actor ?? "Shift Supervisor",
        },
        `fault-${params.machine_code}`
      ),

    triggerSafetyIncident: (params: {
      machine_code?: string
      employee_code?: string
      bay_label?: string
      hazard_type: string
      severity: string
      description: string
      apply_loto: boolean
      actor?: string
    }) =>
      callRpc(
        "fp_trigger_safety_incident",
        {
          p_machine_code: params.machine_code ?? null,
          p_employee_code: params.employee_code ?? null,
          p_bay_label: params.bay_label ?? "Bay A1",
          p_hazard_type: params.hazard_type,
          p_severity: params.severity,
          p_description: params.description,
          p_apply_loto: params.apply_loto,
          p_actor: params.actor ?? "Safety Monitor",
        },
        "safety-incident"
      ),

    approveReallocation: (params: {
      recommendation_id: number
      target_machine_id?: number
      actor?: string
    }) =>
      callRpc(
        "fp_approve_reallocation",
        {
          p_recommendation_id: params.recommendation_id,
          p_target_machine_id: params.target_machine_id ?? null,
          p_actor: params.actor ?? "Shift Supervisor",
        },
        `approve-${params.recommendation_id}`
      ),

    dismissReallocation: (recommendation_id: number, actor = "Shift Supervisor") =>
      callRpc(
        "fp_dismiss_reallocation",
        { p_recommendation_id: recommendation_id, p_actor: actor },
        `dismiss-${recommendation_id}`
      ),

    advanceMaintenance: (params: {
      task_id: number
      next_status: string
      resolution_notes?: string
      actor?: string
    }) =>
      callRpc(
        "fp_advance_maintenance",
        {
          p_task_id: params.task_id,
          p_next_status: params.next_status,
          p_resolution_notes: params.resolution_notes ?? "",
          p_actor: params.actor ?? "R. Deshmukh (Officer)",
        },
        `maint-${params.task_id}`
      ),

    clearSafetyIncident: (incident_id: number, actor = "Safety Officer") =>
      callRpc(
        "fp_clear_safety_incident",
        { p_incident_id: incident_id, p_actor: actor },
        `clear-safety-${incident_id}`
      ),

    assignWorkerManual: (params: {
      employee_id: number
      machine_id: number
      reason?: string
      actor?: string
    }) =>
      callRpc(
        "fp_assign_worker_manual",
        {
          p_employee_id: params.employee_id,
          p_machine_id: params.machine_id,
          p_reason: params.reason ?? "Supervisor allocation",
          p_actor: params.actor ?? "Shift Supervisor",
        },
        "assign-manual"
      ),

    registerEntity: (payload: Record<string, unknown>, actor = "HR / Planner") =>
      callRpc("fp_register_entity", { p_payload: payload, p_actor: actor }, "register"),

    simulationTick: () => callRpc("fp_simulation_tick", {}, "tick"),

    acknowledgeAlert: (alert_id: number) =>
      callRpc("fp_acknowledge_alert", { p_alert_id: alert_id }),

    resetDemoFactory: () =>
      callRpc("fp_reset_demo_factory", { p_actor: "Demo Reset" }, "reset"),

    refresh: fetchAll,
  }

  return {
    data,
    loading,
    realtimeStatus,
    busyAction,
    lastError,
    clearError: () => setLastError(null),
    actions,
  }
}
