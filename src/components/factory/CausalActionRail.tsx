import {
  ArrowRight,
  Bell,
  Check,
  CheckCircle2,
  History,
  Sparkles,
  X,
} from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { formatShortTime } from "@/lib/factory-ui"
import type { FactorySnapshot } from "@/hooks/useFactoryData"

interface CausalActionRailProps {
  data: FactorySnapshot
  busyAction: string | null
  onApproveReallocation: (recId: number) => Promise<unknown>
  onDismissReallocation: (recId: number) => Promise<unknown>
  onAcknowledgeAlert: (alertId: number) => Promise<unknown>
}

export function CausalActionRail({
  data,
  busyAction,
  onApproveReallocation,
  onDismissReallocation,
  onAcknowledgeAlert,
}: CausalActionRailProps) {
  const pendingRecs = data.recommendations.filter((r) => r.status === "PENDING")
  const activeAlerts = data.alerts.filter((a) => !a.is_acknowledged)

  return (
    <div className="flex flex-col gap-3">
      {/* 1. Skill & Safety Reallocation Queue */}
      <Card
        className={
          pendingRecs.length > 0
            ? "border-primary/50 shadow-sm"
            : ""
        }
      >
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-1.5 font-heading text-sm">
              <Sparkles className="size-4 text-primary" />
              Reallocation Recommendations
            </CardTitle>
            <Badge
              variant={pendingRecs.length > 0 ? "default" : "secondary"}
              className="tabular-nums text-[11px]"
            >
              {pendingRecs.length} pending
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-2.5">
          {pendingRecs.length === 0 ? (
            <div className="rounded-md border border-dashed p-3 text-center text-xs text-muted-foreground">
              No displaced workers waiting. Trigger a machine fault or safety lock
              to see live skill + safety matching.
            </div>
          ) : (
            pendingRecs.map((rec) => {
              const emp = data.employees.find(
                (e) => e.id === rec.displaced_employee_id
              )
              const src = data.machines.find((m) => m.id === rec.source_machine_id)
              const dst = data.machines.find(
                (m) => m.id === rec.recommended_machine_id
              )
              return (
                <div
                  key={rec.id}
                  className="space-y-2 rounded-lg border border-primary/30 bg-primary/[0.04] p-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-xs font-semibold">
                      <span className="font-mono text-primary">
                        {emp?.emp_code}
                      </span>
                      <span>{emp?.full_name}</span>
                    </div>
                    <Badge className="bg-primary text-primary-foreground tabular-nums text-[10px]">
                      {rec.match_score}% match
                    </Badge>
                  </div>

                  <div className="flex items-center gap-2 font-mono text-xs">
                    <span className="rounded bg-destructive/10 px-1.5 py-0.5 text-destructive line-through">
                      {src?.machine_code}
                    </span>
                    <ArrowRight className="size-3.5 text-muted-foreground" />
                    <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 font-semibold text-emerald-700 dark:text-emerald-300">
                      {dst?.machine_code} ({dst?.bay_label})
                    </span>
                  </div>

                  <p className="text-[11px] leading-relaxed text-muted-foreground">
                    {rec.rationale}
                  </p>

                  <div className="flex items-center gap-2 pt-0.5">
                    <Button
                      size="sm"
                      className="h-7 flex-1 gap-1 text-xs"
                      disabled={busyAction !== null}
                      onClick={() => void onApproveReallocation(rec.id)}
                    >
                      <Check className="size-3.5" />
                      Approve &amp; Reassign
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-7 px-2 text-xs text-muted-foreground"
                      disabled={busyAction !== null}
                      onClick={() => void onDismissReallocation(rec.id)}
                    >
                      <X className="size-3.5" />
                    </Button>
                  </div>
                </div>
              )
            })
          )}
        </CardContent>
      </Card>

      {/* 2. Live Alerts Feed */}
      <Card>
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-1.5 font-heading text-sm">
              <Bell className="size-4 text-amber-600 dark:text-amber-400" />
              Operational Alerts
            </CardTitle>
            <Badge variant="outline" className="tabular-nums text-[11px]">
              {activeAlerts.length} active
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-2 max-h-[260px] overflow-y-auto pr-1">
          {activeAlerts.length === 0 ? (
            <div className="flex items-center justify-center gap-1.5 py-4 text-xs text-muted-foreground">
              <CheckCircle2 className="size-3.5 text-emerald-600" />
              All alerts acknowledged
            </div>
          ) : (
            activeAlerts.map((al) => (
              <div
                key={al.id}
                className={`flex items-start justify-between gap-2 rounded-md border p-2.5 text-xs ${
                  al.severity === "CRITICAL"
                    ? "border-red-500/40 bg-red-500/[0.05]"
                    : al.severity === "WARNING"
                      ? "border-amber-500/35 bg-amber-500/[0.04]"
                      : "bg-muted/30"
                }`}
              >
                <div className="min-w-0 space-y-0.5">
                  <div className="flex items-center gap-1.5">
                    <span className="font-mono text-[10px] uppercase tracking-wide text-muted-foreground">
                      {al.alert_type.replaceAll("_", " ")}
                    </span>
                    <span className="text-[10px] text-muted-foreground">
                      · {formatShortTime(al.created_at)}
                    </span>
                  </div>
                  <p className="font-medium leading-snug">{al.title}</p>
                  <p className="text-[11px] text-muted-foreground">
                    {al.detail}
                  </p>
                </div>
                <Button
                  size="sm"
                  variant="ghost"
                  className="h-6 shrink-0 px-2 text-[11px]"
                  onClick={() => void onAcknowledgeAlert(al.id)}
                >
                  Ack
                </Button>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      {/* 3. Unified Audit Trail */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-1.5 font-heading text-sm">
            <History className="size-4 text-muted-foreground" />
            Causal Audit Log
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 max-h-[210px] overflow-y-auto pr-1">
          {data.auditLogs.slice(0, 10).map((log) => (
            <div
              key={log.id}
              className="border-l-2 border-primary/30 pl-2.5 text-[11px]"
            >
              <div className="flex items-center justify-between text-muted-foreground">
                <span className="font-mono font-medium text-foreground">
                  {log.action} · {log.entity_id}
                </span>
                <span className="tabular-nums">
                  {formatShortTime(log.created_at)}
                </span>
              </div>
              <p className="text-muted-foreground">{log.summary}</p>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  )
}
