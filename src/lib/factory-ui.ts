import type { EmployeeStatus, MachineStatus } from "@/types/factory"

export const MACHINE_STATUS_META: Record<
  MachineStatus,
  { label: string; dotClass: string; badgeClass: string; borderClass: string }
> = {
  RUNNING: {
    label: "Running",
    dotClass: "bg-emerald-500",
    badgeClass:
      "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/30",
    borderClass: "border-emerald-500/35 hover:border-emerald-500/60",
  },
  IDLE: {
    label: "Idle · Ready",
    dotClass: "bg-zinc-400",
    badgeClass:
      "bg-zinc-500/12 text-zinc-700 dark:text-zinc-300 border-zinc-500/30",
    borderClass: "border-border hover:border-foreground/30",
  },
  ISSUE_REPORTED: {
    label: "Fault Reported",
    dotClass: "bg-amber-500 animate-pulse",
    badgeClass:
      "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/40",
    borderClass: "border-amber-500/60 bg-amber-500/[0.03]",
  },
  UNDER_MAINTENANCE: {
    label: "In Maintenance",
    dotClass: "bg-sky-500",
    badgeClass:
      "bg-sky-500/12 text-sky-700 dark:text-sky-300 border-sky-500/35",
    borderClass: "border-sky-500/50 bg-sky-500/[0.03]",
  },
  READY_FOR_INSPECTION: {
    label: "Inspection Ready",
    dotClass: "bg-teal-500",
    badgeClass:
      "bg-teal-500/12 text-teal-700 dark:text-teal-300 border-teal-500/35",
    borderClass: "border-teal-500/50 bg-teal-500/[0.03]",
  },
  SAFETY_LOCK: {
    label: "Safety LOTO Lock",
    dotClass: "bg-red-600 animate-pulse",
    badgeClass:
      "bg-red-500/15 text-red-700 dark:text-red-300 border-red-500/45",
    borderClass: "border-red-500/70 bg-red-500/[0.04]",
  },
  OFFLINE: {
    label: "Offline",
    dotClass: "bg-zinc-600",
    badgeClass:
      "bg-zinc-500/10 text-zinc-500 border-zinc-500/20",
    borderClass: "border-border opacity-75",
  },
}

export const EMPLOYEE_STATUS_META: Record<
  EmployeeStatus,
  { label: string; badgeClass: string }
> = {
  ON_FLOOR: {
    label: "On Floor",
    badgeClass:
      "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/30",
  },
  ON_BREAK: {
    label: "On Break",
    badgeClass:
      "bg-amber-500/12 text-amber-700 dark:text-amber-300 border-amber-500/30",
  },
  OFF_DUTY: {
    label: "Off Duty",
    badgeClass:
      "bg-zinc-500/10 text-zinc-600 dark:text-zinc-400 border-zinc-500/25",
  },
  ABSENT: {
    label: "Absent",
    badgeClass:
      "bg-red-500/12 text-red-700 dark:text-red-300 border-red-500/30",
  },
}

export function formatShortTime(iso: string | null | undefined): string {
  if (!iso) return "—"
  const d = new Date(iso)
  return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
}

export function speakAnnouncement(text: string) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return
  try {
    window.speechSynthesis.cancel()
    const utter = new SpeechSynthesisUtterance(text)
    utter.rate = 1.05
    utter.pitch = 1.0
    window.speechSynthesis.speak(utter)
  } catch {
    // Ignore speech synthesis failures in restricted browsers
  }
}
