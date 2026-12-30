# NHI & AI Agent Permission Auditor

An AI-powered Governance, Risk, and Compliance (GRC) workbench that audits Non-Human Identities (NHIs)—including Entra ID Service Principals, cloud service accounts, and Model Context Protocol (MCP) server manifests—for least-privilege violations, toxic permission combinations, and AI agent blast-radius risks.

**[Architecture](#architecture)** · **[Key Features](#key-features)** · **[Getting Started](#getting-started)**

---

## Why This Project Exists
Enterprise teams rapidly connect AI agents, automation scripts, and MCP tool servers to internal email, cloud storage, and production databases. Over-privileged service accounts and unauthenticated tool manifests create critical indirect prompt injection and lateral-movement attack paths.

This tool bridges **Identity & Access Management (IAM)** engineering with **AI Governance (GRC)** by translating raw JSON identity manifests into:
* **Quantitative Risk Scoring (1–100):** Evaluates privilege scope, credential hygiene, network egress, and human-in-the-loop controls.
* **Toxic Combination Detection:** Identifies high-risk pairings (e.g., `Mail.ReadWrite` + external webhook subscriptions, or unauthenticated MCP shell execution + wildcard filesystem writes).
* **Regulatory & Framework Cross-Walking:** Maps technical findings directly to **OWASP Top 10 for LLM Applications** and **NIST AI Risk Management Framework (AI RMF)** controls.
* **Executable Remediation:** Auto-generates least-privilege **PowerShell** (Microsoft Graph / Exchange RBAC) and hardened **JSON** policies with before/after permission diffs.

---

## Architecture
The application uses a dual-engine Next.js App Router architecture designed for zero-cost public demonstrations alongside live LLM reasoning:

* **Client Workbench (`src/components/AuditorDashboard.tsx`):** Interactive split-pane dashboard with pre-loaded enterprise archetypes, live JSON syntax validation, an SVG risk gauge (`RiskGauge.tsx`), and downloadable `.ps1`/`.json` remediation scripts.
* **Audit API Route (`src/app/api/audit/route.ts`):** Validates incoming identity manifests and routes requests either to the live Gemini engine or the deterministic fallback engine.
* **Structured AI Reasoning (`src/lib/audit-schema.ts`):** Enforces strict `Zod` v4 output schemas via Vercel AI SDK (`Output.object` with `@ai-sdk/google`) so every AI audit returns deterministic risk breakdowns, control citations, and remediation diffs.
* **Zero-Dependency Demo Engine (`src/lib/demo-auditor.ts`):** Provides deterministic enterprise audit reports for built-in scenarios plus a heuristic rule scanner for arbitrary custom JSON when no API key is configured.

---

## Key Features
* **Pre-Loaded Enterprise Scenarios:** One-click auditing for three real-world archetypes:
  1. *Executive Triage Agent SP (Critical Risk):* Over-privileged Entra ID Service Principal with broad mail/directory permissions, long-lived static secrets, and unverified webhook egress.
  2. *Ops Copilot MCP Server (Critical Risk):* Unauthenticated HTTP SSE MCP manifest exposing shell execution, wildcard file writes, and production database access without human approval.
  3. *KB Retriever RAG Account (Low Risk):* Hardened read-only GCP service account utilizing Workload Identity Federation, conditional IAM, and VPC Service Controls.
* **Custom Manifest Editor:** Paste or edit any custom IAM role or MCP manifest JSON with live syntax validation.
* **Dual-Engine Execution:** Seamlessly toggles between **Live Gemini AI** and **Demo Mode** without breaking public deployments.

---

## Tech Stack
* **Framework:** Next.js 16 (App Router), TypeScript, Tailwind CSS
* **AI & Validation:** Vercel AI SDK (`ai`), `@ai-sdk/google` (Gemini), Zod v4
* **UI & Visualization:** Custom SVG Risk Gauge, Lucide Icons, Accessible Tabbed Audit Workbench

---

## Getting Started

### 1. Clone and Install
```bash
git clone https://github.com/iambrucedavis/nhi-permission-auditor.git
cd nhi-permission-auditor
npm install
```

### 2. Run in Demo Mode (No API Key Required)
```bash
npm run dev
```
Open `http://localhost:3000` in your browser. The app defaults to **Demo Mode** with full support for built-in scenarios and custom JSON heuristic scanning.

### 3. Enable Live Gemini AI Audits (Optional)
1. Generate a free API key in [Google AI Studio](https://aistudio.google.com/).
2. Copy `.env.example` to `.env.local` and add your key:
   ```bash
   cp .env.example .env.local
   ```
   ```env
   GOOGLE_GENERATIVE_AI_API_KEY=your_api_key_here
   GOOGLE_MODEL=gemini-2.5-flash
   ```
3. Restart `npm run dev` and toggle **Live Gemini** in the dashboard header.

### 4. Production Build
```bash
npm run build
npm start
```

---

## Author
**Bruce Davis** — IAM & Cybersecurity Specialist | GRC & AI Governance Builder  
[GitHub](https://github.com/iambrucedavis)
