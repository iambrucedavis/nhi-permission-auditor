# NHI & AI Agent Permission Auditor

A Governance, Risk & Compliance (GRC) portfolio application that audits **Non-Human Identities (NHIs)**, cloud service accounts, and **Model Context Protocol (MCP)** agent manifests against Least-Privilege principles.

Paste any identity manifest—or inspect one of three built-in real-world profiles—to get a weighted **Risk Score (1–100)**, **toxic permission combination warnings**, **OWASP LLM Top 10 (2025)** and **NIST AI RMF 1.0** control mappings, and a copy-ready **downscoped PowerShell or JSON remediation snippet**. Works out of the box in **Demo Mode** without an API key, or connects to **Google Gemini** via structured Zod outputs when configured.

> **Portfolio Note:** All mock identities, tenant IDs, endpoints, and credentials are synthetic. Pasted manifests are evaluated on demand and are not stored.

---

## Why This Matters

Modern AI systems don't just process prompts—they act through **service principals, API keys, service accounts, and MCP tools**. When an autonomous agent or workflow combines broad read/write access with untrusted input (emails, PRs, web pages) or external egress, **indirect prompt injection** and **credential sprawl** turn routine integrations into high-impact security gaps.

This app demonstrates how automated static policy review bridges **cloud IAM engineering** and **AI governance frameworks** into actionable, reviewable remediation.

---

## Key Features

- **Three Realistic Built-In Profiles + Custom JSON**
  - **Executive Triage Agent SP (Entra ID)**: Over-privileged Service Principal with tenant-wide `Mail.Read`, `Mail.ReadWrite`, `Mail.Send`, `Files.ReadWrite.All`, `Directory.Read.All`, two 730-day static client secrets, no Exchange RBAC scope, and an unverified external webhook relay.
  - **KB Retriever RAG Account (GCP IAM)**: Well-scoped read-only baseline using Workload Identity Federation, conditional `published/` object-prefix IAM, VPC Service Controls egress limits, and SIEM audit logging.
  - **Ops Copilot MCP Server (MCP Manifest)**: Risky Model Context Protocol manifest exposing unauthenticated HTTP SSE, `execute_shell`, `fs_write_file` (`/**`), production DDL/DML SQL, `github_merge_pr`, `env_read_secrets`, wildcard `fetch_url`, and `approvalRequired: false`.
  - **Custom JSON Editor**: Paste and validate any Entra ID, AWS/GCP IAM, or MCP tool configuration with inline syntax checking, JSON formatting, and `Ctrl/Cmd + Enter` execution.
- **Structured AI Evaluation (`ai` v7 + `@ai-sdk/google` + `zod` v4)**
  - Uses `generateText` with `Output.object({ schema: auditResultSchema })` to enforce strongly typed JSON responses from Gemini (`gemini-2.5-flash` by default, configurable via `GOOGLE_MODEL`).
- **Deterministic Demo Mode Fallback**
  - Runs immediately with zero API keys configured.
  - Uses curated, GRC-accurate evaluations for the three built-in profiles and a dynamic heuristic policy scanner for custom pasted JSON.
  - Automatically falls back transparently (with a clear notice banner) if a live Gemini request fails.
- **Actionable Remediation & UX**
  - Interactive 1–100 SVG risk gauge with 4-dimension score breakdown bars.
  - Filterable control mapping table (`All` / `OWASP LLM Top 10` / `NIST AI RMF`).
  - Before/after permission diff chips, ordered hardening steps, one-click accessible **Copy Script**, and `.ps1` / `.json` download.
  - Dark-mode security-console UI designed for keyboard navigation and screen readers.

---

## Architecture Overview

```mermaid
flowchart LR
    U["User / Recruiter Browser"] --> UI["AuditorDashboard (Client Component)"]
    UI -->|"Select mock profile or paste JSON"| M["mock-identities.ts + Custom Editor"]
    UI -->|"GET /api/audit (status)"| API["Next.js App Router API (/api/audit)"]
    UI -->|"POST /api/audit { manifest, identityId, forceDemo }"| API
    API --> V["Zod v4 Validation (auditRequestSchema)"]
    V -->|"GOOGLE_GENERATIVE_AI_API_KEY set & live mode"| AI["Gemini via @ai-sdk/google + Output.object"]
    V -->|"No key / Demo Mode / Live fallback"| DEMO["Deterministic Policy Engine (demo-auditor.ts)"]
    AI --> S["Typed AuditResult (auditResultSchema)"]
    DEMO --> S
    S --> UI
    UI --> OUT["Risk Gauge · Toxic Warnings · Control Mappings · PowerShell / JSON Remediation"]
```

### Project Structure

```text
├── .env.example                       # Optional Gemini API key & model config
├── src/
│   ├── app/
│   │   ├── api/audit/route.ts         # GET status & POST structured audit endpoint
│   │   ├── globals.css                # Dark-mode tokens, grid canvas & accessible scrollbars
│   │   ├── layout.tsx                 # Root layout, Geist fonts & metadata
│   │   └── page.tsx                   # Server entry passing initial config state
│   ├── components/
│   │   ├── AuditorDashboard.tsx       # Main workspace, editor, tabs & remediation view
│   │   ├── CopyButton.tsx             # Accessible copy button with live-region feedback
│   │   └── RiskGauge.tsx              # 1–100 SVG arc gauge with risk severity badge
│   ├── data/
│   │   └── mock-identities.ts         # 3 synthetic NHI/agent configs + custom template
│   └── lib/
│       ├── audit-schema.ts            # Shared Zod v4 request/response schemas & types
│       └── demo-auditor.ts            # Built-in evaluations + custom JSON heuristic scanner
└── package.json
```

