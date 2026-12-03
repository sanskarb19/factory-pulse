import { useState } from "react"
import {
  CalendarPlus,
  CheckCircle2,
  Lock,
  ShieldAlert,
  ShieldCheck,
  Wrench,
} from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { formatShortTime } from "@/lib/factory-ui"
import type { FactorySnapshot } from "@/hooks/useFactoryData"

interface MaintenanceSafetyViewProps {
  data: FactorySnapshot
  busyAction: string | null
  onAdvanceMaintenance: (params: {
    task_id: number
    next_status: string
    resolution_notes?: string
  }) => Promise<unknown>
  onClearSafety: (incidentId: number) => Promise<unknown>
  onSchedulePm: (payload: Record<string, unknown>) => Promise<unknown>
}

export function MaintenanceSafetyView({
  data,
  busyAction,
  onAdvanceMaintenance,
  onClearSafety,
  onSchedulePm,
}: MaintenanceSafetyViewProps) {
  const [notesByTask, setNotesByTask] = useState<Record<number, string>>({})
  const [pmMachineId, setPmMachineId] = useState<string>(
    String(data.machines[0]?.id ?? "")
  )
  const [pmTitle, setPmTitle] = useState("250h Spindle Calibration & Lubrication")

  const openSafety = data.safetyIncidents.filter((s) => s.status !== "CLEARED")
  const clearedSafety = data.safetyIncidents.filter((s) => s.status === "CLEARED")
  const activeTasks = data.maintenanceTasks.filter((t) => t.status !== "COMPLETED")
  const completedTasks = data.maintenanceTasks.filter(
    (t) => t.status === "COMPLETED"
  )

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
      {/* Left 7 cols: Machine Officer Maintenance Pipeline */}
      <div className="space-y-4 lg:col-span-7">
        <Card>
          <CardHeader className="pb-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle className="flex items-center gap-2 font-heading text-base">
                  <Wrench className="size-4 text-primary" />
                  Maintenance &amp; Repair Pipeline
                </CardTitle>
                <CardDescription>
                  Reactive breakdowns and preventive service windows synced with
                  machine status and floor Digital Twin.
                </CardDescription>
              </div>
              <Badge variant="outline" className="tabular-nums">
                {activeTasks.length} open
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {activeTasks.length === 0 ? (
              <div className="rounded-md border border-dashed p-5 text-center text-xs text-muted-foreground">
                No active maintenance work orders.
              </div>
            ) : (
              activeTasks.map((task) => {
                const machine = data.machines.find(
                  (m) => m.id === task.machine_id
                )
                return (
                  <div
                    key={task.id}
                    className="space-y-2.5 rounded-lg border p-3.5"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-semibold">
                            {machine?.machine_code}
                          </span>
                          <Badge
                            variant={
                              task.task_type === "REACTIVE"
                                ? "destructive"
                                : "secondary"
                            }
                            className="text-[10px]"
                          >
                            {task.task_type}
                          </Badge>
                          <Badge variant="outline" className="text-[10px]">
                            {task.status.replaceAll("_", " ")}
                          </Badge>
                        </div>
                        <p className="mt-1 text-sm font-medium">{task.title}</p>
                        <p className="text-[11px] text-muted-foreground">
                          {machine?.bay_label} · {task.assigned_officer} ·{" "}
                          {machine?.runtime_hours}/{machine?.service_interval_hours}h runtime
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <Input
                        className="h-8 flex-1 text-xs"
                        placeholder="Repair / inspection notes..."
                        value={notesByTask[task.id] ?? ""}
                        onChange={(e) =>
                          setNotesByTask((prev) => ({
                            ...prev,
                            [task.id]: e.target.value,
                          }))
                        }
                      />
                      {task.status === "SCHEDULED" && (
                        <Button
                          size="sm"
                          className="h-8 text-xs"
                          disabled={busyAction !== null}
                          onClick={() =>
                            void onAdvanceMaintenance({
                              task_id: task.id,
                              next_status: "IN_PROGRESS",
                              resolution_notes: notesByTask[task.id],
                            })
                          }
                        >
                          Start Repair
                        </Button>
                      )}
                      {task.status === "IN_PROGRESS" && (
                        <Button
                          size="sm"
                          variant="secondary"
                          className="h-8 text-xs"
                          disabled={busyAction !== null}
                          onClick={() =>
                            void onAdvanceMaintenance({
                              task_id: task.id,
                              next_status: "AWAITING_INSPECTION",
                              resolution_notes: notesByTask[task.id],
                            })
                          }
                        >
                          Ready for Inspection
                        </Button>
                      )}
                      {(task.status === "AWAITING_INSPECTION" ||
                        task.status === "IN_PROGRESS" ||
                        task.status === "SCHEDULED") && (
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-8 border-emerald-500/40 text-xs text-emerald-700 hover:bg-emerald-500/10 dark:text-emerald-300"
                          disabled={busyAction !== null}
                          onClick={() =>
                            void onAdvanceMaintenance({
                              task_id: task.id,
                              next_status: "COMPLETED",
                              resolution_notes:
                                notesByTask[task.id] ||
                                "Verified operational & returned to service",
                            })
                          }
                        >
                          Mark Operational
                        </Button>
                      )}
                    </div>
                  </div>
                )
              })
            )}

            {/* Schedule Preventive Maintenance */}
            <div className="rounded-lg border bg-muted/30 p-3 space-y-2">
              <Label className="flex items-center gap-1.5 text-xs font-medium">
                <CalendarPlus className="size-3.5 text-primary" />
                Schedule Preventive Maintenance Window
              </Label>
              <div className="flex flex-wrap gap-2">
                <Select
                  value={pmMachineId || String(data.machines[0]?.id ?? "")}
                  onValueChange={(v) => setPmMachineId(v ?? "")}
                >
                  <SelectTrigger className="w-[150px] text-xs">
                    <SelectValue placeholder="Machine" />
                  </SelectTrigger>
                  <SelectContent>
                    {data.machines.map((m) => (
                      <SelectItem key={m.id} value={String(m.id)}>
                        {m.machine_code} ({m.bay_label})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Input
                  className="h-9 flex-1 text-xs"
                  value={pmTitle}
                  onChange={(e) => setPmTitle(e.target.value)}
                />
                <Button
                  size="sm"
                  disabled={busyAction !== null}
                  onClick={() =>
                    void onSchedulePm({
                      entity: "maintenance_schedule",
                      machine_id: Number(pmMachineId || data.machines[0]?.id),
                      title: pmTitle,
                    })
                  }
                >
                  Schedule PM
                </Button>
              </div>
            </div>

            {completedTasks.length > 0 && (
              <div className="space-y-1.5 pt-2">
                <Label className="text-xs text-muted-foreground">
                  Recent Completed Service History
                </Label>
                {completedTasks.slice(0, 4).map((t) => {
                  const m = data.machines.find((x) => x.id === t.machine_id)
                  return (
                    <div
                      key={t.id}
                      className="flex items-center justify-between rounded border px-3 py-2 text-xs"
                    >
                      <span className="truncate">
                        <span className="font-mono font-semibold">
                          {m?.machine_code}
                        </span>{" "}
                        · {t.title}
                      </span>
                      <span className="shrink-0 text-[11px] text-muted-foreground tabular-nums">
                        {formatShortTime(t.completed_at)}
                      </span>
                    </div>
                  )
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Right 5 cols: Safety Management & LOTO Interlocks */}
      <div className="space-y-4 lg:col-span-5">
        <Card className={openSafety.length > 0 ? "border-red-500/50" : ""}>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2 font-heading text-base">
                <ShieldAlert className="size-4 text-red-600 dark:text-red-400" />
                Safety Incidents &amp; LOTO Interlocks
              </CardTitle>
              <Badge
                variant={openSafety.length > 0 ? "destructive" : "outline"}
                className="tabular-nums"
              >
                {openSafety.length} active
              </Badge>
            </div>
            <CardDescription>
              Machines under active LOTO lock cannot accept worker assignments
              until verified and cleared.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {openSafety.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-1.5 rounded-md border border-dashed py-6 text-xs text-muted-foreground">
                <ShieldCheck className="size-5 text-emerald-600" />
                <span>Zero active safety hazards or LOTO locks</span>
              </div>
            ) : (
              openSafety.map((inc) => {
                const m = data.machines.find((x) => x.id === inc.machine_id)
                const emp = data.employees.find((x) => x.id === inc.employee_id)
                return (
                  <div
                    key={inc.id}
                    className="space-y-2 rounded-lg border border-red-500/40 bg-red-500/[0.05] p-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <Badge variant="destructive" className="text-[10px]">
                          {inc.hazard_type}
                        </Badge>
                        {inc.loto_applied && (
                          <Badge
                            variant="outline"
                            className="gap-1 border-red-500/50 text-[10px] text-red-700 dark:text-red-300"
                          >
                            <Lock className="size-2.5" />
                            LOTO {m?.machine_code}
                          </Badge>
                        )}
                      </div>
                      <span className="text-[11px] text-muted-foreground tabular-nums">
                        {formatShortTime(inc.reported_at)}
                      </span>
                    </div>

                    <p className="text-xs font-medium">{inc.description}</p>
                    <p className="text-[11px] text-muted-foreground">
                      Location: {inc.bay_label}
                      {emp ? ` · Worker: ${emp.emp_code} (${emp.full_name})` : ""}
                    </p>

                    <Button
                      size="sm"
                      variant="outline"
                      className="h-7 w-full gap-1.5 border-emerald-500/40 text-xs text-emerald-700 hover:bg-emerald-500/10 dark:text-emerald-300"
                      disabled={busyAction !== null}
                      onClick={() => void onClearSafety(inc.id)}
                    >
                      <CheckCircle2 className="size-3.5" />
                      Verify Hazard Cleared &amp; Release LOTO
                    </Button>
                  </div>
                )
              })
            )}

            {clearedSafety.length > 0 && (
              <div className="space-y-1.5 border-t pt-3">
                <Label className="text-xs text-muted-foreground">
                  Cleared Safety Records
                </Label>
                {clearedSafety.slice(0, 4).map((inc) => (
                  <div
                    key={inc.id}
                    className="flex items-center justify-between text-[11px] text-muted-foreground"
                  >
                    <span>
                      {inc.bay_label} · {inc.hazard_type}
                    </span>
                    <span>Cleared {formatShortTime(inc.cleared_at)}</span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
