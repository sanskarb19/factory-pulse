<div align="center">

# FactoryPulse

**One causal shop-floor platform connecting machine health, LOTO safety interlocks, and skill-based workforce reallocation in real time.**

[![React 19](https://img.shields.io/badge/React-19-149eca?style=flat-square&logo=react&logoColor=white)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-6.0-3178c6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-8-646cff?style=flat-square&logo=vite&logoColor=white)](https://vite.dev/)
[![Supabase](https://img.shields.io/badge/Supabase-Postgres%20%2B%20Realtime-3ecf8e?style=flat-square&logo=supabase&logoColor=white)](https://supabase.com/)
[![shadcn/ui](https://img.shields.io/badge/UI-shadcn%2Fui-000000?style=flat-square)](https://ui.shadcn.com/)

<p align="center">
  <a href="https://factory-pulse-eight.vercel.app/
<img width="449" height="53" alt="image" src="https://github.com/user-attachments/assets/a04b5d69-6ff9-4e34-bd3a-b73f3d16f15f" />
">
    <img src="https://img.shields.io/badge/🚀_LIVE_DEMO-Visit_FactoryPulse-16a34a?style=for-the-badge" />
  </a>
  &nbsp;
  <a href="[https://YOUR-VIDEO-LINK](https://youtu.be/3tulFmL9OPE
)<img width="426" height="62" alt="image" src="https://github.com/user-attachments/assets/61649518-71b2-49cf-be19-a04f7ecd00d9" />
">
    <img src="https://img.shields.io/badge/▶_PROTOTYPE_VIDEO-Watch_Demo-dc2626?style=for-the-badge" />
  </a>
</p>

[Why FactoryPulse](#why-factorypulse) · [How It Works](#how-it-works) · [Reallocation Engine](#safety-gated-reallocation-engine) · [Benchmarks](#measured-benchmarks) · [Quick Start](#quick-start) · [Deploy](#deploy-to-vercel)

<br />

<img src="docs/screenshots/command-digital-twin.png" alt="FactoryPulse Command Center and 2D Floor Digital Twin" width="100%" />

</div>

---

## Why FactoryPulse

Factories rarely suffer from a lack of software—they suffer from **disconnected silos**:

- Attendance sits in a biometric punch log.
- Breakdowns sit in a CMMS ticket or WhatsApp group.
- Lockout/Tagout (LOTO) tags sit on paper clipboards.
- Production targets sit in spreadsheets.

When **Machine `M003`** stops mid-shift, maintenance gets notified—but the skilled operator standing next to it sits idle while an under-target machine in Bay B waits for an operator.

**FactoryPulse replaces siloed dashboards with a single causal loop.** One breakdown or hazard event atomically updates the 2D floor Digital Twin, locks out unsafe equipment, creates the repair work order, ranks safe backup machines for the displaced operator, and pushes the approved move straight to the shop-floor kiosk.

---

## How It Works

```mermaid
flowchart LR
    A["Shared Kiosk (bcrypt PIN / RFID) or IoT Spike"] -->|fp_report_machine_fault| B["ACID PostgreSQL RPC"]
    B --> C["Machine -> ISSUE_REPORTED / SAFETY_LOCK"]
    B --> D["Maintenance Ticket & LOTO Interlock"]
    B --> E["Displace Active Worker -> Scorer (0-99%)"]
    E -->|1-Click Supervisor Approval| F["Atomic Reassignment + Target Machine RUNNING"]
    F -->|Supabase Realtime| G["Live 6-Q Strip, Digital Twin & Kiosk Update"]
```

### Answering the 6 Core Factory Questions Live

| # | Management Question | Powered By |
| :-: | :--- | :--- |
| **1** | **Who is working?** | Kiosk `bcrypt` PIN & RFID check-ins (`employees`, `attendance_logs`) |
| **2** | **Which machine is running?** | Live 2D Bay A/B/C Digital Twin (`machines.status`) |
| **3** | **What is being produced?** | Active shift work orders & SKU assignments per machine |
| **4** | **How much has been produced?** | Real-time actual vs. target unit progress bars & Recharts analytics |
| **5** | **Is there a safety issue?** | Open hazard incidents & hard LOTO locks (`loto_locked`) |
| **6** | **Which machine needs maintenance?** | Reactive breakdown queue + runtime-hour Preventive Maintenance alerts |

---

## Interface Tour

<details open>
<summary><b>Shared Worker Kiosk (Zero Smartphone Required) &amp; Shift Analytics</b></summary>
<br />

<table>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/screenshots/worker-kiosk.png" alt="Shared Worker Kiosk" />
      <p align="center"><sub><b>Shared Kiosk</b> — Employee ID + <code>pgcrypto</code> bcrypt PIN (5-attempt lockout) or RFID tap, active station status, and 1-tap Breakdown / LOTO reporting.</sub></p>
    </td>
    <td width="50%" valign="top">
      <img src="docs/screenshots/analytics-handoff.png" alt="Analytics and Shift Handoff" />
      <p align="center"><sub><b>Analytics &amp; Shift Handoff</b> — Live Recharts target-vs-actual output, health vs. downtime minutes, and one-click copyable Shift Handoff Brief.</sub></p>
    </td>
  </tr>
</table>

</details>

---

## Safety-Gated Reallocation Engine

When a fault or LOTO lock displaces an operator, `fp_generate_reallocation` filters and ranks operational backup machines in two stages:

1. **Hard Safety Gate (Non-Negotiable)**  
   Rejects any candidate where `loto_locked = true`, `employee.safety_clearance_ok = false`, or the worker lacks required safety certifications (`SK-LOTO` Level 2, `SK-HV` High-Voltage Lockout).

2. **Weighted Ranking Formula**

```text
Score = min(99, 45·Skill + 25·Readiness + 20·Deficit + 10·Bay)
```

| Term | Weight | Definition |
| :--- | :---: | :--- |
| `Skill` | **45** | Fraction of required machine ops skills satisfied (`SK-CNC`, `SK-PRESS`, `SK-ROBOT`, `SK-PACK`) |
| `Readiness` | **25** | `1.0` if `IDLE` & unstaffed, `0.72` if `RUNNING` & unstaffed, `0.24` if already staffed |
| `Deficit` | **20** | `(shift_target_units - shift_actual_units) / shift_target_units` — prioritizes behind-target lines |
| `Bay` | **10** | `1.0` for same department/bay, `0.4` for cross-bay transfer |

> **Why capped at 99%?** Never 100% autonomous—a human supervisor must review and click **Approve & Reassign** before any assignment commits.

---

## Live vs. Simulated Scope

| Layer | Live (Persisted in Supabase) | Simulated (Prototype Scope) |
| :--- | :--- | :--- |
| **Database & Auth** | 17 PostgreSQL tables, Row-Level Security, `pgcrypto` `bcrypt` PINs + 5-attempt lockout, `audit_logs` | — |
| **Business Logic** | ACID PL/pgSQL RPCs (`fp_report_machine_fault`, `fp_approve_reallocation`, LOTO interlocks) | — |
| **Realtime Sync** | Supabase Realtime WebSockets across all operational tables | — |
| **Shop-Floor Signals** | — | Sensor drift (`temp_c`, `vibration_mm_s`, `rpm`), `2 min/tick` production ticks, 1-tap RFID UID presets |

---

## Measured Benchmarks

Evaluated directly against the live Supabase `ap-south-1` instance:

| Benchmark | Conditions | Measured Result |
| :--- | :--- | :--- |
| **Fault → Reallocation RPC Round-Trip** | `n = 20` runs of `fp_report_machine_fault('M003')`, local client → `ap-south-1` | **186.4 ms avg** (`109.0 ms` median · `78.1–678.2 ms` min–max · `643.9 ms` p95) + configured `180 ms` UI debounce |
| **Operator Idle Time (Simulated)** | 3 fault scenarios (`M003/E102`, `M004/E104`, `M006/E105`), 10-tick (`20 min`) window, `1 tick = 2 min` | **10 min → 2 min (-80%)** modeling 10-min manual phone/Excel lookup vs. 2-min 1-click supervisor approval (**+8 units recovered / 20 min**) |

---

## Quick Start

### Prerequisites

- Node.js `20+` (`npm`)
- A Supabase project (schema & RPCs already provisioned in `ap-south-1` for this prototype)

### Run Locally

```bash
git clone https://github.com/<your-username>/factory-pulse.git
cd factory-pulse

npm install
cp .env.example .env
# Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env

npm run dev
```

Open `http://localhost:5173/`.

<details>
<summary><b>Demo Credentials &amp; 30-Second Walkthrough</b></summary>

- **Kiosk Employee IDs**: `E101` – `E112` · **Default PIN**: `1234` (try `E102 · Meera Nair` on `M003`)
- **30-Second Flow**:
  1. Click **Simulate M003 Fault** on the Digital Twin (`M003` trips to `Fault Reported`, `E102` is displaced, `85% match` card recommends `M005`).
  2. Click **Approve & Reassign** (`M005` starts `RUNNING`, `Meera Nair` transfers atomically).
  3. Switch to **Worker Kiosk**, check in `E102 / 1234`, and inspect her live station.
  4. Click **Trigger Bay B1 LOTO** to see LOTO-enforced assignment blocking, then clear it in **Maintenance & Safety LOTO**.
  5. Click **Reset Demo** in the header to restore the Shift-A baseline.

</details>

### Verification Scripts

```bash
npm run typecheck   # TypeScript strict check
npm run build       # Production bundle -> dist/
npm run lint        # ESLint check
```

---

## Project Structure

```text
src/
├── components/
│   ├── factory/
│   │   ├── SixQuestionsStrip.tsx      # Live 6-question management telemetry bar
│   │   ├── FloorDigitalTwin.tsx       # Bay A/B/C 2D machine grid & inspector modal
│   │   ├── CausalActionRail.tsx       # Reallocation approvals, 5 alert streams, audit log
│   │   ├── WorkerKioskView.tsx        # Shared PIN (bcrypt) / RFID kiosk & reporting
│   │   ├── MaintenanceSafetyView.tsx  # Repair pipeline, PM scheduling & LOTO clearance
│   │   ├── WorkforceSetupView.tsx     # Roster, skill/safety matrix & entity setup
│   │   └── AnalyticsHandoffView.tsx   # Recharts analytics, shift brief & ERP comparison
│   └── ui/                            # shadcn/ui (@base-ui/react) primitives
├── hooks/
│   └── useFactoryData.ts              # Supabase state loader, Realtime pub/sub & RPC actions
├── lib/
│   ├── supabase.ts                    # Supabase client initialization
│   └── factory-ui.ts                  # Semantic industrial status badges & Web Speech alerts
└── types/
    └── factory.ts                     # Domain TypeScript interfaces
```

---

## Deploy to Vercel

No separate Render or Express server is required—Supabase hosts PostgreSQL, `bcrypt` Kiosk RPCs, and Realtime directly.

1. Push this repository to GitHub (`.env` is gitignored; `.env.example` is tracked).
2. Import the repository in **Vercel** (`Framework Preset: Vite`, `Build Command: npm run build`, `Output Directory: dist`).
3. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in Vercel Environment Variables and deploy.
