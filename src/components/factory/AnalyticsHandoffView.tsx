import { useState } from "react"
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts"
import { Check, ClipboardCopy, FileText, GitCompare } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import type { FactorySnapshot } from "@/hooks/useFactoryData"

interface AnalyticsHandoffViewProps {
  data: FactorySnapshot
}

const COMPARISON_ROWS = [
  {
    dimension: "Breakdown Response",
    legacy: "Phone calls / Excel sheets; HR & supervisors learn hours later",
    factoryPulse: "1-click fault triggers Maintenance + Displaced Worker detection instantly",
  },
  {
    dimension: "Worker Reallocation",
    legacy: "Manual guesswork; risk of assigning uncertified workers",
    factoryPulse: "Skill-, Safety- & Production-Deficit-scored matches with LOTO interlocks",
  },
  {
    dimension: "6 Management Questions",
    legacy: "Requires checking 4 separate HR, CMMS, SCADA & Excel tools",
    factoryPulse: "Answered live in <2 seconds on one unified shop-floor telemetry strip",
  },
  {
    dimension: "Safety & LOTO Compliance",
    legacy: "Paper tags disconnected from digital shift rosters",
    factoryPulse: "Hard system lock prevents assigning any worker to LOTO-locked machines",
  },
  {
    dimension: "Shop-Floor Access",
    legacy: "Expensive per-seat licenses or requires personal smartphones",
    factoryPulse: "Shared RFID / salted-PIN kiosk terminal for zero-friction worker access",
  },
]

export function AnalyticsHandoffView({ data }: AnalyticsHandoffViewProps) {
  const [copied, setCopied] = useState(false)

  const productionChartData = data.machines.map((m) => ({
    code: m.machine_code,
    Actual: m.shift_actual_units,
    Target: m.shift_target_units,
    Health: m.health_score,
    Downtime: m.downtime_minutes_shift,
  }))

  const totalTarget = data.machines.reduce(
    (sum, m) => sum + (m.shift_target_units || 0),
    0
  )
  const totalActual = data.machines.reduce(
    (sum, m) => sum + (m.shift_actual_units || 0),
    0
  )
  const totalDowntime = data.machines.reduce(
    (sum, m) => sum + (m.downtime_minutes_shift || 0),
    0
  )
  const approvedReallocs = data.recommendations.filter(
    (r) => r.status === "APPROVED"
  ).length
  const openSafety = data.safetyIncidents.filter((s) => s.status !== "CLEARED").length
  const openMaint = data.maintenanceTasks.filter((t) => t.status !== "COMPLETED").length

  const handoffText = [
    `FACTORYPULSE SHIFT HANDOFF REPORT — Morning Shift A`,
    `Output: ${totalActual}/${totalTarget} units (${totalTarget > 0 ? Math.round((totalActual / totalTarget) * 100) : 0}% attainment)`,
    `Total Shift Downtime: ${totalDowntime} min | Approved Reallocations: ${approvedReallocs}`,
    `Open Safety Incidents: ${openSafety} | Queued Maintenance Tasks: ${openMaint}`,
    `Bottleneck Watch: ${
      [...data.machines]
        .sort((a, b) => a.health_score - b.health_score)
        .slice(0, 2)
        .map((m) => `${m.machine_code} (${m.status}, health ${m.health_score}%)`)
        .join("; ")
    }`,
  ].join("\n")

  function copyReport() {
    void navigator.clipboard.writeText(handoffText)
    setCopied(true)
    window.setTimeout(() => setCopied(false), 1800)
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Production vs Target Chart */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="font-heading text-base">
              Production Output vs. Shift Target
            </CardTitle>
            <CardDescription>
              Live unit progress per machine (answers Q3 &amp; Q4)
            </CardDescription>
          </CardHeader>
          <CardContent className="h-[260px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={productionChartData} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                <XAxis dataKey="code" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip
                  contentStyle={{
                    fontSize: "12px",
                    borderRadius: "8px",
                  }}
                />
                <Bar dataKey="Target" fill="oklch(0.705 0.015 286.067)" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Actual" fill="oklch(0.511 0.096 186.391)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Machine Health & Downtime Chart */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="font-heading text-base">
              Machine Health Index &amp; Shift Downtime (min)
            </CardTitle>
            <CardDescription>
              Predictive health score vs. unplanned downtime minutes
            </CardDescription>
          </CardHeader>
          <CardContent className="h-[260px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={productionChartData} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                <XAxis dataKey="code" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip
                  contentStyle={{
                    fontSize: "12px",
                    borderRadius: "8px",
                  }}
                />
                <Bar dataKey="Health" fill="oklch(0.6 0.118 184.704)" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Downtime" fill="oklch(0.577 0.245 27.325)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Automated Shift Handoff Report */}
      <Card>
        <CardHeader className="pb-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="flex items-center gap-2 font-heading text-base">
                <FileText className="size-4 text-primary" />
                Automated Shift Handoff Summary
              </CardTitle>
              <CardDescription>
                Synthesized live from Postgres attendance, machine output, safety LOTO, and maintenance state.
              </CardDescription>
            </div>
            <Button size="sm" variant="outline" className="gap-1.5 text-xs" onClick={copyReport}>
              {copied ? <Check className="size-3.5 text-emerald-600" /> : <ClipboardCopy className="size-3.5" />}
              {copied ? "Copied Handoff" : "Copy Handoff Brief"}
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <pre className="overflow-x-auto rounded-lg border bg-muted/40 p-3.5 font-mono text-xs leading-relaxed">
            {handoffText}
          </pre>
        </CardContent>
      </Card>

      {/* PS-04 Required Comparison vs Existing Systems */}
      <Card>
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2 font-heading text-base">
                <GitCompare className="size-4 text-primary" />
                FactoryPulse vs. Legacy ERP &amp; Siloed Shop-Floor Tools
              </CardTitle>
              <CardDescription>
                Why a causal operations platform outperforms fragmented HR, maintenance, and spreadsheet workflows.
              </CardDescription>
            </div>
            <Badge variant="secondary" className="text-[11px]">
              PS-04 Differentiator
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[180px]">Operational Area</TableHead>
                <TableHead>Legacy ERP / Siloed Tools</TableHead>
                <TableHead>FactoryPulse Approach</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {COMPARISON_ROWS.map((row) => (
                <TableRow key={row.dimension}>
                  <TableCell className="text-xs font-semibold">
                    {row.dimension}
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {row.legacy}
                  </TableCell>
                  <TableCell className="text-xs font-medium text-foreground">
                    {row.factoryPulse}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
