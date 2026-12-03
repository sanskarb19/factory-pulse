import {
  Activity,
  Cog,
  PackageCheck,
  ShieldAlert,
  ShieldCheck,
  Users,
  Wrench,
} from "lucide-react"
import type { FactorySnapshot } from "@/hooks/useFactoryData"

interface SixQuestionsStripProps {
  data: FactorySnapshot
  onJumpTab: (tab: string) => void
}

export function SixQuestionsStrip({ data, onJumpTab }: SixQuestionsStripProps) {
  const onFloor = data.employees.filter((e) => e.status === "ON_FLOOR")
  const activeAssignments = data.assignments.filter((a) => a.status === "ACTIVE")
  const runningMachines = data.machines.filter((m) => m.status === "RUNNING")
  const faultOrLocked = data.machines.filter((m) =>
    ["ISSUE_REPORTED", "UNDER_MAINTENANCE", "SAFETY_LOCK"].includes(m.status)
  )

  const activeSkus = Array.from(
    new Set(runningMachines.map((m) => m.current_sku).filter(Boolean))
  )

  const totalTarget = data.machines.reduce(
    (sum, m) => sum + (m.shift_target_units || 0),
    0
  )
  const totalActual = data.machines.reduce(
    (sum, m) => sum + (m.shift_actual_units || 0),
    0
  )
  const attainmentPct =
    totalTarget > 0 ? Math.round((totalActual / totalTarget) * 100) : 0

  const openSafety = data.safetyIncidents.filter((s) => s.status !== "CLEARED")
  const lotoCount = data.machines.filter((m) => m.loto_locked).length

  const openMaint = data.maintenanceTasks.filter((t) => t.status !== "COMPLETED")
  const upcomingPm = data.machines.filter(
    (m) => m.runtime_hours >= m.service_interval_hours - 10
  )

  return (
    <section aria-label="Six Management Questions Live Strip">
      <div className="grid grid-cols-2 gap-2.5 md:grid-cols-3 xl:grid-cols-6">
        {/* Q1 */}
        <button
          type="button"
          onClick={() => onJumpTab("workforce")}
          className="group rounded-lg border bg-card p-3 text-left transition-colors hover:border-primary/40"
        >
          <div className="flex items-center justify-between text-[11px] font-medium text-muted-foreground">
            <span>Q1 · Who is working?</span>
            <Users className="size-3.5 text-primary" />
          </div>
          <div className="mt-1.5 flex items-baseline gap-1.5 font-heading text-xl font-semibold tabular-nums">
            <span>{onFloor.length}</span>
            <span className="text-xs font-normal text-muted-foreground">
              / {data.employees.length} staff
            </span>
          </div>
          <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
            {activeAssignments.length} assigned ·{" "}
            {Math.max(0, onFloor.length - activeAssignments.length)} float
          </p>
        </button>

        {/* Q2 */}
        <button
          type="button"
          onClick={() => onJumpTab("command")}
          className="group rounded-lg border bg-card p-3 text-left transition-colors hover:border-primary/40"
        >
          <div className="flex items-center justify-between text-[11px] font-medium text-muted-foreground">
            <span>Q2 · Which machine runs?</span>
            <Activity className="size-3.5 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div className="mt-1.5 flex items-baseline gap-1.5 font-heading text-xl font-semibold tabular-nums">
            <span>{runningMachines.length}</span>
            <span className="text-xs font-normal text-muted-foreground">
              / {data.machines.length} active
            </span>
          </div>
          <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
            {faultOrLocked.length > 0
              ? `${faultOrLocked.map((m) => m.machine_code).join(", ")} halted`
              : "All operational lines clear"}
          </p>
        </button>

        {/* Q3 */}
        <button
          type="button"
          onClick={() => onJumpTab("workforce")}
          className="group rounded-lg border bg-card p-3 text-left transition-colors hover:border-primary/40"
        >
          <div className="flex items-center justify-between text-[11px] font-medium text-muted-foreground">
            <span>Q3 · What is produced?</span>
            <Cog className="size-3.5 text-primary" />
          </div>
          <div className="mt-1.5 flex items-baseline gap-1.5 font-heading text-xl font-semibold tabular-nums">
            <span>{activeSkus.length}</span>
            <span className="text-xs font-normal text-muted-foreground">
              active SKUs
            </span>
          </div>
          <p className="mt-0.5 truncate font-mono text-[11px] text-muted-foreground">
            {activeSkus.slice(0, 2).join(" · ") || "No active runs"}
          </p>
        </button>

        {/* Q4 */}
        <button
          type="button"
          onClick={() => onJumpTab("analytics")}
          className="group rounded-lg border bg-card p-3 text-left transition-colors hover:border-primary/40"
        >
          <div className="flex items-center justify-between text-[11px] font-medium text-muted-foreground">
            <span>Q4 · Output vs Target</span>
            <PackageCheck className="size-3.5 text-primary" />
          </div>
          <div className="mt-1.5 flex items-baseline gap-1.5 font-heading text-xl font-semibold tabular-nums">
            <span>{totalActual.toLocaleString()}</span>
            <span className="text-xs font-normal text-muted-foreground">
              / {totalTarget.toLocaleString()} ({attainmentPct}%)
            </span>
          </div>
          <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full bg-primary transition-all duration-300"
              style={{ width: `${Math.min(100, attainmentPct)}%` }}
            />
          </div>
        </button>

        {/* Q5 */}
        <button
          type="button"
          onClick={() => onJumpTab("maintenance")}
          className={`group rounded-lg border p-3 text-left transition-colors ${
            openSafety.length > 0 || lotoCount > 0
              ? "border-red-500/60 bg-red-500/[0.06] hover:border-red-500"
              : "bg-card hover:border-primary/40"
          }`}
        >
          <div className="flex items-center justify-between text-[11px] font-medium text-muted-foreground">
            <span>Q5 · Any safety issue?</span>
            {openSafety.length > 0 ? (
              <ShieldAlert className="size-3.5 text-red-600 dark:text-red-400" />
            ) : (
              <ShieldCheck className="size-3.5 text-emerald-600 dark:text-emerald-400" />
            )}
          </div>
          <div className="mt-1.5 flex items-baseline gap-1.5 font-heading text-xl font-semibold tabular-nums">
            <span
              className={
                openSafety.length > 0 ? "text-red-600 dark:text-red-400" : ""
              }
            >
              {openSafety.length === 0 ? "Clear" : `${openSafety.length} Open`}
            </span>
            <span className="text-xs font-normal text-muted-foreground">
              · {lotoCount} LOTO
            </span>
          </div>
          <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
            {openSafety.length > 0
              ? `${openSafety[0].bay_label}: ${openSafety[0].hazard_type}`
              : "Zero active floor hazards"}
          </p>
        </button>

        {/* Q6 */}
        <button
          type="button"
          onClick={() => onJumpTab("maintenance")}
          className={`group rounded-lg border p-3 text-left transition-colors ${
            openMaint.length > 0
              ? "border-amber-500/40 bg-amber-500/[0.04] hover:border-amber-500/70"
              : "bg-card hover:border-primary/40"
          }`}
        >
          <div className="flex items-center justify-between text-[11px] font-medium text-muted-foreground">
            <span>Q6 · Needs maintenance?</span>
            <Wrench className="size-3.5 text-amber-600 dark:text-amber-400" />
          </div>
          <div className="mt-1.5 flex items-baseline gap-1.5 font-heading text-xl font-semibold tabular-nums">
            <span>{openMaint.length}</span>
            <span className="text-xs font-normal text-muted-foreground">
              queued · {upcomingPm.length} PM due
            </span>
          </div>
          <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
            {openMaint[0]?.title ?? "Preventive schedule nominal"}
          </p>
        </button>
      </div>
    </section>
  )
}