---

## GRC Frameworks Covered

### 1. OWASP LLM Top 10 (2025)

| Control ID | Control Name | What the Auditor Checks |
| --- | --- | --- |
| `LLM01:2025` | Prompt Injection | Untrusted inbound content (emails, PRs, external URLs) reaching high-privilege tools |
| `LLM02:2025` | Sensitive Information Disclosure | Broad mail/file access, exposed env secrets, and unverified outbound webhooks |
| `LLM06:2025` | Excessive Agency | Write/send/delete/shell/DDL capabilities beyond the identity's stated job or without human approval |
| `LLM08:2025` | Vector and Embedding Weaknesses | Read-only RAG scoping, namespace isolation, and document trust-boundary tagging |
| `LLM10:2025` | Unbounded Consumption | Missing rate limits, sandbox isolation, and resource guardrails on agent tool loops |

### 2. NIST AI RMF 1.0

| Control ID | Control Name | What the Auditor Checks |
| --- | --- | --- |
| `GOVERN 1.7` | Lifecycle & Credential Accountability | Assigned technical owner, review cadence, break-glass consent, and credential lifetime/rotation |
| `MAP 3.5` | Human Oversight & Approval Boundaries | `approvalRequired`, `humanInTheLoopTools`, and confirmation gates on state-changing actions |
| `MANAGE 2.2` | Sustain Least-Privilege Constraints | Scoped RBAC/IAM conditions, VPC-SC boundaries, and Workload Identity Federation |
| `MANAGE 3.1` | Third-Party & Integration Risk Monitoring | External webhook HMAC validation, egress host allowlisting, and SSRF/metadata-IP blocking |
| `MANAGE 4.1` | Post-Deployment Monitoring | Audit logging (`MailItemsAccessed`, Data Access logs), SIEM forwarding, and anomaly alerts |

### 3. Microsoft Entra ID Least Privilege & Exchange RBAC

- Flags tenant-wide Graph application permissions (`Mail.ReadWrite`, `Mail.Send`, `Files.ReadWrite.All`, `User.Read.All`, `Directory.Read.All`).
- Recommends replacing tenant-wide consent with **Exchange Online RBAC for Applications** (`New-ManagementScope` + `New-ManagementRoleAssignment`) scoped strictly to target mailboxes.
- Checks for long-lived static client secrets vs **Workload Identity Federation (OIDC)** / Managed Identity.
- Flags missing **Conditional Access for Workload Identities**, missing ownership (`owner: null`), and disabled `MailItemsAccessed` alerts.
- Generates copy-ready **Microsoft.Graph / ExchangeOnlineManagement PowerShell** remediation commands.

---

## Tech Stack

- **Framework**: Next.js 16 (App Router, Turbopack, TypeScript)
- **Styling**: Tailwind CSS v4 (dark-mode obsidian console palette, Geist Sans & Geist Mono)
- **AI & Validation**: Vercel AI SDK (`ai` v7), `@ai-sdk/google` (Gemini), `zod` v4
- **Icons**: `lucide-react`

---

## Local Setup

### Prerequisites

- Node.js 20+ (tested on Node 25)
- npm 10+

### 1. Clone & install

```bash
git clone https://github.com/iambrucedavis/nhi-permission-auditor.git
cd nhi-permission-auditor
npm install
```

### 2. Optional: enable live Gemini audits

The app runs immediately in **Demo Mode** without an API key. To enable live Gemini structured-output audits, copy `.env.example` to `.env.local` and add a Google AI Studio key:

```bash
cp .env.example .env.local
```

```env
GOOGLE_GENERATIVE_AI_API_KEY=your_key_here
# Optional: override the default model
GOOGLE_MODEL=gemini-2.5-flash
```

When configured, a **Live Gemini / Demo Mode** toggle appears in the app header.

### 3. Start the dev server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000), select a mock identity (or paste custom JSON), and click **Run Permission Audit**.

### 4. Production build & checks

```bash
npx tsc --noEmit
npm run lint
npm run build
npm start
```

---

## API Reference

### `GET /api/audit`

Returns runtime mode availability without exposing secret values.

```json
{
  "liveConfigured": false,
  "model": "gemini-2.5-flash",
  "defaultMode": "demo"
}
```

### `POST /api/audit`

Evaluates a JSON manifest string and returns a Zod-validated `AuditApiResponse`.

**Request body:**

```json
{
  "manifest": "{ ...json manifest string... }",
  "identityId": "entra-mail-webhook-sp",
  "identityName": "Executive Triage Agent SP",
  "forceDemo": false
}
```

- Returns HTTP `400` on malformed JSON, empty payloads, or manifests exceeding 64 KB.
- Returns `{ result, mode, model, evaluatedAt, fallbackFromLiveError?, notice? }` on success.

---

## Roadmap Ideas

- Export full audit reports as Markdown/PDF for SOC 2 or ISO 42001 evidence packs.
- Add AWS IAM policy JSON and Kubernetes RBAC `ClusterRole` sample profiles.
- Add automated unit tests for `demo-auditor.ts` and Zod schema contract validation.
