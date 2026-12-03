import { useState } from "react"
import {
  Activity,
  BarChart3,
  Cpu,
  KeyRound,
  Moon,
  RotateCcw,
  ShieldAlert,
  Sun,
  Users,
  Volume2,
  VolumeX,
  Wrench,
} from "lucide-react"
import { AnalyticsHandoffView } from "@/components/factory/AnalyticsHandoffView"
import { CausalActionRail } from "@/components/factory/CausalActionRail"
import { FloorDigitalTwin } from "@/components/factory/FloorDigitalTwin"
import { MaintenanceSafetyView } from "@/components/factory/MaintenanceSafetyView"
import { SixQuestionsStrip } from "@/components/factory/SixQuestionsStrip"
import { WorkerKioskView } from "@/components/factory/WorkerKioskView"
import { WorkforceSetupView } from "@/components/factory/WorkforceSetupView"
import { useTheme } from "@/components/theme-provider"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useFactoryData } from "@/hooks/useFactoryData"
import type { StaffRole } from "@/types/factory"

const ROLE_DEFAULT_TAB: Record<StaffRole, string> = {
  ALL: "command",
  SUPERVISOR: "command",
  KIOSK: "kiosk",
  MACHINE_OFFICER: "maintenance",
  HR: "workforce",
  MANAGEMENT: "analytics",
}

