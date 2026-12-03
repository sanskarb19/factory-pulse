import { useState } from "react"
import { Factory, Plus, ShieldCheck, ShieldOff, Users } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { EMPLOYEE_STATUS_META } from "@/lib/factory-ui"
import type { FactorySnapshot } from "@/hooks/useFactoryData"

interface WorkforceSetupViewProps {
  data: FactorySnapshot
  busyAction: string | null
  onRegisterEntity: (payload: Record<string, unknown>) => Promise<{ ok: boolean; error?: string }>
}

export function WorkforceSetupView({
  data,
  busyAction,
  onRegisterEntity,
}: WorkforceSetupViewProps) {
  const [empOpen, setEmpOpen] = useState(false)
  const [machOpen, setMachOpen] = useState(false)
  const [orderOpen, setOrderOpen] = useState(false)

  const [empCode, setEmpCode] = useState("E113")
  const [empName, setEmpName] = useState("")
  const [empRole, setEmpRole] = useState("Multi-Skill Operator")
  const [empDeptId, setEmpDeptId] = useState(String(data.departments[0]?.id ?? 1))
  const [empShiftId, setEmpShiftId] = useState(String(data.shifts[0]?.id ?? 1))
  const [selectedSkillIds, setSelectedSkillIds] = useState<number[]>([])

  const [machCode, setMachCode] = useState("M010")
  const [machName, setMachName] = useState("")
  const [machBay, setMachBay] = useState("Bay D1")
  const [machDeptId, setMachDeptId] = useState(String(data.departments[0]?.id ?? 1))
  const [machSku, setMachSku] = useState("GEAR-BOX-19")
  const [machTarget, setMachTarget] = useState("180")

  const [orderMachineId, setOrderMachineId] = useState(String(data.machines[0]?.id ?? 1))
  const [orderSku, setOrderSku] = useState("AXLE-HUB-92")
  const [orderTarget, setOrderTarget] = useState("220")
  const [formErr, setFormErr] = useState<string | null>(null)

  function toggleSkill(id: number) {
    setSelectedSkillIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    )
  }

  return (
    <div className="space-y-4">
      {/* Setup Action Bar (Steps 1–5 of PS-04 Workflow) */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-card px-4 py-3">
        <div className="flex items-center gap-2">
          <Factory className="size-4 text-primary" />
          <div>
            <p className="font-heading text-sm font-semibold">
              Workforce, Skills, Shifts &amp; Production Setup
            </p>
            <p className="text-xs text-muted-foreground">
              HR &amp; Production Planners manage employees, skills, machines, and shift targets here.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {/* Register Worker Dialog */}
          <Dialog open={empOpen} onOpenChange={setEmpOpen}>
            <DialogTrigger
              render={
                <Button size="sm" variant="outline" className="gap-1.5 text-xs" />
              }
            >
              <Plus className="size-3.5" />
              Register Worker
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Register Shop-Floor Employee</DialogTitle>
                <DialogDescription>
                  Creates employee record, verified skills, and salted Kiosk PIN (default 1234).
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-3">
                <div className="grid grid-cols-3 gap-2">
                  <div className="space-y-1">
                    <Label className="text-xs">Emp ID</Label>
                    <Input
                      value={empCode}
                      onChange={(e) => setEmpCode(e.target.value.toUpperCase())}
                      className="font-mono text-xs"
                    />
                  </div>
                  <div className="col-span-2 space-y-1">
                    <Label className="text-xs">Full Name</Label>
                    <Input
                      value={empName}
                      onChange={(e) => setEmpName(e.target.value)}
                      placeholder="e.g. Arjun Mehta"
                      className="text-xs"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <Label className="text-xs">Department</Label>
                    <Select
                      value={empDeptId}
                      onValueChange={(v) => setEmpDeptId(v ?? "1")}
                    >
                      <SelectTrigger className="w-full text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {data.departments.map((d) => (
                          <SelectItem key={d.id} value={String(d.id)}>
                            {d.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Shift</Label>
                    <Select
                      value={empShiftId}
                      onValueChange={(v) => setEmpShiftId(v ?? "1")}
                    >
                      <SelectTrigger className="w-full text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {data.shifts.map((s) => (
                          <SelectItem key={s.id} value={String(s.id)}>
                            {s.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Role Title</Label>
                  <Input
                    value={empRole}
                    onChange={(e) => setEmpRole(e.target.value)}
                    className="text-xs"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Verified Skills &amp; Safety Certs</Label>
                  <div className="flex flex-wrap gap-1.5">
                    {data.skills.map((sk) => {
                      const active = selectedSkillIds.includes(sk.id)
                      return (
                        <button
                          key={sk.id}
                          type="button"
                          onClick={() => toggleSkill(sk.id)}
                          className={`rounded border px-2 py-1 text-[11px] transition-colors ${
                            active
                              ? "border-primary bg-primary/15 font-medium text-primary"
                              : "bg-muted/40 hover:bg-muted"
                          }`}
                        >
                          {sk.code} · {sk.name}
                        </button>
                      )
                    })}
                  </div>
                </div>
                {formErr && <p className="text-xs text-red-600">{formErr}</p>}
                <Button
                  className="w-full"
                  disabled={!empName.trim() || busyAction !== null}
                  onClick={async () => {
                    setFormErr(null)
                    const res = await onRegisterEntity({
                      entity: "employee",
                      emp_code: empCode,
                      full_name: empName,
                      role_title: empRole,
                      department_id: Number(empDeptId),
                      shift_id: Number(empShiftId),
                      skill_ids: selectedSkillIds,
                    })
                    if (!res.ok) setFormErr(res.error ?? "Failed to register")
                    else {
                      setEmpName("")
                      setSelectedSkillIds([])
                      setEmpOpen(false)
                    }
                  }}
                >
                  Save Employee
                </Button>
              </div>
            </DialogContent>
          </Dialog>

          {/* Register Machine Dialog */}
          <Dialog open={machOpen} onOpenChange={setMachOpen}>
            <DialogTrigger
              render={
                <Button size="sm" variant="outline" className="gap-1.5 text-xs" />
              }
            >
              <Plus className="size-3.5" />
              Register Machine
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Add Machine to Floor Digital Twin</DialogTitle>
                <DialogDescription>
                  Registers machine telemetry cell and initial production target.
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-3">
                <div className="grid grid-cols-3 gap-2">
                  <div className="space-y-1">
                    <Label className="text-xs">Code</Label>
                    <Input
                      value={machCode}
                      onChange={(e) => setMachCode(e.target.value.toUpperCase())}
                      className="font-mono text-xs"
                    />
                  </div>
                  <div className="col-span-2 space-y-1">
                    <Label className="text-xs">Machine Name</Label>
                    <Input
                      value={machName}
                      onChange={(e) => setMachName(e.target.value)}
                      placeholder="e.g. Okuma Lathe #10"
                      className="text-xs"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <Label className="text-xs">Department</Label>
                    <Select
                      value={machDeptId}
                      onValueChange={(v) => setMachDeptId(v ?? "1")}
                    >
                      <SelectTrigger className="w-full text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {data.departments.map((d) => (
                          <SelectItem key={d.id} value={String(d.id)}>
                            {d.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Bay Label</Label>
                    <Input
                      value={machBay}
                      onChange={(e) => setMachBay(e.target.value)}
                      className="text-xs"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <Label className="text-xs">Initial SKU</Label>
                    <Input
                      value={machSku}
                      onChange={(e) => setMachSku(e.target.value.toUpperCase())}
                      className="font-mono text-xs"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Shift Target Units</Label>
                    <Input
                      type="number"
                      value={machTarget}
                      onChange={(e) => setMachTarget(e.target.value)}
                      className="font-mono text-xs"
                    />
                  </div>
                </div>
                <Button
                  className="w-full"
                  disabled={!machName.trim() || busyAction !== null}
                  onClick={async () => {
                    const res = await onRegisterEntity({
                      entity: "machine",
                      machine_code: machCode,
                      name: machName,
                      department_id: Number(machDeptId),
                      bay_label: machBay,
                      current_sku: machSku,
                      shift_target_units: Number(machTarget),
                    })
                    if (res.ok) {
                      setMachName("")
                      setMachOpen(false)
                    }
                  }}
                >
                  Add Machine
                </Button>
              </div>
            </DialogContent>
          </Dialog>

          {/* Launch Production Run */}
          <Dialog open={orderOpen} onOpenChange={setOrderOpen}>
            <DialogTrigger
              render={<Button size="sm" className="gap-1.5 text-xs" />}
            >
              <Plus className="size-3.5" />
              Set Production Run
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Launch Shift Production Order</DialogTitle>
                <DialogDescription>
                  Updates what SKU a machine is producing and its shift target units.
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-3">
                <div className="space-y-1">
                  <Label className="text-xs">Machine</Label>
                  <Select
                    value={orderMachineId}
                    onValueChange={(v) => setOrderMachineId(v ?? "1")}
                  >
                    <SelectTrigger className="w-full text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {data.machines.map((m) => (
                        <SelectItem key={m.id} value={String(m.id)}>
                          {m.machine_code} · {m.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <Label className="text-xs">Part / SKU Code</Label>
                    <Input
                      value={orderSku}
                      onChange={(e) => setOrderSku(e.target.value.toUpperCase())}
                      className="font-mono text-xs"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Target Units</Label>
                    <Input
                      type="number"
                      value={orderTarget}
                      onChange={(e) => setOrderTarget(e.target.value)}
                      className="font-mono text-xs"
                    />
                  </div>
                </div>
                <Button
                  className="w-full"
                  disabled={busyAction !== null}
                  onClick={async () => {
                    const res = await onRegisterEntity({
                      entity: "production_order",
                      machine_id: Number(orderMachineId),
                      current_sku: orderSku,
                      shift_target_units: Number(orderTarget),
                    })
                    if (res.ok) setOrderOpen(false)
                  }}
                >
                  Start Production Run
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Workforce Roster & Skill/Safety Matrix */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 font-heading text-base">
            <Users className="size-4 text-primary" />
            Workforce Roster, Safety Clearance &amp; Skill Matrix
          </CardTitle>
          <CardDescription>
            Live attendance status, current machine assignment, and verified skill proficiencies.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Employee</TableHead>
                <TableHead>Shift / Dept</TableHead>
                <TableHead>Attendance</TableHead>
                <TableHead>Safety</TableHead>
                <TableHead>Assigned Machine</TableHead>
                <TableHead>Skills &amp; Certs</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.employees.map((emp) => {
                const dept = data.departments.find(
                  (d) => d.id === emp.department_id
                )
                const shift = data.shifts.find((s) => s.id === emp.shift_id)
                const activeAssign = data.assignments.find(
                  (a) => a.employee_id === emp.id && a.status === "ACTIVE"
                )
                const machine = activeAssign
                  ? data.machines.find((m) => m.id === activeAssign.machine_id)
                  : null
                const empSkills = data.employeeSkills.filter(
                  (es) => es.employee_id === emp.id
                )
                const stMeta = EMPLOYEE_STATUS_META[emp.status]

                return (
                  <TableRow key={emp.id}>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <span className="inline-flex size-7 items-center justify-center rounded-full bg-primary/12 text-xs font-semibold text-primary">
                          {emp.avatar_initials}
                        </span>
                        <div>
                          <div className="text-xs font-semibold">
                            <span className="font-mono text-primary mr-1">
                              {emp.emp_code}
                            </span>
                            {emp.full_name}
                          </div>
                          <div className="text-[11px] text-muted-foreground">
                            {emp.role_title}
                          </div>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="text-xs">
                      <div>{shift?.code}</div>
                      <div className="text-[11px] text-muted-foreground">
                        {dept?.name}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className={`text-[11px] ${stMeta.badgeClass}`}>
                        {stMeta.label}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {emp.safety_clearance_ok ? (
                        <span className="inline-flex items-center gap-1 text-xs text-emerald-600 dark:text-emerald-400">
                          <ShieldCheck className="size-3.5" />
                          Cleared
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-red-600 dark:text-red-400">
                          <ShieldOff className="size-3.5" />
                          Hold
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="font-mono text-xs">
                      {machine ? (
                        <span className="font-semibold text-foreground">
                          {machine.machine_code}{" "}
                          <span className="font-sans font-normal text-muted-foreground">
                            ({machine.bay_label})
                          </span>
                        </span>
                      ) : (
                        <span className="text-muted-foreground">Unassigned</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1">
                        {empSkills.map((es) => {
                          const sk = data.skills.find((s) => s.id === es.skill_id)
                          if (!sk) return null
                          return (
                            <Badge
                              key={sk.id}
                              variant={sk.is_safety_cert ? "outline" : "secondary"}
                              className={`text-[10px] ${
                                sk.is_safety_cert
                                  ? "border-primary/40 text-primary"
                                  : ""
                              }`}
                            >
                              {sk.code} L{es.proficiency}
                            </Badge>
                          )
                        })}
                      </div>
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
