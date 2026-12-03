import { useMemo, useState } from "react"
import {
  AlertOctagon,
  BadgeCheck,
  CreditCard,
  KeyRound,
  LogIn,
  LogOut,
  ShieldAlert,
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
import { Textarea } from "@/components/ui/textarea"
import { MACHINE_STATUS_META } from "@/lib/factory-ui"
import type { FactorySnapshot } from "@/hooks/useFactoryData"
import type { KioskSessionResult } from "@/types/factory"

interface WorkerKioskViewProps {
  data: FactorySnapshot
  busyAction: string | null
  onCheckin: (params: {
    method: "PIN" | "RFID"
    emp_code?: string
    pin?: string
    rfid_uid?: string
    event_type?: "CHECK_IN" | "CHECK_OUT"
  }) => Promise<KioskSessionResult>
  onReportFault: (params: {
    machine_code: string
    reported_by_emp_code?: string
    category: string
    severity: string
    description: string
    actor?: string
  }) => Promise<{ ok: boolean; error?: string }>
  onTriggerSafety: (params: {
    machine_code?: string
    employee_code?: string
    bay_label?: string
    hazard_type: string
    severity: string
    description: string
    apply_loto: boolean
    actor?: string
  }) => Promise<{ ok: boolean; error?: string }>
}

export function WorkerKioskView({
  data,
  busyAction,
  onCheckin,
  onReportFault,
  onTriggerSafety,
}: WorkerKioskViewProps) {
  const [empCode, setEmpCode] = useState("E102")
  const [pin, setPin] = useState("1234")
  const [session, setSession] = useState<KioskSessionResult | null>(null)
  const [kioskError, setKioskError] = useState<string | null>(null)

  const [reportCategory, setReportCategory] = useState("MECHANICAL")
  const [reportMachineCode, setReportMachineCode] = useState("M003")
  const [reportDesc, setReportDesc] = useState(
    "Abnormal spindle noise and pressure drop during cutting cycle"
  )
  const [hazardType, setHazardType] = useState("OIL_SPILL")
  const [hazardDesc, setHazardDesc] = useState(
    "Coolant & hydraulic oil spill near operator foot pedal"
  )
  const [actionBanner, setActionBanner] = useState<string | null>(null)

  // Live assignment synced from Postgres in case supervisor just approved reallocation!
  const liveAssignment = useMemo(() => {
    if (!session?.employee) return null
    const wa = data.assignments.find(
      (a) => a.employee_id === session.employee!.id && a.status === "ACTIVE"
    )
    if (!wa) return null
    const m = data.machines.find((x) => x.id === wa.machine_id)
    if (!m) return null
    return {
      machine_code: m.machine_code,
      machine_name: m.name,
      bay_label: m.bay_label,
      machine_status: m.status,
      current_sku: m.current_sku,
      shift_target_units: m.shift_target_units,
      shift_actual_units: m.shift_actual_units,
      reason: wa.reason,
    }
  }, [session, data.assignments, data.machines])

  const livePendingRec = useMemo(() => {
    if (!session?.employee) return null
    const rec = data.recommendations.find(
      (r) => r.displaced_employee_id === session.employee!.id && r.status === "PENDING"
    )
    if (!rec) return null
    const m = data.machines.find((x) => x.id === rec.recommended_machine_id)
    return { rec, machine: m }
  }, [session, data.recommendations, data.machines])

  async function handlePinSubmit(eventType: "CHECK_IN" | "CHECK_OUT") {
    setKioskError(null)
    setActionBanner(null)
    const res = await onCheckin({
      method: "PIN",
      emp_code: empCode,
      pin,
      event_type: eventType,
    })
    if (!res.ok) {
      setKioskError(res.error ?? "Check-in failed")
      return
    }
    setSession(res)
    if (res.activeAssignment?.machine_code) {
      setReportMachineCode(res.activeAssignment.machine_code)
    }
  }

  async function handleRfidTap(rfidUid: string) {
    setKioskError(null)
    setActionBanner(null)
    const res = await onCheckin({
      method: "RFID",
      rfid_uid: rfidUid,
      event_type: "CHECK_IN",
    })
    if (!res.ok) {
      setKioskError(res.error ?? "RFID read failed")
      return
    }
    setSession(res)
    if (res.employee?.emp_code) setEmpCode(res.employee.emp_code)
    if (res.activeAssignment?.machine_code) {
      setReportMachineCode(res.activeAssignment.machine_code)
    }
  }

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
      {/* Left: Shared Kiosk Terminal Login */}
      <Card className="lg:col-span-5">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 font-heading text-base">
            <KeyRound className="size-4 text-primary" />
            Shared Shop-Floor Kiosk
          </CardTitle>
          <CardDescription>
            No personal smartphone or email needed. Authenticate with Employee ID +
            PIN (bcrypt + 5-attempt lockout) or tap an RFID card.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label className="text-xs text-muted-foreground">
              Quick Worker Preset (Demo PIN: <span className="font-mono font-semibold text-foreground">1234</span>)
            </Label>
            <div className="flex flex-wrap gap-1.5">
              {data.employees.slice(0, 8).map((e) => (
                <button
                  key={e.id}
                  type="button"
                  onClick={() => setEmpCode(e.emp_code)}
                  className={`rounded border px-2 py-1 font-mono text-[11px] transition-colors ${
                    empCode === e.emp_code
                      ? "border-primary bg-primary/10 font-semibold text-primary"
                      : "bg-muted/40 hover:bg-muted"
                  }`}
                >
                  {e.emp_code} · {e.full_name.split(" ")[0]}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="kiosk-emp">Employee ID</Label>
              <Input
                id="kiosk-emp"
                value={empCode}
                onChange={(e) => setEmpCode(e.target.value.toUpperCase())}
                className="font-mono"
                placeholder="E102"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="kiosk-pin">4-Digit PIN</Label>
              <Input
                id="kiosk-pin"
                type="password"
                value={pin}
                onChange={(e) => setPin(e.target.value)}
                className="font-mono"
                placeholder="1234"
              />
            </div>
          </div>

          {kioskError && (
            <p className="rounded-md border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs font-medium text-red-600 dark:text-red-400">
              {kioskError}
            </p>
          )}

          <div className="flex gap-2">
            <Button
              className="flex-1 gap-1.5"
              disabled={busyAction !== null}
              onClick={() => void handlePinSubmit("CHECK_IN")}
            >
              <LogIn className="size-4" />
              Check In / View Station
            </Button>
            <Button
              variant="outline"
              className="gap-1.5"
              disabled={busyAction !== null}
              onClick={() => void handlePinSubmit("CHECK_OUT")}
            >
              <LogOut className="size-4" />
              Check Out
            </Button>
          </div>

          <div className="border-t pt-3">
            <Label className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <CreditCard className="size-3.5" />
              Simulated RFID Badge Tap
            </Label>
            <div className="mt-2 grid grid-cols-2 gap-2">
              {data.employees.slice(0, 4).map((e) => (
                <Button
                  key={e.id}
                  size="sm"
                  variant="secondary"
                  className="justify-start font-mono text-[11px]"
                  disabled={busyAction !== null || !e.rfid_uid}
                  onClick={() => e.rfid_uid && void handleRfidTap(e.rfid_uid)}
                >
                  Tap {e.rfid_uid}
                </Button>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Right: Active Worker Station & One-Tap Fault / Safety Reporting */}
      <div className="flex flex-col gap-4 lg:col-span-7">
        {!session?.employee ? (
          <Card className="flex min-h-[260px] items-center justify-center border-dashed">
            <div className="max-w-sm space-y-2 p-6 text-center">
              <p className="font-heading text-base font-medium">
                Kiosk Ready for Next Operator
              </p>
              <p className="text-xs text-muted-foreground">
                Check in with an Employee ID &amp; PIN (try <span className="font-mono font-semibold">E102 / 1234</span>) or tap an RFID badge on the left to view station assignment and report floor issues.
              </p>
            </div>
          </Card>
        ) : (
          <>
            <Card>
              <CardHeader className="pb-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-sm font-semibold text-primary">
                        {session.employee.emp_code}
                      </span>
                      <CardTitle className="font-heading text-lg">
                        {session.employee.full_name}
                      </CardTitle>
                    </div>
                    <CardDescription>
                      {session.employee.role_title} · {session.employee.dept_name} ({session.employee.floor_zone}) · {session.employee.shift_name}
                    </CardDescription>
                  </div>
                  <Badge
                    variant="outline"
                    className="gap-1 border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                  >
                    <BadgeCheck className="size-3.5" />
                    {session.employee.status.replace("_", " ")}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                {livePendingRec && (
                  <div className="rounded-lg border border-amber-500/50 bg-amber-500/10 p-3 text-xs">
                    <p className="font-semibold text-amber-800 dark:text-amber-300">
                      Reassignment Pending Supervisor Approval
                    </p>
                    <p className="mt-0.5 text-muted-foreground">
                      Recommended move to{" "}
                      <span className="font-mono font-semibold text-foreground">
                        {livePendingRec.machine?.machine_code} ({livePendingRec.machine?.bay_label})
                      </span>{" "}
                      — {livePendingRec.rec.rationale}
                    </p>
                  </div>
                )}

                {liveAssignment ? (
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-muted/35 p-3.5">
                    <div>
                      <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                        Assigned Station
                      </span>
                      <div className="mt-0.5 flex items-center gap-2">
                        <span className="font-mono text-base font-bold">
                          {liveAssignment.machine_code}
                        </span>
                        <span className="text-sm font-medium">
                          {liveAssignment.machine_name}
                        </span>
                        <Badge
                          variant="outline"
                          className={
                            MACHINE_STATUS_META[liveAssignment.machine_status]
                              .badgeClass
                          }
                        >
                          {
                            MACHINE_STATUS_META[liveAssignment.machine_status]
                              .label
                          }
                        </Badge>
                      </div>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {liveAssignment.bay_label} · SKU{" "}
                        <span className="font-mono font-medium text-foreground">
                          {liveAssignment.current_sku}
                        </span>{" "}
                        · Progress{" "}
                        <span className="tabular-nums font-medium text-foreground">
                          {liveAssignment.shift_actual_units}/
                          {liveAssignment.shift_target_units} units
                        </span>
                      </p>
                      {liveAssignment.reason && (
                        <p className="mt-1 text-[11px] text-primary">
                          {liveAssignment.reason}
                        </p>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="rounded-lg border border-dashed p-3 text-xs text-muted-foreground">
                    No active machine assignment right now. Check with supervisor or wait for reallocation approval.
                  </div>
                )}
              </CardContent>
            </Card>

            {actionBanner && (
              <div className="rounded-lg border border-primary/40 bg-primary/10 px-3.5 py-2.5 text-xs font-medium">
                {actionBanner}
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {/* Report Machine Breakdown */}
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="flex items-center gap-1.5 font-heading text-sm">
                    <Wrench className="size-4 text-amber-600" />
                    Report Machine Breakdown
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2.5">
                  <div className="grid grid-cols-2 gap-2">
                    <Select
                      value={reportMachineCode}
                      onValueChange={(v) => setReportMachineCode(v ?? "M003")}
                    >
                      <SelectTrigger className="w-full text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {data.machines.map((m) => (
                          <SelectItem key={m.id} value={m.machine_code}>
                            {m.machine_code} ({m.bay_label})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Select
                      value={reportCategory}
                      onValueChange={(v) => setReportCategory(v ?? "MECHANICAL")}
                    >
                      <SelectTrigger className="w-full text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="MECHANICAL">Mechanical</SelectItem>
                        <SelectItem value="ELECTRICAL">Electrical</SelectItem>
                        <SelectItem value="THERMAL">Thermal</SelectItem>
                        <SelectItem value="SENSOR">Sensor</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <Textarea
                    rows={2}
                    className="text-xs"
                    value={reportDesc}
                    onChange={(e) => setReportDesc(e.target.value)}
                  />
                  <Button
                    variant="destructive"
                    className="w-full gap-1.5"
                    disabled={busyAction !== null}
                    onClick={async () => {
                      const res = await onReportFault({
                        machine_code: reportMachineCode,
                        reported_by_emp_code: session.employee?.emp_code,
                        category: reportCategory,
                        severity: "CRITICAL",
                        description: reportDesc,
                        actor: `Kiosk (${session.employee?.emp_code})`,
                      })
                      if (res.ok) {
                        setActionBanner(
                          `Fault logged on ${reportMachineCode}. Maintenance notified and reassignment recommendation queued.`
                        )
                      }
                    }}
                  >
                    <AlertOctagon className="size-4" />
                    Submit Breakdown Alert
                  </Button>
                </CardContent>
              </Card>

              {/* Report Safety Hazard */}
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="flex items-center gap-1.5 font-heading text-sm">
                    <ShieldAlert className="size-4 text-red-600" />
                    Report Safety Hazard / LOTO
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2.5">
                  <Select
                    value={hazardType}
                    onValueChange={(v) => setHazardType(v ?? "OIL_SPILL")}
                  >
                    <SelectTrigger className="w-full text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="OIL_SPILL">Oil / Coolant Spill</SelectItem>
                      <SelectItem value="GUARD_BYPASS">Safety Guard Fault</SelectItem>
                      <SelectItem value="THERMAL_HAZARD">Thermal Hazard</SelectItem>
                      <SelectItem value="PPE_MISSING">PPE Non-Compliance</SelectItem>
                      <SelectItem value="NEAR_MISS">Near-Miss Report</SelectItem>
                    </SelectContent>
                  </Select>
                  <Textarea
                    rows={2}
                    className="text-xs"
                    value={hazardDesc}
                    onChange={(e) => setHazardDesc(e.target.value)}
                  />
                  <Button
                    variant="outline"
                    className="w-full gap-1.5 border-red-500/50 text-red-600 hover:bg-red-500/10 dark:text-red-400"
                    disabled={busyAction !== null}
                    onClick={async () => {
                      const res = await onTriggerSafety({
                        machine_code: liveAssignment?.machine_code ?? reportMachineCode,
                        employee_code: session.employee?.emp_code,
                        bay_label: liveAssignment?.bay_label ?? "Bay A1",
                        hazard_type: hazardType,
                        severity: "HIGH",
                        description: hazardDesc,
                        apply_loto: true,
                        actor: `Kiosk (${session.employee?.emp_code})`,
                      })
                      if (res.ok) {
                        setActionBanner(
                          `Safety hazard logged with LOTO Lock. Safety team alerted.`
                        )
                      }
                    }}
                  >
                    <ShieldAlert className="size-4" />
                    Report Hazard &amp; Lock Machine
                  </Button>
                </CardContent>
              </Card>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
