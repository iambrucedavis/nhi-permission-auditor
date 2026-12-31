# GLASSBOX // AI Agent & Machine Access Auditor

> **Live Production App:** [glassbox.iambrucedavis.com](https://glassbox.iambrucedavis.com) · **Vercel Deployment:** [glassbox-nhi.vercel.app](https://glassbox-nhi.vercel.app)  
> **Author & Portfolio:** [Bruce Eric Davis](https://iambrucedavis.com) · [github.com/iambrucedavis](https://github.com/iambrucedavis) · **Release:** `v2.4.0`

**GLASSBOX** is an enterprise Governance, Risk & Compliance (GRC) and IAM/PAM workbench for auditing **Non-Human Identities (NHIs)**, autonomous AI agents, and **Model Context Protocol (MCP)** servers. It surfaces what machine identities can really touch across **Microsoft Entra ID**, **Active Directory**, **CyberArk PAM**, **Google Cloud IAM**, and **Oracle OCI**—then generates production-accurate least-privilege remediations in seconds.

Engineered with **Next.js 16**, **React 19**, **Three.js**, **Zod v4**, and **Tailwind CSS v4** in a **Nordic Light** / **Titanium Dark** Swiss hardware-manual interface powered by a **Zero-API Offline-Ready Deterministic Policy Engine**.

[Why GLASSBOX](#why-glassbox) · [60-Second Walkthrough](#60-second-recruiter-walkthrough) · [Enterprise Scenarios](#enterprise-scenarios--hardening-controls) · [Dual-Audience Lens](#dual-audience-lens) · [Three.js 3D Suite](#threejs-3d-suite) · [Security Architecture](#security-architecture) · [Local Quickstart](#local-zero-api-quickstart)

---

## Why GLASSBOX?

AI agents and service principals routinely outnumber human staff while inheriting standing Tier-0 privileges, 24-month static client secrets, orphaned team ownership, and unverified external egress paths. Traditional IAM dashboards dump flat permission tables that neither executives nor security architects can act on quickly.

GLASSBOX bridges the gap between **boardroom risk storytelling** and **production IAM engineering**:

- **Zero-API Deterministic Policy Engine:** Evaluates all enterprise presets and custom JSON/MCP manifests offline with zero API keys required (`src/lib/demo-auditor.ts`), with optional Google Gemini live structured-output escalation when configured.
- **Quantitative Risk Scoring (1–100) & 140ms Kill Switch:** Breaks exposure into four scored dimensions (Data Access Scope, Egress & Tool Execution, NHI Credential Hygiene, and Oversight Controls), tracks 30-day unused entitlement bloat, and simulates an instant 140ms Emergency Kill Switch.
- **Multi-Hop Toxic Combination Detection:** Flags full attack chains (untrusted inbound mail/tickets/PRs → privileged Entra/AD/CyberArk/Oracle grants → external exfiltration or Tier-0 takeover) mapped directly to **OWASP LLM Top 10 (2025)**, **MITRE ATLAS**, **NIST AI RMF 1.0**, **ISO/IEC 42001**, and **SOC 2 (CC6.1 / CC6.3)**.
- **Production-Accurate Stack Remediation:** Avoids common IAM/PAM pitfalls (such as the Microsoft 365 Exchange RBAC vs. Graph `Mail.Read` union trap and unsafe secret-before-FIC cutover order) and outputs copy-ready PowerShell, Terraform, Conjur YAML, Oracle SQL, OPA Rego, and MCP Guardrail policies.

---

## 60-Second Recruiter Walkthrough

1. **Launch `▶ Recruiter Tour (60s)`** from the top utility bar for a zero-jargon 5-step guided spotlight walkthrough of the entire platform.
2. **Toggle `Plain English ↔ Security Spec`** to see the exact same audit translate seamlessly between executive blast-radius language and raw IAM/PAM/MCP specifications.
3. **Click `Simulate Lockdown` or `Guided Fix`** to compare standing over-privileged grants against the downscoped target state across the risk gauge, entitlement bars, and all three interactive 3D WebGL scenes.
4. **Open `>_ CLI` (`⌘K`)** to execute deterministic audit commands (`status`, `audit`, `lockdown`, `kill`, `export`) or jump across workspace modules.
5. **Inspect `Admin & Logs`** to adjust live policy thresholds (Max Credential TTL, Zombie Inactivity Window, Dual-Control HITL), switch console RBAC personas (*IAM Security Admin*, *External Auditor Read-Only*, *Executive Sponsor*), test 5 IdP/PAM/SIEM connectors, and export tamper-evident OCSF JSONL logs.

---

## Enterprise Scenarios & Hardening Controls

| Preset Profile | Stack | Key Risks Flagged | Target Least-Privilege Hardening |
| :--- | :--- | :--- | :--- |
| **Hybrid Finance Copilot** (`spn-fin-copilot-prod`) | Microsoft Entra ID + Active Directory | Tenant-wide `Mail.ReadWrite`, `Mail.Send`, `Files.ReadWrite.All`, 24-month static client secret (`1,051,200m TTL`), orphaned owner, unverified webhook egress | Revokes tenant-wide Graph `Mail.Read` (`graphApplicationPermissions: []`) to avoid the M365 RBAC union trap; provisions OIDC Federated Identity Credentials **before** removing static secrets |
| **CI/CD Deployment Agent** (`svc_deploy_win04$`) | CyberArk PAM + Windows Server / AD | Standing `PAM-Prod-DomainAdmins` vault access, static CyberArk API key, unconstrained Kerberos delegation, `SeDebugPrivilege` | Migrates to CyberArk Conjur `authn-jwt` (15m ephemeral token), single-safe scoping, and host-pinned Windows gMSA (`New-ADServiceAccount`) |
| **Autonomous ERP Analyst** (`sa-erp-rag-agent@prod.iam`) | Google Cloud IAM + Oracle OCI | Primitive `roles/editor`, static GCP SA key & broad Oracle `READ_WRITE` wallet, missing row-level scoping | Replaces primitive roles with custom `erpDataViewer` IAM role, Workload Identity Federation, VPC-SC, and Oracle VPD (`DBMS_RLS.ADD_POLICY`) |
| **IT Helpdesk Triage MCP** (`mcp-servicedesk-bot`) | Entra ID + AD MCP (`2025-03-26`) | Unauthenticated SSE transport (`0.0.0.0`), `Directory.ReadWrite.All`, missing HITL on password resets, unpinned tool schemas | Upgrades to `streamable-http` with OAuth 2.1 / PKCE / RFC 8707, Entra Administrative Units excluding Tier-0 admins, SHA-256 tool schema pinning, and `mcp-gateway-opa` (treating tool annotations as untrusted hints) |
| **Custom JSON / MCP Sandbox** | Any NHI or MCP manifest | Real-time heuristic analysis of pasted or template JSON payloads | Generates tailored risk breakdown, NHI lifecycle flags, OPA Rego (`package glassbox.nhi.guardrails`), and downscoped JSON manifest |

---

## Dual-Audience Lens

A single top-bar toggle switches the workbench between two synchronized perspectives of the live audit model:

| Lens | Built For | What Adapts |
| :--- | :--- | :--- |
| **Plain English** | Executives, GRC leaders, product & business owners | Translates service principal IDs into everyday labels, plain-language blast-radius narratives, and business risk categories (*Data Theft Risk*, *Full Domain Takeover*, *Missing Oversight*). |
| **Security Spec** | IAM architects, AppSec, platform & cloud engineers | Surfaces exact principal IDs, raw Graph/IAM/PAM/MCP scopes, OWASP LLM Top 10 / MITRE ATLAS / NIST AI RMF control tags, custom JSON manifest editing, and copy-ready PowerShell, SQL, YAML, OPA Rego, and MCP Guardrail exports. |

---

## Three.js 3D Suite

GLASSBOX ships three interactive WebGL engineering figures built with Three.js (`three`). Every scene supports drag-to-orbit inspection, live Nordic Light / Titanium Dark material transitions, depth-sorted labels, `prefers-reduced-motion` support, and graceful WebGL fallbacks:

1. **`FIG 1 · AccessTopology3D.tsx` — Access Topology & X-RAY:** Central AI Agent hub connected to four target infrastructure planes with X-RAY inspection, animated red exfiltration packets, a 3-step prompt-injection replay, and an orbiting perimeter ring that locks to Signal Green under lockdown or 140ms Kill Switch.
2. **`FIG 3 · ContainmentChamber3D.tsx` — Containment Chamber:** Dual-state concentric extruded shield vault around the identity core—retracted in red/amber when over-scoped and smoothly interlocked in Signal Green when remediated.
3. **`FIG 4 · SafetyDimensions3D.tsx` — Containment Core 3D:** Four architectural pillars inside wireframe target cages scaling heights and telemetry states in real time against each safety dimension score.

---

## Security Architecture

- **Hardened Audit Endpoint (`src/app/api/audit/route.ts`):** Enforces `Content-Type: application/json` (`415`), per-IP sliding-window rate limiting (`20 req/min`, `429` with `Retry-After`), 64 KB manifest size caps, strict **Zod v4** request/response schema validation, and escaped `<untrusted_manifest>` XML delimiting to defend against prompt injection when Live AI Mode is enabled.
- **HTTP Security Headers (`next.config.ts`):** Ships `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: DENY`, and restrictive `Permissions-Policy` on all routes.
- **Zero-Secret Client Posture:** `.env.local` is gitignored (`.env*` in `.gitignore`), no API keys are bundled client-side, and the deterministic engine guarantees full functionality in air-gapped or zero-API deployments.
- **Multi-Format Exports:** Copy downscoped IAM/MCP JSON, OPA Rego, or MCP Guardrail policies; download remediation scripts (`.ps1` / `.yaml` / `.sql` / `.json`); print a one-page **Swiss-Grid Executive Brief**; export a complete **Markdown GRC Audit Memo (`glassbox-audit-*.md`)**; or download OCSF SIEM logs (`.jsonl`).

---

## Local Zero-API Quickstart

### Prerequisites

- **Node.js 20+** and **npm**

### 1. Clone and install

```bash
git clone https://github.com/iambrucedavis/nhi-permission-auditor.git
cd nhi-permission-auditor
npm install
```

### 2. Run locally (zero API keys required)

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). With `GOOGLE_GENERATIVE_AI_API_KEY` unset, `/api/audit` automatically operates via the deterministic policy engine (`deterministic-policy-engine-v1`).

### 3. Run verification suite

```bash
npm test
npx tsc --noEmit
npm run lint
npm run build
```

---

## Live AI Mode (Optional)

To enable optional live structured-output audits with Google Gemini via Vercel AI SDK (`ai` v7 + `@ai-sdk/google`), copy `.env.example` to `.env.local`:

```bash
cp .env.example .env.local
```

```env
GOOGLE_GENERATIVE_AI_API_KEY=your_api_key_here
GOOGLE_MODEL=gemini-2.5-flash
```

Restart `npm run dev` and toggle **Live AI** in the header. If a live request fails or no key is present, `/api/audit` falls back cleanly to the deterministic engine.

---

## Tech Stack

- **Framework:** Next.js 16 (App Router, Turbopack), React 19, TypeScript
- **3D & Styling:** Three.js (`three`), Tailwind CSS v4, Lucide Icons, `Space Grotesk` · `DM Sans` · `Atkinson Hyperlegible Next` · `Geist Mono`
- **AI & Runtime Contracts:** Vercel AI SDK (`ai` v7), `@ai-sdk/google`, Zod v4
- **Testing:** Node built-in test runner (`node --test`)

---

## Author

**Bruce Eric Davis** — IAM, PAM & AI Governance Architect  
Portfolio: [iambrucedavis.com](https://iambrucedavis.com) · GitHub: [github.com/iambrucedavis](https://github.com/iambrucedavis) · Live App: [glassbox.iambrucedavis.com](https://glassbox.iambrucedavis.com)
