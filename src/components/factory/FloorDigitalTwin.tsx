import { useMemo, useState } from "react"
import {
  AlertTriangle,
  CheckCircle2,
  Cpu,
  Flame,
  Gauge,
  Lock,
  Play,
  ShieldAlert,
  Thermometer,
  UserCheck,
  Wrench,
} from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { MACHINE_STATUS_META } from "@/lib/factory-ui"
import type { FactorySnapshot } from "@/hooks/useFactoryData"
import type { Machine } from "@/types/factory"

interface FloorDigitalTwinProps {
  data: FactorySnapshot
  busyAction: string | null
  onReportFault: (params: {
    machine_code: string
    category: string
    severity: string
    description: string
    actor?: string
  }) => Promise<unknown>
  onTriggerSafety: (params: {
    machine_code?: string
    bay_label?: string
    hazard_type: string
    severity: string
    description: string
    apply_loto: boolean
    actor?: string
  }) => Promise<unknown>
  onAssignManual: (params: {
    employee_id: number
    machine_id: number
    reason?: string
  }) => Promise<{ ok: boolean; error?: string }>
  onAdvanceMaintenance: (params: {
    task_id: number
    next_status: string
    resolution_notes?: string
  }) => Promise<unknown>
  onClearSafety: (incidentId: number) => Promise<unknown>
  onSimulationTick: () => Promise<unknown>
}