export function App() {
  const { theme, setTheme } = useTheme()
  const [activeTab, setActiveTab] = useState("command")
  const [roleView, setRoleView] = useState<StaffRole>("ALL")
  const [liveSimulation, setLiveSimulation] = useState(false)
  const [voiceAlerts, setVoiceAlerts] = useState(false)

  const {
    data,
    loading,
    realtimeStatus,
    busyAction,
    lastError,
    clearError,
    actions,
  } = useFactoryData({
    liveSimulation,
    voiceAlerts,
  })

  const pendingReallocCount = data.recommendations.filter(
    (r) => r.status === "PENDING"
  ).length
  const openMaintSafetyCount =
    data.maintenanceTasks.filter((t) => t.status !== "COMPLETED").length +
    data.safetyIncidents.filter((s) => s.status !== "CLEARED").length

  function handleRoleChange(next: string | null) {
    const role = (next ?? "ALL") as StaffRole
    setRoleView(role)
    setActiveTab(ROLE_DEFAULT_TAB[role])
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Top Operations Header */}
      <header className="sticky top-0 z-30 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <Activity className="size-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-heading text-base font-bold tracking-tight">
                  FactoryPulse
                </h1>
                <Badge
                  variant="outline"
                  className="gap-1.5 font-mono text-[10px]"
                >
                  <span
                    className={`size-1.5 rounded-full ${
                      realtimeStatus === "LIVE"
                        ? "bg-emerald-500"
                        : "bg-amber-500 animate-pulse"
                    }`}
                  />
                  {realtimeStatus === "LIVE" ? "SUPABASE LIVE" : realtimeStatus}
                </Badge>
              </div>
              <p className="text-[11px] text-muted-foreground">
                Morning Shift A (06:00–14:00) · Unified Workforce, Machine &amp;
                Safety Operations
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Live Telemetry Pulse Toggle */}
            <label className="flex cursor-pointer items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs">
              <Switch
                size="sm"
                checked={liveSimulation}
                onCheckedChange={(checked) => setLiveSimulation(Boolean(checked))}
              />
              <span>Live Pulse</span>
            </label>

            {/* Voice Alerts Toggle */}
            <Button
              size="sm"
              variant={voiceAlerts ? "default" : "outline"}
              className="h-7 gap-1.5 text-xs"
              onClick={() => setVoiceAlerts((v) => !v)}
              title="Announce critical faults & safety alerts via Web Speech"
            >
              {voiceAlerts ? (
                <Volume2 className="size-3.5" />
              ) : (
                <VolumeX className="size-3.5" />
              )}
              <span className="hidden sm:inline">Voice</span>
            </Button>

            {/* Role Perspective Switcher */}
            <Select value={roleView} onValueChange={handleRoleChange}>
              <SelectTrigger size="sm" className="h-7 w-[155px] text-xs">
                <SelectValue placeholder="Perspective" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Interfaces</SelectItem>
                <SelectItem value="SUPERVISOR">Supervisor View</SelectItem>
                <SelectItem value="KIOSK">Worker Kiosk</SelectItem>
                <SelectItem value="MACHINE_OFFICER">Machine Officer</SelectItem>
                <SelectItem value="HR">HR &amp; Planner</SelectItem>
                <SelectItem value="MANAGEMENT">Management</SelectItem>
              </SelectContent>
            </Select>

            {/* Reset Demo Baseline */}
            <Button
              size="sm"
              variant="outline"
              className="h-7 gap-1.5 text-xs"
              disabled={busyAction !== null}
              onClick={() => void actions.resetDemoFactory()}
              title="Reset factory floor to Shift-A baseline"
            >
              <RotateCcw className="size-3" />
              <span className="hidden md:inline">Reset Demo</span>
            </Button>

            {/* Theme Toggle */}
            <Button
              size="icon-sm"
              variant="ghost"
              className="h-7 w-7"
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
              title="Toggle theme (shortcut: d)"
            >
              {theme === "dark" ? (
                <Sun className="size-3.5" />
              ) : (
                <Moon className="size-3.5" />
              )}
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1440px] space-y-4 px-4 py-4 sm:px-6">
        {lastError && (
          <div className="flex items-center justify-between gap-2 rounded-lg border border-red-500/50 bg-red-500/10 px-3.5 py-2 text-xs font-medium text-red-700 dark:text-red-300">
            <span>Action error: {lastError}</span>
            <Button
              size="sm"
              variant="ghost"
              className="h-6 px-2 text-xs"
              onClick={clearError}
            >
              Dismiss
            </Button>
          </div>
        )}

        {/* Always-Visible 6 Management Questions Telemetry Strip */}
        <SixQuestionsStrip data={data} onJumpTab={setActiveTab} />

        {loading ? (
          <div className="flex h-64 items-center justify-center rounded-lg border border-dashed text-sm text-muted-foreground">
            Connecting to Supabase Realtime &amp; loading shop-floor telemetry...
          </div>
        ) : (
          <Tabs
            value={activeTab}
            onValueChange={(v) => setActiveTab(v ?? "command")}
            className="space-y-4"
          >
            <TabsList className="h-auto w-full flex-wrap justify-start gap-1 bg-muted/70 p-1">
              <TabsTrigger value="command" className="gap-1.5 text-xs">
                <Cpu className="size-3.5" />
                Command &amp; Digital Twin
                {pendingReallocCount > 0 && (
                  <Badge className="ml-1 h-4 px-1.5 text-[10px] tabular-nums">
                    {pendingReallocCount}
                  </Badge>
                )}
              </TabsTrigger>
              <TabsTrigger value="kiosk" className="gap-1.5 text-xs">
                <KeyRound className="size-3.5" />
                Worker Kiosk (PIN / RFID)
              </TabsTrigger>
              <TabsTrigger value="maintenance" className="gap-1.5 text-xs">
                <Wrench className="size-3.5" />
                Maintenance &amp; Safety LOTO
                {openMaintSafetyCount > 0 && (
                  <Badge
                    variant="secondary"
                    className="ml-1 h-4 px-1.5 text-[10px] tabular-nums"
                  >
                    {openMaintSafetyCount}
                  </Badge>
                )}
              </TabsTrigger>
              <TabsTrigger value="workforce" className="gap-1.5 text-xs">
                <Users className="size-3.5" />
                Workforce, Shifts &amp; Setup
              </TabsTrigger>
              <TabsTrigger value="analytics" className="gap-1.5 text-xs">
                <BarChart3 className="size-3.5" />
                Analytics, Handoff &amp; Comparison
              </TabsTrigger>
            </TabsList>

            {/* 1. Command Center & 2D Floor Digital Twin */}
            <TabsContent value="command" className="mt-0">
              <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
                <div className="xl:col-span-8">
                  <FloorDigitalTwin
                    data={data}
                    busyAction={busyAction}
                    onReportFault={actions.reportMachineFault}
                    onTriggerSafety={actions.triggerSafetyIncident}
                    onAssignManual={actions.assignWorkerManual}
                    onAdvanceMaintenance={actions.advanceMaintenance}
                    onClearSafety={actions.clearSafetyIncident}
                    onSimulationTick={actions.simulationTick}
                  />
                </div>
                <div className="xl:col-span-4">
                  <CausalActionRail
                    data={data}
                    busyAction={busyAction}
                    onApproveReallocation={(id) =>
                      actions.approveReallocation({ recommendation_id: id })
                    }
                    onDismissReallocation={(id) =>
                      actions.dismissReallocation(id)
                    }
                    onAcknowledgeAlert={actions.acknowledgeAlert}
                  />
                </div>
              </div>
            </TabsContent>

            {/* 2. Shared Worker Kiosk */}
            <TabsContent value="kiosk" className="mt-0">
              <WorkerKioskView
                data={data}
                busyAction={busyAction}
                onCheckin={actions.kioskCheckin}
                onReportFault={actions.reportMachineFault}
                onTriggerSafety={actions.triggerSafetyIncident}
              />
            </TabsContent>

            {/* 3. Maintenance & Safety LOTO */}
            <TabsContent value="maintenance" className="mt-0">
              <MaintenanceSafetyView
                data={data}
                busyAction={busyAction}
                onAdvanceMaintenance={actions.advanceMaintenance}
                onClearSafety={actions.clearSafetyIncident}
                onSchedulePm={actions.registerEntity}
              />
            </TabsContent>

            {/* 4. Workforce, Shifts & Production Setup */}
            <TabsContent value="workforce" className="mt-0">
              <WorkforceSetupView
                data={data}
                busyAction={busyAction}
                onRegisterEntity={actions.registerEntity}
              />
            </TabsContent>

            {/* 5. Analytics, Handoff & Legacy ERP Comparison */}
            <TabsContent value="analytics" className="mt-0">
              <AnalyticsHandoffView data={data} />
            </TabsContent>
          </Tabs>
        )}
      </main>

      {/* Subtle footer status bar */}
      <footer className="border-t py-2.5 text-center text-[11px] text-muted-foreground">
        <span className="inline-flex items-center gap-1.5">
          <ShieldAlert className="size-3 text-primary" />
          FactoryPulse PS-04 · Connected to Supabase PostgreSQL + Realtime +
          Salted Kiosk Auth
        </span>
      </footer>
    </div>
  )
}

export default App
