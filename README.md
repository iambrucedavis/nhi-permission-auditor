# SENTINEL // NHI Permission Auditor

**SENTINEL** is a Governance, Risk & Compliance (GRC) and IAM workbench for auditing Non-Human Identities (NHIs) and AI agent configurations. It inspects Microsoft Entra ID Service Principals, GCP service accounts, Model Context Protocol (MCP) server manifests, and custom JSON policies to surface least-privilege gaps, credential hygiene risks, and multi-hop prompt-injection paths.

Built with Next.js 16, React 19, Three.js, and Tailwind CSS v4 in a **Nordic Light** / **Titanium Dark** hardware-manual interface.

[Features](#features) · [Dual-Audience Lens](#dual-audience-lens) · [Three.js 3D Suite](#threejs-3d-suite) · [Local Demo Mode Setup](#local-demo-mode-setup) · [Live AI Mode (Optional)](#live-ai-mode-optional)

---

## Features

- **Quantitative Risk Scoring (1–100):** Scores each manifest across data access scope, egress and tool execution, NHI credential hygiene, and oversight controls, alongside 30-day unused entitlement telemetry.
- **NHI Lifecycle Hygiene Tracking:** Audits `owner_team`, `credential_type`, `token_ttl_minutes`, and `human_in_the_loop` alongside effective permissions so orphaned identities and long-lived static secrets are flagged automatically.
- **Toxic Combination & Framework Traceability:** Maps multi-hop exposure chains (untrusted input → sensitive read → external egress or destructive tool call) to **OWASP LLM Top 10 (2025)**, **MITRE ATLAS**, **NIST AI RMF 1.0**, **ISO/IEC 42001**, and **SOC 2 (CC6.1 / CC6.3)**.
- **Interactive Lockdown Simulator:** Toggle **Preview Safe Lockdown** / **Simulate Lockdown** to compare standing grants against the downscoped target state across the risk gauge, entitlement bars, and all three 3D scenes.
- **Production-Accurate Enterprise Presets & Custom JSON Editor:** Includes live syntax validation for pasted manifests plus three real-world baselines:
  - **Entra ID Service Principal (`entra-mail-webhook-sp`):** Flags tenant-wide `Mail.ReadWrite`, `Mail.Send`, `Files.ReadWrite.All`, 730-day static secrets (`1,051,200m TTL`), and unverified webhook egress. Avoids the M365 RBAC union trap by revoking tenant-wide `Mail.Read` (`graphApplicationPermissions: []`) and provisioning Federated Identity Credentials before removing static secrets.
  - **GCP RAG Service Account (`rag-readonly-sa`):** Demonstrates a least-privilege baseline using Workload Identity Federation with repository attribute pinning (`assertion.repository`), CEL prefix IAM (`roles/storage.objectViewer`), VPC Service Controls, and proportional oversight (`hitl_policy: "write_gated_no_mutating_tools"`).
  - **MCP Server Manifest (`mcp-ops-copilot-manifest`):** Targets MCP `2025-03-26`, flagging unauthenticated standalone SSE, `execute_shell`, wildcard filesystem writes, production DDL SQL, and exposed env secrets. Hardens to `streamable-http` with OAuth 2.1 / PKCE / RFC 8707, SHA-256 tool schema pinning, and gateway policy enforcement (`mcp-gateway-opa`), treating `readOnlyHint` and `destructiveHint` as untrusted client hints.
- **Multi-Target Remediation & Export:** Copy downscoped **IAM / MCP JSON**, **OPA Rego**, or **MCP Guardrail** policies, download remediation scripts (`.ps1` / `.json`), or export a complete **Markdown GRC Audit Report (`.md`)**.
- **Hardened Audit API (`src/app/api/audit/route.ts`):** Enforces `Content-Type: application/json` (`415`), per-IP sliding-window rate limiting (`20 req/min`, `429` with `Retry-After`), 64 KB payload caps, escaped `<untrusted_manifest>` XML prompt-injection delimiting, strict **Zod v4** schema validation, and baseline HTTP security headers in `next.config.ts`.

---

## Dual-Audience Lens

A header toggle switches the entire workbench between two views of the exact same audit data so executives, auditors, and engineers can review findings together without losing fidelity:

| Lens | Built For | What Changes |
| :--- | :--- | :--- |
| **Plain English Guide** | Executives, GRC leaders, product & business owners | Translates technical profiles into everyday names (*Email Helper Bot*, *Coding Helper Bot*, *Company Handbook Bot*), plain-language blast-radius stories, and business risk labels (such as *Data Theft Risk* or *Missing Oversight*). |
| **Security Engineer Spec** | IAM architects, AppSec, platform & cloud engineers | Displays exact service principal IDs, raw Graph/IAM/MCP scopes, OWASP LLM Top 10 / MITRE ATLAS / NIST AI RMF control tags, custom JSON manifest editing, and copy-ready PowerShell, JSON, OPA Rego, and MCP Guardrail policies. |

---

## Three.js 3D Suite

SENTINEL includes three interactive WebGL scenes built with Three.js (`three`). Every scene supports drag-to-orbit inspection, live **Nordic Light** / **Titanium Dark** material updates, depth-sorted callout labels, `prefers-reduced-motion` handling, and graceful WebGL fallbacks:

1. **`FIG 1 · AccessTopology3D.tsx` — Access Topology**
   Renders the central AI Agent hub linked to four target system planes with animated red exfiltration packets, a multi-hop toxic attack-chain pulse, and an orbiting perimeter ring that shifts to Signal Green under lockdown simulation.
2. **`FIG 3 · ContainmentChamber3D.tsx` — Containment Chamber**
   Renders a dual-state concentric extruded shield vault around the identity core. When permissions are over-scoped, the outer and inner shield arcs retract open in red and amber; activating the Lockdown Simulator smoothly interlocks the vault in Signal Green.
3. **`FIG 4 · SafetyDimensions3D.tsx` — Containment Core 3D**
   Plots four symmetrical architectural pillars inside wireframe target cages, scaling pillar heights and status colors in real time to reflect each safety dimension score.

---

## Local Demo Mode Setup

Demo Mode runs locally with **zero API keys or external services**. It uses a deterministic policy engine (`src/lib/demo-auditor.ts`) so all three enterprise presets, custom JSON heuristic scans, the Three.js 3D suite, lockdown simulations, and policy/report exports work immediately.

### Prerequisites

- **Node.js 20+** and **npm**

### 1. Clone and install

```bash
git clone https://github.com/iambrucedavis/nhi-permission-auditor.git
cd nhi-permission-auditor
npm install
```

### 2. Start the development server

```bash
npm run dev
```

Open `http://localhost:3000` in your browser. When `GOOGLE_GENERATIVE_AI_API_KEY` is unset, `/api/audit` automatically defaults to **Demo Mode**.

### 3. Run tests and verification checks

```bash
npm test
npx tsc --noEmit
npm run lint
npm run build
```

---

## Live AI Mode (Optional)

To run live structured-output audits with Google Gemini via Vercel AI SDK (`ai` v7 + `@ai-sdk/google`), create `.env.local` from `.env.example`:

```bash
cp .env.example .env.local
```

```env
GOOGLE_GENERATIVE_AI_API_KEY=your_api_key_here
GOOGLE_MODEL=gemini-2.5-flash
```

Restart `npm run dev` and toggle **Live AI** in the header. If a live request fails or the key is removed, the API falls back cleanly to Demo Mode.

---

## Tech Stack

- **Framework:** Next.js 16 (App Router, Turbopack), React 19, TypeScript
- **3D & Styling:** Three.js (`three`), Tailwind CSS v4, Lucide Icons, `Space Grotesk` · `DM Sans` · `Atkinson Hyperlegible Next` · `Geist Mono`
- **AI & Schema Validation:** Vercel AI SDK (`ai` v7), `@ai-sdk/google`, Zod v4
- **Testing:** Node built-in test runner (`node --test`)

---

## Author

**Bruce Davis** — IAM & Cybersecurity Specialist | GRC & AI Governance Builder  
[github.com/iambrucedavis](https://github.com/iambrucedavis)