export function FloorDigitalTwin({
  data,
  busyAction,
  onReportFault,
  onTriggerSafety,
  onAssignManual,
  onAdvanceMaintenance,
  onClearSafety,
  onSimulationTick,
}: FloorDigitalTwinProps) {
  const [selectedMachine, setSelectedMachine] = useState<Machine | null>(null)
  const [faultCat, setFaultCat] = useState("THERMAL")
  const [faultDesc, setFaultDesc] = useState(
    "Spindle bearing thermal spike > 85°C & high vibration"
  )
  const [assignEmpId, setAssignEmpId] = useState<string>("")
  const [modalError, setModalError] = useState<string | null>(null)

  const assignmentByMachine = useMemo(() => {
    const map = new Map<number, { empCode: string; name: string; initials: string }>()
    for (const wa of data.assignments) {
      if (wa.status !== "ACTIVE") continue
      const emp = data.employees.find((e) => e.id === wa.employee_id)
      if (emp) {
        map.set(wa.machine_id, {
          empCode: emp.emp_code,
          name: emp.full_name,
          initials: emp.avatar_initials,
        })
      }
    }
    return map
  }, [data.assignments, data.employees])

  const liveMachine = useMemo(() => {
    if (!selectedMachine) return null
    return data.machines.find((m) => m.id === selectedMachine.id) ?? selectedMachine
  }, [selectedMachine, data.machines])

  const groupedByDept = useMemo(() => {
    return data.departments.map((dept) => ({
      dept,
      machines: data.machines.filter((m) => m.department_id === dept.id),
    }))
  }, [data.departments, data.machines])

  const machineByEmployee = useMemo(() => {
    const map = new Map<number, { machineId: number; machineCode: string }>()
    for (const wa of data.assignments) {
      if (wa.status !== "ACTIVE") continue
      const m = data.machines.find((x) => x.id === wa.machine_id)
      if (m) {
        map.set(wa.employee_id, { machineId: m.id, machineCode: m.machine_code })
      }
    }
    return map
  }, [data.assignments, data.machines])

  const empSkillMap = useMemo(() => {
    const map = new Map<string, number>()
    for (const es of data.employeeSkills) {
      map.set(`${es.employee_id}:${es.skill_id}`, es.proficiency)
    }
    return map
  }, [data.employeeSkills])

  const qualifiedOperators = useMemo(() => {
    if (!liveMachine) return []
    const reqs = data.machineRequiredSkills.filter(
      (r) => r.machine_id === liveMachine.id
    )
    return data.employees
      .filter((emp) => {
        if (emp.status !== "ON_FLOOR" || !emp.safety_clearance_ok) return false
        const current = machineByEmployee.get(emp.id)
        if (current?.machineId === liveMachine.id) return false
        return reqs.every(
          (r) => (empSkillMap.get(`${emp.id}:${r.skill_id}`) ?? 0) >= r.min_proficiency
        )
      })
      .map((emp) => ({
        emp,
        currentMachineCode: machineByEmployee.get(emp.id)?.machineCode ?? null,
      }))
      .sort((a, b) => {
        if (!a.currentMachineCode && b.currentMachineCode) return -1
        if (a.currentMachineCode && !b.currentMachineCode) return 1
        return a.emp.emp_code.localeCompare(b.emp.emp_code)
      })
  }, [liveMachine, data.employees, data.machineRequiredSkills, empSkillMap, machineByEmployee])

  return (
    <div className="flex flex-col gap-3">
      {/* Hackathon Interactive Scenario Injector Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-card px-3.5 py-2.5">
        <div className="flex items-center gap-2 text-xs">
          <Cpu className="size-4 text-primary" />
          <span className="font-medium">Shop-Floor Digital Twin</span>
          <span className="hidden text-muted-foreground sm:inline">
            · Click any machine to inspect telemetry, or trigger a live workflow:
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            className="h-7 gap-1.5 border-amber-500/40 text-xs text-amber-700 hover:bg-amber-500/10 dark:text-amber-300"
            disabled={busyAction !== null}
            onClick={() =>
              void onReportFault({
                machine_code: "M003",
                category: "THERMAL",
                severity: "CRITICAL",
                description:
                  "Bearing overheat (86.4°C) & harmonic vibration spike detected",
                actor: "IoT Sensor + Supervisor",
              })
            }
          >
            <Flame className="size-3.5" />
            Simulate M003 Fault
          </Button>
          <Button
            size="sm"
            variant="outline"
            className="h-7 gap-1.5 border-red-500/40 text-xs text-red-700 hover:bg-red-500/10 dark:text-red-300"
            disabled={busyAction !== null}
            onClick={() =>
              void onTriggerSafety({
                machine_code: "M004",
                bay_label: "Bay B1",
                hazard_type: "GUARD_BYPASS",
                severity: "CRITICAL",
                description:
                  "Light-curtain safety interlock tripped on Schuler 400T Press",
                apply_loto: true,
                actor: "Safety Interlock",
              })
            }
          >
            <ShieldAlert className="size-3.5" />
            Trigger Bay B1 LOTO
          </Button>
          <Button
            size="sm"
            variant="secondary"
            className="h-7 gap-1.5 text-xs"
            disabled={busyAction !== null}
            onClick={() => void onSimulationTick()}
          >
            <Play className="size-3" />
            Advance Output Tick
          </Button>
        </div>
      </div>

      {/* Bay-by-Bay 2D Plant Map */}
      <div className="flex flex-col gap-3">
        {groupedByDept.map(({ dept, machines }) => (
          <div key={dept.id} className="rounded-lg border bg-card/60 p-3">
            <div className="mb-2.5 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="rounded bg-muted px-1.5 py-0.5 font-mono text-[11px] font-medium">
                  {dept.floor_zone}
                </span>
                <h3 className="font-heading text-sm font-semibold">
                  {dept.name}
                </h3>
              </div>
              <span className="text-[11px] text-muted-foreground tabular-nums">
                {machines.filter((m) => m.status === "RUNNING").length}/
                {machines.length} running
              </span>
            </div>

            <div className="grid grid-cols-1 gap-2.5 md:grid-cols-3">
              {machines.map((m) => {
                const meta = MACHINE_STATUS_META[m.status]
                const op = assignmentByMachine.get(m.id)
                const pct =
                  m.shift_target_units > 0
                    ? Math.round((m.shift_actual_units / m.shift_target_units) * 100)
                    : 0
                const pmNear = m.runtime_hours >= m.service_interval_hours - 10
                const behindTarget = pct < 55 && m.status !== "RUNNING"

                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      setModalError(null)
                      setAssignEmpId("")
                      setSelectedMachine(m)
                    }}
                    className={`flex flex-col gap-2 rounded-lg border p-3 text-left transition-all ${meta.borderClass}`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`size-2 rounded-full ${meta.dotClass}`}
                          />
                          <span className="font-mono text-xs font-semibold">
                            {m.machine_code}
                          </span>
                          <span className="text-[11px] text-muted-foreground">
                            · {m.bay_label}
                          </span>
                        </div>
                        <p className="mt-0.5 line-clamp-1 text-xs font-medium text-foreground">
                          {m.name}
                        </p>
                      </div>
                      <Badge
                        variant="outline"
                        className={`shrink-0 text-[10px] ${meta.badgeClass}`}
                      >
                        {m.loto_locked && <Lock className="mr-1 size-2.5" />}
                        {meta.label}
                      </Badge>
                    </div>

                    {/* Production progress */}
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-mono text-muted-foreground">
                          {m.current_sku}
                        </span>
                        <span
                          className={`font-medium tabular-nums ${
                            behindTarget ? "text-amber-600 dark:text-amber-400" : ""
                          }`}
                        >
                          {m.shift_actual_units}/{m.shift_target_units} ({pct}%)
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                        <div
                          className={`h-full rounded-full transition-all ${
                            m.status === "SAFETY_LOCK"
                              ? "bg-red-500"
                              : m.status === "ISSUE_REPORTED" ||
                                  m.status === "UNDER_MAINTENANCE"
                                ? "bg-amber-500"
                                : m.status === "IDLE"
                                  ? "bg-zinc-400"
                                  : "bg-primary"
                          }`}
                          style={{ width: `${Math.min(100, pct)}%` }}
                        />
                      </div>
                    </div>

                    {/* Operator + IoT Telemetry Footer */}
                    <div className="flex items-center justify-between border-t border-border/60 pt-2 text-[11px]">
                      {op ? (
                        <span className="flex items-center gap-1.5 font-medium text-foreground">
                          <span className="inline-flex size-4 items-center justify-center rounded-full bg-primary/15 text-[9px] font-semibold text-primary">
                            {op.initials}
                          </span>
                          <span className="truncate max-w-[105px]">
                            {op.name}
                          </span>
                        </span>
                      ) : (
                        <span className="text-muted-foreground italic">
                          Unstaffed
                        </span>
                      )}

                      <div className="flex items-center gap-2 font-mono text-[10px] text-muted-foreground tabular-nums">
                        <span
                          className={
                            Number(m.temp_c) > 65
                              ? "font-semibold text-amber-600 dark:text-amber-400"
                              : ""
                          }
                        >
                          {Number(m.temp_c).toFixed(0)}°C
                        </span>
                        <span
                          className={
                            Number(m.vibration_mm_s) > 2.8
                              ? "font-semibold text-red-600 dark:text-red-400"
                              : ""
                          }
                        >
                          {Number(m.vibration_mm_s).toFixed(1)}mm/s
                        </span>
                        {pmNear && (
                          <span className="rounded bg-amber-500/15 px-1 text-[9px] font-semibold text-amber-700 dark:text-amber-300">
                            PM
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                )
              })}
            </div>
          </div>
        ))}
      </div>

      {/* Machine Causality Inspector Dialog */}
      <Dialog
        open={liveMachine !== null}
        onOpenChange={(open) => {
          if (!open) setSelectedMachine(null)
        }}
      >
        <DialogContent className="sm:max-w-lg">
          {liveMachine && (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2 font-heading">
                  <span className="font-mono">{liveMachine.machine_code}</span>
                  <span>·</span>
                  <span>{liveMachine.name}</span>
                </DialogTitle>
                <DialogDescription>
                  {liveMachine.bay_label} · {liveMachine.machine_type} · SKU{" "}
                  <span className="font-mono font-medium">
                    {liveMachine.current_sku}
                  </span>
                </DialogDescription>
              </DialogHeader>

              <div className="grid grid-cols-3 gap-2 rounded-lg border bg-muted/40 p-3 text-xs tabular-nums">
                <div>
                  <span className="flex items-center gap-1 text-muted-foreground">
                    <Thermometer className="size-3" /> Temp
                  </span>
                  <p className="mt-0.5 font-mono text-sm font-semibold">
                    {Number(liveMachine.temp_c).toFixed(1)} °C
                  </p>
                </div>
                <div>
                  <span className="flex items-center gap-1 text-muted-foreground">
                    <Gauge className="size-3" /> Vibration
                  </span>
                  <p className="mt-0.5 font-mono text-sm font-semibold">
                    {Number(liveMachine.vibration_mm_s).toFixed(2)} mm/s
                  </p>
                </div>
                <div>
                  <span className="flex items-center gap-1 text-muted-foreground">
                    <Wrench className="size-3" /> Service Hrs
                  </span>
                  <p className="mt-0.5 font-mono text-sm font-semibold">
                    {liveMachine.runtime_hours}/{liveMachine.service_interval_hours}h
                  </p>
                </div>
              </div>

              {/* Required Skills & Safety Certs */}
              <div className="space-y-1.5">
                <Label className="text-xs text-muted-foreground">
                  Required Operator Skills &amp; Safety Clearances
                </Label>
                <div className="flex flex-wrap gap-1.5">
                  {data.machineRequiredSkills
                    .filter((r) => r.machine_id === liveMachine.id)
                    .map((r) => {
                      const sk = data.skills.find((s) => s.id === r.skill_id)
                      if (!sk) return null
                      return (
                        <Badge
                          key={sk.id}
                          variant={sk.is_safety_cert ? "destructive" : "secondary"}
                          className="text-[11px]"
                        >
                          {sk.code} · {sk.name} (L{r.min_proficiency}+)
                        </Badge>
                      )
                    })}
                </div>
              </div>

              {/* Active Fault / Maintenance / LOTO Recovery */}
              {(() => {
                const openMaint = data.maintenanceTasks.filter(
                  (t) =>
                    t.machine_id === liveMachine.id && t.status !== "COMPLETED"
                )
                const openLoto = data.safetyIncidents.filter(
                  (s) =>
                    s.machine_id === liveMachine.id && s.status !== "CLEARED"
                )
                if (openMaint.length === 0 && openLoto.length === 0) return null

                return (
                  <div className="space-y-2 rounded-lg border border-sky-500/40 bg-sky-500/[0.04] p-3">
                    <Label className="flex items-center gap-1.5 text-xs font-semibold text-sky-700 dark:text-sky-300">
                      <CheckCircle2 className="size-3.5" />
                      Active Recovery (Repair &amp; LOTO Release)
                    </Label>
                    {openLoto.map((inc) => (
                      <div
                        key={inc.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded border border-red-500/40 bg-red-500/[0.06] px-2.5 py-2 text-xs"
                      >
                        <div className="min-w-0">
                          <span className="font-semibold text-red-700 dark:text-red-300">
                            LOTO · {inc.hazard_type}
                          </span>
                          <p className="truncate text-[11px] text-muted-foreground">
                            {inc.description}
                          </p>
                        </div>
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-7 border-emerald-500/40 text-[11px] text-emerald-700 hover:bg-emerald-500/10 dark:text-emerald-300"
                          disabled={busyAction !== null}
                          onClick={() => void onClearSafety(inc.id)}
                        >
                          Verify &amp; Release LOTO
                        </Button>
                      </div>
                    ))}
                    {openMaint.map((task) => (
                      <div
                        key={task.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded border bg-background/80 px-2.5 py-2 text-xs"
                      >
                        <div className="min-w-0 flex-1">
                          <span className="font-medium">{task.title}</span>
                          <p className="text-[11px] text-muted-foreground">
                            Status: {task.status.replaceAll("_", " ")}
                          </p>
                        </div>
                        <div className="flex gap-1.5">
                          {task.status === "SCHEDULED" && (
                            <Button
                              size="sm"
                              variant="secondary"
                              className="h-7 text-[11px]"
                              disabled={busyAction !== null}
                              onClick={() =>
                                void onAdvanceMaintenance({
                                  task_id: task.id,
                                  next_status: "IN_PROGRESS",
                                })
                              }
                            >
                              Start Repair
                            </Button>
                          )}
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-7 border-emerald-500/40 text-[11px] text-emerald-700 hover:bg-emerald-500/10 dark:text-emerald-300"
                            disabled={busyAction !== null}
                            onClick={() =>
                              void onAdvanceMaintenance({
                                task_id: task.id,
                                next_status: "COMPLETED",
                                resolution_notes:
                                  "Repaired & verified operational",
                              })
                            }
                          >
                            Mark Operational
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )
              })()}

              {/* Manual Worker Allocation */}
              <div className="space-y-2 rounded-lg border p-3">
                <div className="flex items-center justify-between gap-2">
                  <Label className="flex items-center gap-1.5 text-xs font-medium">
                    <UserCheck className="size-3.5 text-primary" />
                    Assign / Reassign Operator (Skill &amp; LOTO Guarded)
                  </Label>
                  <span className="text-[11px] text-muted-foreground tabular-nums">
                    {qualifiedOperators.length} qualified
                  </span>
                </div>
                {qualifiedOperators.length === 0 ? (
                  <p className="rounded border border-dashed px-2.5 py-2 text-xs text-muted-foreground">
                    No other on-floor operators meet all required skill &amp; safety levels for{" "}
                    <span className="font-mono font-medium">{liveMachine.machine_code}</span>.
                  </p>
                ) : (
                  <div className="flex gap-2">
                    <Select
                      value={assignEmpId}
                      onValueChange={(v) => setAssignEmpId(v ?? "")}
                    >
                      <SelectTrigger className="w-full text-xs">
                        <SelectValue placeholder="Choose qualified operator..." />
                      </SelectTrigger>
                      <SelectContent>
                        {qualifiedOperators.map(({ emp, currentMachineCode }) => (
                          <SelectItem key={emp.id} value={String(emp.id)}>
                            <span className="flex w-full items-center justify-between gap-4">
                              <span>
                                {emp.emp_code} · {emp.full_name}
                              </span>
                              <span
                                className={`font-mono text-[11px] ${
                                  currentMachineCode
                                    ? "text-muted-foreground"
                                    : "font-medium text-emerald-600 dark:text-emerald-400"
                                }`}
                              >
                                {currentMachineCode ? `on ${currentMachineCode}` : "Float"}
                              </span>
                            </span>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Button
                      size="sm"
                      disabled={!assignEmpId || busyAction !== null}
                      onClick={async () => {
                        setModalError(null)
                        const res = await onAssignManual({
                          employee_id: Number(assignEmpId),
                          machine_id: liveMachine.id,
                        })
                        if (!res.ok) {
                          setModalError(res.error ?? "Assignment blocked")
                        } else {
                          setSelectedMachine(null)
                        }
                      }}
                    >
                      Assign
                    </Button>
                  </div>
                )}
                {modalError && (
                  <p className="text-xs font-medium text-red-600 dark:text-red-400">
                    {modalError}
                  </p>
                )}
              </div>

              {/* Report Fault / Trigger Safety */}
              <div className="space-y-2 rounded-lg border border-amber-500/30 bg-amber-500/[0.03] p-3">
                <Label className="flex items-center gap-1.5 text-xs font-medium">
                  <AlertTriangle className="size-3.5 text-amber-600" />
                  Report Breakdown or Apply Safety LOTO
                </Label>
                <div className="grid grid-cols-3 gap-2">
                  <Select
                    value={faultCat}
                    onValueChange={(v) => setFaultCat(v ?? "MECHANICAL")}
                  >
                    <SelectTrigger className="w-full text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="MECHANICAL">Mechanical</SelectItem>
                      <SelectItem value="THERMAL">Thermal</SelectItem>
                      <SelectItem value="ELECTRICAL">Electrical</SelectItem>
                      <SelectItem value="SENSOR">Sensor</SelectItem>
                    </SelectContent>
                  </Select>
                  <Input
                    className="col-span-2 h-9 text-xs"
                    value={faultDesc}
                    onChange={(e) => setFaultDesc(e.target.value)}
                    placeholder="Fault symptom..."
                  />
                </div>
                <div className="flex justify-end gap-2 pt-1">
                  <Button
                    size="sm"
                    variant="outline"
                    className="border-red-500/40 text-red-600 hover:bg-red-500/10"
                    disabled={busyAction !== null}
                    onClick={async () => {
                      await onTriggerSafety({
                        machine_code: liveMachine.machine_code,
                        bay_label: liveMachine.bay_label,
                        hazard_type: "GUARD_BYPASS",
                        severity: "CRITICAL",
                        description: faultDesc,
                        apply_loto: true,
                        actor: "Floor Inspector",
                      })
                      setSelectedMachine(null)
                    }}
                  >
                    Lockout (LOTO)
                  </Button>
                  <Button
                    size="sm"
                    variant="destructive"
                    disabled={busyAction !== null}
                    onClick={async () => {
                      await onReportFault({
                        machine_code: liveMachine.machine_code,
                        category: faultCat,
                        severity: "CRITICAL",
                        description: faultDesc,
                        actor: "Floor Inspector",
                      })
                      setSelectedMachine(null)
                    }}
                  >
                    Report Fault &amp; Reallocate
                  </Button>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
