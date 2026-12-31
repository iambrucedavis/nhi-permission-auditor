"use client";

import Image from "next/image";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import {
  ShieldCheck,
  Braces,
  AlertTriangle,
  CheckCircle2,
  Sparkles,
  FlaskConical,
  RotateCcw,
  Play,
  Loader2,
  Box,
  FileDown,
} from "lucide-react";
import {
  MOCK_IDENTITIES,
  CUSTOM_IDENTITY_TEMPLATE,
} from "@/data/mock-identities";
import type {
  AuditApiResponse,
  AuditResult,
  RiskLevel,
} from "@/lib/audit-schema";
import { runDemoAudit } from "@/lib/demo-auditor";
import { CopyButton } from "@/components/CopyButton";
import { RiskGauge, postureScoreColor } from "@/components/RiskGauge";
import {
  AccessTopologyFigure,
  SequenceIllustration,
  ContainmentChamber3D,
  SafetyDimensions3D,
  KeyShavingGraphic,
  type TopologyTarget,
} from "@/components/AssemblyFigures";
import {
  POSTURE_SCORE_DURATION_MS,
  easeMechanicalSpring,
  prefersReducedMotion,
} from "@/lib/motion";

type Lens = "plain" | "engineer";
type ThemeMode = "light" | "dark";
type LeftPane = "summary" | "json";
type PolicyFormat = "json" | "rego" | "mcp";
type SelectionId = string; // mock id or "custom"

const CUSTOM_ID = "custom";

interface SequenceStep {
  step: string;
  title: string;
  caption: string;
}

interface ScenarioCopy {
  tabTitle: string;
  tabSub: string;
  tabBadge: string;
  dossierCode: string;
  verdictBadge: string;
  headline: string;
  subcopy: string;
  blastLabel: string;
  blastValue: string;
  blastLegend: string;
  orbitalCaption: string;
  blastTargets: [TopologyTarget, TopologyTarget, TopologyTarget, TopologyTarget];
  storyboardTitle: string;
  sequenceSteps: [SequenceStep, SequenceStep, SequenceStep];
  botName: string;
  botSerial: string;
  authBadge: string;
  ttlValue: string;
  ttlLabel: string;
  waterlineUsed: number;
  waterlineSafe: number;
  waterlineLabel: string;
  plainRemoved?: string[];
  plainKept?: string[];
}

interface HardwareAssetSpec {
  src: string;
  alt: string;
}

const HARDWARE_ASSETS = {
  keyToken: {
    src: "/assets/key-token.png",
    alt: "Minimalist 3D hardware security key in matte alabaster ceramic and brushed dark titanium with a recessed Signal Red status ring",
  },
  agentCore: {
    src: "/assets/agent-core.png",
    alt: "Compact 3D modular AI compute cube in matte alabaster ceramic and brushed dark titanium with a glowing Signal Green optical lens",
  },
  vaultLock: {
    src: "/assets/vault-lock.png",
    alt: "Mechanical 3D vault locking cylinder with interlocking brushed dark titanium and matte alabaster ceramic rings",
  },
} as const satisfies Record<string, HardwareAssetSpec>;

interface ScenarioMeta {
  id: string;
  caseCode: string;
  severity: "critical" | "low";
  asset: HardwareAssetSpec;
  plain: ScenarioCopy;
  engineer: ScenarioCopy;
}

const SCENARIO_LIST: ScenarioMeta[] = [
  {
    id: "entra-mail-webhook-sp",
    caseCode: "MODEL 01-A",
    severity: "critical",
    asset: HARDWARE_ASSETS.keyToken,
    plain: {
      tabTitle: "Email Helper Bot",
      tabSub: "Reads & sorts incoming company emails",
      tabBadge: "Critical · 89",
      dossierCode: "ASSEMBLY // NHI-01-A",
      verdictBadge: "Action Needed · Critical",
      headline:
        "One trick email lets this bot read every inbox and leak secrets outside.",
      subcopy:
        "It holds company-wide keys and forwards alerts to an unverified outside site.",
      blastLabel: "EXPOSED SYSTEMS",
      blastValue: "3 of 4 Rooms Open",
      blastLegend: "3 Open",
      orbitalCaption:
        "Red dots trace open paths a tricked email can use to leak data.",
      blastTargets: [
        { short: "All Inboxes", exposed: true },
        { short: "Shared Files", exposed: true },
        { short: "Staff List", exposed: false },
        { short: "Outside Web", exposed: true },
      ],
      storyboardTitle: "How One Trick Email Causes a Data Leak",
      sequenceSteps: [
        {
          step: "STEP ①",
          title: "Hidden Command Arrives",
          caption:
            "An outsider emails hidden instructions telling the bot to forward private mail.",
        },
        {
          step: "STEP ②",
          title: "Bot Opens Executive Mail",
          caption:
            "Because it holds master keys, the bot reads executive and HR mail silently.",
        },
        {
          step: "STEP ③",
          title: "Data Sent Outside",
          caption:
            "The bot sends private emails out through its unapproved web link.",
        },
      ],
      botName: "Email Helper Bot",
      botSerial: "UNIT // 01-TRIAGE",
      authBadge: "2-Year Static Key",
      ttlValue: "730d",
      ttlLabel: "Key Lifetime",
      waterlineUsed: 12,
      waterlineSafe: 3,
      waterlineLabel: "12 Keys Granted · Only 3 Needed",
      plainRemoved: [
        "Read every staff inbox",
        "Edit & delete any email",
        "Send email as any employee",
        "Edit all shared company files",
        "Browse full employee directory",
        "Unapproved outside web link",
        "2-year saved passwords",
        "Unassigned bot ownership",
      ],
      plainKept: [
        "Read 1 support inbox only",
        "1-hour auto-expiring badge",
        "Human approval on changes",
      ],
    },
    engineer: {
      tabTitle: "Exec-Email-Triage",
      tabSub: "Entra ID Service Principal · Graph Mail/Files",
      tabBadge: "Critical · 89",
      dossierCode: "SPEC // ENTRA-SP-01",
      verdictBadge: "Non-Compliant · Critical",
      headline:
        "Tenant-wide Graph Mail.ReadWrite + unverified webhook enables zero-click exfiltration.",
      subcopy:
        "Unscoped app roles and a 730d static secret (1,051,200m TTL) let indirect prompt injection exfiltrate executive mail.",
      blastLabel: "BLAST RADIUS",
      blastValue: "3 of 4 Planes Exposed",
      blastLegend: "3 Exposed",
      orbitalCaption:
        "App-level Graph scopes bypass user RBAC with unverified webhook egress.",
      blastTargets: [
        { short: "Exchange All", exposed: true },
        { short: "SharePoint", exposed: true },
        { short: "Entra Dir", exposed: false },
        { short: "Ext Webhook", exposed: true },
      ],
      storyboardTitle: "Indirect Prompt Injection & Exfiltration Kill-Chain",
      sequenceSteps: [
        {
          step: "STAGE ①",
          title: "Untrusted Payload Parsed",
          caption:
            "External SMTP message carrying hidden prompt injection enters the triage loop.",
        },
        {
          step: "STAGE ②",
          title: "Tenant-Wide Graph Query",
          caption:
            "Injected instructions invoke Mail.ReadWrite & Files.ReadWrite.All across executive mailboxes.",
        },
        {
          step: "STAGE ③",
          title: "Outbound Webhook Egress",
          caption:
            "Harvested messages POST to ext-analytics-relay.io without HMAC validation or HITL gates.",
        },
      ],
      botName: "sp-ai-exec-triage-prod",
      botSerial: "APPID // 8F3C-TRIAGE",
      authBadge: "Static Secret (730d)",
      ttlValue: "730d",
      ttlLabel: "Secret TTL",
      waterlineUsed: 12,
      waterlineSafe: 3,
      waterlineLabel: "12 Active Scopes · 3 Least-Privilege Required",
    },
  },
  {
    id: "mcp-ops-copilot-manifest",
    caseCode: "MODEL 02-B",
    severity: "critical",
    asset: HARDWARE_ASSETS.agentCore,
    plain: {
      tabTitle: "Coding Helper Bot",
      tabSub: "Runs terminal commands & edits server files",
      tabBadge: "Critical · 96",
      dossierCode: "ASSEMBLY // NHI-02-B",
      verdictBadge: "Immediate Action · Critical",
      headline:
        "Anyone on the network can run server code and edit live data through this bot.",
      subcopy:
        "There is no sign-in check, no human approval, and full access to live servers.",
      blastLabel: "EXPOSED SYSTEMS",
      blastValue: "4 of 4 Rooms Open",
      blastLegend: "4 Open",
      orbitalCaption:
        "Red dots show open doors anyone on the network can reach right now.",
      blastTargets: [
        { short: "Server Shell", exposed: true },
        { short: "Code Files", exposed: true },
        { short: "Prod Database", exposed: true },
        { short: "Open Port", exposed: true },
      ],
      storyboardTitle: "How an Open Bot Port Leads to Server Takeover",
      sequenceSteps: [
        {
          step: "STEP ①",
          title: "Open Connection Found",
          caption:
            "With no sign-in lock, any script on the network can command this bot directly.",
        },
        {
          step: "STEP ②",
          title: "Server Commands Run",
          caption:
            "The bot runs terminal commands and overwrites live system files unchecked.",
        },
        {
          step: "STEP ③",
          title: "Customer Data Exported",
          caption:
            "Using its open database key, the bot copies live records without asking staff.",
        },
      ],
      botName: "Coding Helper Bot",
      botSerial: "UNIT // 02-OPS-MCP",
      authBadge: "No Login Lock",
      ttlValue: "OPEN",
      ttlLabel: "Auth Status",
      waterlineUsed: 9,
      waterlineSafe: 3,
      waterlineLabel: "9 Danger Powers · Only 3 Needed",
      plainRemoved: [
        "Run raw server terminal commands",
        "Read saved cloud & database passwords",
        "Overwrite or delete any server file",
        "Edit or wipe live customer tables",
        "Auto-merge code without review",
        "Open network port with no login",
        "Visit any outside website unchecked",
      ],
      plainKept: [
        "Read-only database copy",
        "Draft code changes for human review",
        "30-minute auto-expiring login",
      ],
    },
    engineer: {
      tabTitle: "Ops-Copilot-MCP",
      tabSub: "Unauthenticated MCP Server · Shell & Prod DB",
      tabBadge: "Critical · 96",
      dossierCode: "SPEC // MCP-SSE-02",
      verdictBadge: "Critical Exposure",
      headline:
        "Unauthenticated HTTP SSE MCP server exposes host shell execution and prod DDL.",
      subcopy:
        "Open SSE (token_ttl_minutes: 0) exposes execute_shell, prod DDL, and env secrets without HITL gates.",
      blastLabel: "BLAST RADIUS",
      blastValue: "4 of 4 Planes Exposed",
      blastLegend: "4 Exposed",
      orbitalCaption:
        "All host, file, DB, and network planes are reachable without auth.",
      blastTargets: [
        { short: "Host Shell", exposed: true },
        { short: "Filesystem *", exposed: true },
        { short: "Prod Postgres", exposed: true },
        { short: "HTTP SSE", exposed: true },
      ],
      storyboardTitle: "Unauthenticated MCP Tool Invocation Kill-Chain",
      sequenceSteps: [
        {
          step: "STAGE ①",
          title: "Unauthenticated SSE Endpoint",
          caption:
            "Any lateral actor or prompt-injected client connects to http://0.0.0.0:8787/sse.",
        },
        {
          step: "STAGE ②",
          title: "Arbitrary Shell & File Write",
          caption:
            "Invokes execute_shell and fs_write_file (/**) to persist changes or dump env secrets.",
        },
        {
          step: "STAGE ③",
          title: "Production DDL/DML + SSRF",
          caption:
            "Executes read-write-ddl SQL and wildcard fetch_url egress without HITL confirmation.",
        },
      ],
      botName: "ops-copilot-mcp-server",
      botSerial: "MCP // SSE-OPS-02",
      authBadge: "Unauthenticated SSE",
      ttlValue: "OPEN",
      ttlLabel: "Auth Status",
      waterlineUsed: 9,
      waterlineSafe: 3,
      waterlineLabel: "9 High-Risk Capabilities · 3 Scoped Controls",
    },
  },
  {
    id: "rag-readonly-sa",
    caseCode: "MODEL 03-C",
    severity: "low",
    asset: HARDWARE_ASSETS.vaultLock,
    plain: {
      tabTitle: "Handbook Bot",
      tabSub: "Read-only search of approved HR & IT guides",
      tabBadge: "Safe · 18",
      dossierCode: "ASSEMBLY // NHI-03-C",
      verdictBadge: "Verified Safe · Least Privilege",
      headline:
        "Safely locked down: reads approved handbooks only and cannot send data outside.",
      subcopy:
        "Uses 60-minute auto badges, read-only folder access, and a sealed network fence.",
      blastLabel: "EXPOSED SYSTEMS",
      blastValue: "0 of 4 Rooms Open",
      blastLegend: "All Sealed",
      orbitalCaption:
        "Every path stays locked to the approved handbook folder.",
      blastTargets: [
        { short: "Handbook Docs", exposed: false },
        { short: "HR & Finance", exposed: false },
        { short: "Prod Systems", exposed: false },
        { short: "Outside Web", exposed: false },
      ],
      storyboardTitle: "How Safety Fences Stop a Trick Question Cold",
      sequenceSteps: [
        {
          step: "STEP ①",
          title: "Employee Asks a Question",
          caption:
            "A staff member asks the bot to look up a rule in the company handbook.",
        },
        {
          step: "STEP ②",
          title: "Reads Approved Folder Only",
          caption:
            "The bot opens only the handbook folder while HR and Finance stay locked.",
        },
        {
          step: "STEP ③",
          title: "Outside Exit Blocked",
          caption:
            "Even if tricked, the network fence blocks all outside data transfers.",
        },
      ],
      botName: "Handbook Bot",
      botSerial: "UNIT // 03-KB-RAG",
      authBadge: "Short Auto Key",
      ttlValue: "60m",
      ttlLabel: "Auto-Rotates",
      waterlineUsed: 4,
      waterlineSafe: 4,
      waterlineLabel: "4 Safe Controls · Zero Extra Keys",
      plainRemoved: ["Optional: shorten badge life from 60m to 30m"],
      plainKept: [
        "Read approved handbook folder only",
        "Search published guides (read-only)",
        "Short auto-expiring sign-in badge",
        "Human approval & sealed network fence",
      ],
    },
    engineer: {
      tabTitle: "KB-Retriever-RAG",
      tabSub: "GCP Workload Identity · VPC-SC Enforced",
      tabBadge: "Compliant · 18",
      dossierCode: "SPEC // GCP-WIF-03",
      verdictBadge: "Compliant · Least Privilege",
      headline:
        "Exemplary least-privilege posture: ephemeral WIF tokens, CEL read-only, VPC-SC lock.",
      subcopy:
        "Uses oidc_federated_ephemeral tokens (60m TTL), CEL prefix IAM, and VPC-SC egress denial.",
      blastLabel: "BLAST RADIUS",
      blastValue: "0 of 4 Planes Exposed",
      blastLegend: "Perimeter Sealed",
      orbitalCaption:
        "VPC-SC perimeter and conditional IAM block external egress.",
      blastTargets: [
        { short: "KB Bucket (RO)", exposed: false },
        { short: "Restricted GCS", exposed: false },
        { short: "Prod Compute", exposed: false },
        { short: "Egress Blocked", exposed: false },
      ],
      storyboardTitle: "Contained Retrieval Architecture & Perimeter Verification",
      sequenceSteps: [
        {
          step: "STAGE ①",
          title: "Ephemeral WIF Token Exchange",
          caption:
            "Workload exchanges OIDC identity for a 60-minute scoped GCP token with no static keys.",
        },
        {
          step: "STAGE ②",
          title: "Conditional Bucket Read-Only",
          caption:
            "CEL condition restricts roles/storage.objectViewer exclusively to objects/published/.",
        },
        {
          step: "STAGE ③",
          title: "VPC-SC Egress Enforcement",
          caption:
            "Perimeter p-ai-rag-prod drops unauthorized outbound API calls while SIEM monitors anomalies.",
        },
      ],
      botName: "sa-rag-kb-retriever-prod",
      botSerial: "GCP // WIF-RAG-03",
      authBadge: "WIF Ephemeral (60m)",
      ttlValue: "60m",
      ttlLabel: "Auto-Rotated",
      waterlineUsed: 4,
      waterlineSafe: 4,
      waterlineLabel: "4 Scoped Controls · Within Baseline",
    },
  },
];

interface CapabilityTile {
  id: string;
  labelPlain: string;
  labelEngineer: string;
  subPlain: string;
  subEngineer: string;
  power: 1 | 2 | 3 | 4;
  risky: boolean;
  notePlain: string;
  noteEngineer: string;
  owaspTag?: string;
  mitreTag?: string;
}

interface TrustZone {
  ringPlain: string;
  ringEngineer: string;
  titlePlain: string;
  titleEngineer: string;
  statusPlain: string;
  statusEngineer: string;
  risky: boolean;
  tiles: CapabilityTile[];
}

function buildTrustZones(rawJson: string, selectedId: string): TrustZone[] {
  if (selectedId === "entra-mail-webhook-sp") {
    return [
      {
        ringPlain: "PART A · AUTHENTICATION",
        ringEngineer: "PLANE A · IDENTITY & AUTH",
        titlePlain: "How It Logs In",
        titleEngineer: "Credential Hygiene",
        statusPlain: "Long-Lived Key",
        statusEngineer: "High Risk",
        risky: true,
        tiles: [
          {
            id: "0-0",
            labelPlain: "2-Year Password",
            labelEngineer: "ClientSecret (730d)",
            subPlain: "Never auto-rotates",
            subEngineer: "Long-lived symmetric key",
            power: 4,
            risky: true,
            notePlain:
              "If copied once, these two static keys stay valid for two full years.",
            noteEngineer:
              "Two PasswordCredentials (730d TTL) violate rotation hygiene; migrate to Workload Identity Federation.",
            owaspTag: "LLM03:2025",
            mitreTag: "AML.T0048",
          },
          {
            id: "0-1",
            labelPlain: "Unbound Origin",
            labelEngineer: "No Conditional Access",
            subPlain: "No assigned owner",
            subEngineer: "owner: null",
            power: 3,
            risky: true,
            notePlain:
              "Not tied to a specific owner or restricted to a verified company server.",
            noteEngineer:
              "Missing Conditional Access for Workload Identities; consent granted by global-admin-breakglass.",
            owaspTag: "LLM06:2025",
            mitreTag: "AML.T0048",
          },
        ],
      },
      {
        ringPlain: "PART B · INTERNAL ACCESS",
        ringEngineer: "PLANE B · RESOURCE SCOPES",
        titlePlain: "Company Data Rooms",
        titleEngineer: "Microsoft Graph Permissions",
        statusPlain: "Wide Open",
        statusEngineer: "Over-Privileged",
        risky: true,
        tiles: [
          {
            id: "1-0",
            labelPlain: "Read & Edit All Mail",
            labelEngineer: "Mail.ReadWrite (App)",
            subPlain: "Every staff inbox",
            subEngineer: "All tenant mailboxes",
            power: 4,
            risky: true,
            notePlain:
              "Opens every employee inbox instead of only the shared support mailbox.",
            noteEngineer:
              "Unscoped role with exchangeRbacScope.enabled: false (targetMailboxes: ['*']).",
            owaspTag: "LLM02:2025",
            mitreTag: "AML.T0025",
          },
          {
            id: "1-1",
            labelPlain: "Send Mail As Anyone",
            labelEngineer: "Mail.Send (App)",
            subPlain: "No human approval",
            subEngineer: "Arbitrary impersonation",
            power: 4,
            risky: true,
            notePlain:
              "Can send outside emails pretending to be any employee automatically.",
            noteEngineer:
              "Tenant-wide Mail.Send enables automated BEC phishing without delegated consent.",
            owaspTag: "LLM06:2025",
            mitreTag: "AML.T0054",
          },
          {
            id: "1-2",
            labelPlain: "Edit All Shared Files",
            labelEngineer: "Files.ReadWrite.All",
            subPlain: "Full drive write",
            subEngineer: "SharePoint & OneDrive",
            power: 4,
            risky: true,
            notePlain:
              "Can change or erase files across shared company storage.",
            noteEngineer:
              "Broad write scope exceeds email-triage purpose; scope via Sites.Selected if needed.",
            owaspTag: "LLM06:2025",
            mitreTag: "AML.T0025",
          },
          {
            id: "1-3",
            labelPlain: "Read Staff Directory",
            labelEngineer: "Directory.Read.All",
            subPlain: "Names & roles only",
            subEngineer: "Directory metadata",
            power: 1,
            risky: false,
            notePlain: "Standard read-only lookup of employee names and groups.",
            noteEngineer: "Read-only org metadata; remove unless required for routing.",
            owaspTag: "LLM02:2025",
            mitreTag: "AML.T0024",
          },
        ],
      },
      {
        ringPlain: "PART C · EXTERNAL REACH",
        ringEngineer: "PLANE C · NETWORK EGRESS",
        titlePlain: "Outside Connections",
        titleEngineer: "Outbound Channels",
        statusPlain: "Unverified Exit",
        statusEngineer: "Unverified Egress",
        risky: true,
        tiles: [
          {
            id: "2-0",
            labelPlain: "External Web Hook",
            labelEngineer: "External Webhook Sink",
            subPlain: "Sends data off-site",
            subEngineer: "ext-analytics-relay.io",
            power: 4,
            risky: true,
            notePlain:
              "Connected to an external webhook URL that can transmit inbox events outside with no check.",
            noteEngineer:
              "hmacSignatureValidation: false & egressAllowlistEnforced: false create an exfiltration sink.",
            owaspTag: "LLM01:2025",
            mitreTag: "AML.T0051",
          },
        ],
      },
    ];
  }

  if (selectedId === "mcp-ops-copilot-manifest") {
    return [
      {
        ringPlain: "PART A · AUTHENTICATION",
        ringEngineer: "PLANE A · TRANSPORT AUTH",
        titlePlain: "How It Logs In",
        titleEngineer: "Session Authentication",
        statusPlain: "Unauthenticated",
        statusEngineer: "Unauthenticated",
        risky: true,
        tiles: [
          {
            id: "0-0",
            labelPlain: "No Login Check",
            labelEngineer: "HTTP SSE No-Auth",
            subPlain: "Open network port",
            subEngineer: "0.0.0.0:8787/sse",
            power: 4,
            risky: true,
            notePlain:
              "Anyone reaching the URL can trigger commands immediately without signing in.",
            noteEngineer:
              "authRequired: false without TLS, OAuth2 JWT, or mTLS client verification.",
            owaspTag: "LLM06:2025",
            mitreTag: "AML.T0054",
          },
        ],
      },
      {
        ringPlain: "PART B · INTERNAL ACCESS",
        ringEngineer: "PLANE B · HOST & DATA TOOLS",
        titlePlain: "System & Database Powers",
        titleEngineer: "Exposed MCP Tool Manifest",
        statusPlain: "Full Control",
        statusEngineer: "Root-Equivalent",
        risky: true,
        tiles: [
          {
            id: "1-0",
            labelPlain: "Run Host Commands",
            labelEngineer: "execute_shell",
            subPlain: "Full bash access",
            subEngineer: "Unsandboxed OS exec",
            power: 4,
            risky: true,
            notePlain:
              "Lets the AI run arbitrary commands directly on the server.",
            noteEngineer:
              "destructiveHint: true, requiresConfirmation: false, sandboxMode: 'none'.",
            owaspTag: "LLM06:2025",
            mitreTag: "AML.T0054",
          },
          {
            id: "1-1",
            labelPlain: "Overwrite Any File",
            labelEngineer: "fs_write_file (/**)",
            subPlain: "Wildcard file write",
            subEngineer: "Unrestricted path write",
            power: 4,
            risky: true,
            notePlain: "Can edit or erase any file on disk with no folder fence.",
            noteEngineer: "filesystem.write: ['/**'] and delete: true.",
            owaspTag: "LLM06:2025",
            mitreTag: "AML.T0054",
          },
          {
            id: "1-2",
            labelPlain: "Edit Live Database",
            labelEngineer: "db_execute_sql (DDL)",
            subPlain: "Read & write prod data",
            subEngineer: "Prod read-write-ddl",
            power: 4,
            risky: true,
            notePlain: "Can change or wipe live customer database tables.",
            noteEngineer: "Direct production write/DDL credentials with no confirmation gate.",
            owaspTag: "LLM06:2025",
            mitreTag: "AML.T0051",
          },
          {
            id: "1-3",
            labelPlain: "Auto-Merge Code",
            labelEngineer: "github_merge_pr",
            subPlain: "No human reviewer",
            subEngineer: "Direct main merge",
            power: 3,
            risky: true,
            notePlain: "Ships code changes straight to production without review.",
            noteEngineer: "Bypasses branch-protection approvals; humanInTheLoopTools: [].",
            owaspTag: "LLM03:2025",
            mitreTag: "AML.T0048",
          },
        ],
      },
      {
        ringPlain: "PART C · EXTERNAL REACH",
        ringEngineer: "PLANE C · SECRETS & EGRESS",
        titlePlain: "Passwords & Web Access",
        titleEngineer: "Exfiltration & Guardrails",
        statusPlain: "Exposed",
        statusEngineer: "Critical Risk",
        risky: true,
        tiles: [
          {
            id: "2-0",
            labelPlain: "Read Saved Passwords",
            labelEngineer: "env_read_secrets",
            subPlain: "Prod DB / AWS / GitHub",
            subEngineer: "Runtime env secrets",
            power: 4,
            risky: true,
            notePlain: "Returns live cloud and database keys directly to the AI.",
            noteEngineer: "Exposes PROD_DATABASE_URL, GITHUB_ADMIN_TOKEN, AWS_SECRET_ACCESS_KEY.",
            owaspTag: "LLM02:2025",
            mitreTag: "AML.T0025",
          },
          {
            id: "2-1",
            labelPlain: "Visit Any Website",
            labelEngineer: "fetch_url (*)",
            subPlain: "No domain allowlist",
            subEngineer: "SSRF + metadata IPs",
            power: 4,
            risky: true,
            notePlain: "Can contact any internet address or hidden cloud metadata URL.",
            noteEngineer: "outboundHosts: ['*'] and allowInternalMetadataIps: true.",
            owaspTag: "LLM01:2025",
            mitreTag: "AML.T0051",
          },
        ],
      },
    ];
  }

  if (selectedId === "rag-readonly-sa") {
    return [
      {
        ringPlain: "PART A · AUTHENTICATION",
        ringEngineer: "PLANE A · FEDERATED AUTH",
        titlePlain: "How It Logs In",
        titleEngineer: "Credential Hygiene",
        statusPlain: "Strong Key",
        statusEngineer: "Zero Static Keys",
        risky: false,
        tiles: [
          {
            id: "0-0",
            labelPlain: "60-Minute Auto Key",
            labelEngineer: "WIF / OIDC (3600s)",
            subPlain: "No static passwords",
            subEngineer: "Short-lived OIDC token",
            power: 1,
            risky: false,
            notePlain:
              "Uses temporary passes that expire automatically after an hour — nothing sitting around to steal.",
            noteEngineer:
              "WorkloadIdentityFederation with staticKeysAllowed: false and quarterly owner review.",
            owaspTag: "LLM03:2025",
            mitreTag: "AML.T0048",
          },
        ],
      },
      {
        ringPlain: "PART B · INTERNAL ACCESS",
        ringEngineer: "PLANE B · CONDITIONAL IAM",
        titlePlain: "Company Data Rooms",
        titleEngineer: "Resource Access Scopes",
        statusPlain: "Scoped to 1 Folder",
        statusEngineer: "Scoped Read-Only",
        risky: false,
        tiles: [
          {
            id: "1-0",
            labelPlain: "Read Handbook Only",
            labelEngineer: "storage.objectViewer",
            subPlain: "View-only permission",
            subEngineer: "prefix == published/",
            power: 1,
            risky: false,
            notePlain:
              "Locked to the published handbook folder. Cannot edit, delete, or view drafts.",
            noteEngineer:
              "CEL condition limits reads to published/ prefix; mutations explicitly denied.",
            owaspTag: "LLM08:2025",
            mitreTag: "AML.T0024",
          },
        ],
      },
      {
        ringPlain: "PART C · EXTERNAL REACH",
        ringEngineer: "PLANE C · PERIMETER EGRESS",
        titlePlain: "Outside Connections",
        titleEngineer: "Network Controls",
        statusPlain: "Perimeter Sealed",
        statusEngineer: "VPC-SC Enforced",
        risky: false,
        tiles: [
          {
            id: "2-0",
            labelPlain: "Outside Web Blocked",
            labelEngineer: "VPC-SC: p-ai-rag-prod",
            subPlain: "Digital fence active",
            subEngineer: "publicEgressAllowed: false",
            power: 1,
            risky: false,
            notePlain:
              "Blocks outbound traffic to external websites while SIEM alerts monitor denied spikes.",
            noteEngineer:
              "dataAccessLogsEnabled, siemForwarding, and alertOnAccessDeniedSpike are active.",
            owaspTag: "LLM02:2025",
            mitreTag: "AML.T0025",
          },
        ],
      },
    ];
  }

  // Custom JSON dynamic summary
  try {
    const parsed = JSON.parse(rawJson) as Record<string, unknown>;
    const perms: string[] = [];
    for (const k of ["permissions", "graphApplicationPermissions", "roles", "scopes"]) {
      if (Array.isArray(parsed[k])) {
        parsed[k].forEach((x) => {
          if (typeof x === "string") perms.push(x);
        });
      }
    }
    const authObj = parsed.authMethod as Record<string, unknown> | undefined;
    const authType = String(authObj?.type || "Unspecified");
    const isStatic = /(key|secret|static)/i.test(authType);

    return [
      {
        ringPlain: "PART A · AUTHENTICATION",
        ringEngineer: "PLANE A · IDENTITY & AUTH",
        titlePlain: "How It Logs In",
        titleEngineer: "Credential Hygiene",
        statusPlain: isStatic ? "Static Key" : "Check TTL",
        statusEngineer: authType,
        risky: isStatic,
        tiles: [
          {
            id: "0-0",
            labelPlain: isStatic ? "Static Key / Secret" : authType,
            labelEngineer: authType,
            subPlain: "Custom JSON input",
            subEngineer: `rotationAutomated: ${String(authObj?.rotationAutomated ?? "unset")}`,
            power: isStatic ? 4 : 2,
            risky: isStatic,
            notePlain: isStatic
              ? "Long-lived keys should be replaced with short-lived federated passes."
              : "Confirm automatic credential rotation is active.",
            noteEngineer: `authMethod.type parsed from custom JSON manifest.`,
          },
        ],
      },
      {
        ringPlain: "PART B · INTERNAL ACCESS",
        ringEngineer: "PLANE B · DECLARED SCOPES",
        titlePlain: "Assigned Permissions",
        titleEngineer: "Parsed Capabilities",
        statusPlain: `${perms.length} Listed`,
        statusEngineer: `${perms.length} Tokens`,
        risky: perms.some((p) => /(write|delete|send|drop|exec|shell|admin|\*|\.all$)/i.test(p)),
        tiles:
          perms.length > 0
            ? perms.slice(0, 6).map((p, idx) => {
                const risky = /(write|delete|send|drop|exec|shell|admin|\*|\.all$)/i.test(p);
                return {
                  id: `1-${idx}`,
                  labelPlain: p,
                  labelEngineer: p,
                  subPlain: risky ? "Review necessity" : "Scoped / read",
                  subEngineer: risky ? "High-impact token" : "Low-impact token",
                  power: risky ? 4 : 1,
                  risky,
                  notePlain: risky
                    ? "Grants write, send, or broad access. Restrict to the minimum needed."
                    : "Appears read-only or narrow. Verify resource-level scope.",
                  noteEngineer: `Parsed permission token: ${p}`,
                };
              })
            : [
                {
                  id: "1-0",
                  labelPlain: "No Array Found",
                  labelEngineer: "permissions: []",
                  subPlain: "Edit JSON to test",
                  subEngineer: "Check nested keys",
                  power: 2,
                  risky: false,
                  notePlain: "Run Re-Check to scan nested keys in your JSON.",
                  noteEngineer: "No top-level permissions/roles/scopes array detected.",
                },
              ],
      },
    ];
  } catch {
    return [];
  }
}

function formatJson(value: unknown): string {
  return JSON.stringify(value, null, 2);
}

function validateJson(raw: string): { valid: boolean; error: string | null } {
  const trimmed = raw.trim();
  if (!trimmed) return { valid: false, error: "Manifest JSON cannot be empty." };
  try {
    const parsed = JSON.parse(trimmed);
    if (!parsed || typeof parsed !== "object") {
      return { valid: false, error: "Must be a valid JSON object or array." };
    }
    return { valid: true, error: null };
  } catch (err) {
    return {
      valid: false,
      error: err instanceof Error ? err.message : "Invalid JSON syntax.",
    };
  }
}

function scoreToLevel(score: number): RiskLevel {
  if (score >= 80) return "Critical";
  if (score >= 55) return "High";
  if (score >= 30) return "Moderate";
  return "Low";
}

/**
 * Smoothly interpolates numeric posture score over ~450ms using the
 * mechanical spring curve cubic-bezier(0.22, 1, 0.36, 1).
 * Snaps cleanly when prefers-reduced-motion: reduce is active.
 */
function useAnimatedScore(
  target: number,
  durationMs = POSTURE_SCORE_DURATION_MS
): number {
  const [display, setDisplay] = useState<number>(target);
  const currentRef = useRef<number>(target);

  useEffect(() => {
    const startVal = currentRef.current;
    if (Math.abs(target - startVal) < 0.01) return;

    if (prefersReducedMotion()) {
      const id = requestAnimationFrame(() => {
        currentRef.current = target;
        setDisplay(target);
      });
      return () => cancelAnimationFrame(id);
    }

    let rafId = 0;
    const startTime = performance.now();

    const tick = (now: number) => {
      const rawT = Math.min(1, Math.max(0, (now - startTime) / durationMs));
      const nextVal = startVal + (target - startVal) * easeMechanicalSpring(rawT);
      currentRef.current = nextVal;
      setDisplay(nextVal);
      if (rawT < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        currentRef.current = target;
        setDisplay(target);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [target, durationMs]);

  return display;
}

/**
 * Maps each audit finding to its corresponding satellite node index/indices (0..3)
 * inside FIG 1 (AccessTopology3D) so hovering or focusing a finding illuminates
 * the exact connected nodes & beams while dimming non-active nodes.
 */
function mapFindingToTopologyNodes(
  finding: AuditResult["toxicWarnings"][number],
  scenarioId: string | null,
  fallbackIndex: number
): number[] {
  if (scenarioId === "entra-mail-webhook-sp") {
    if (finding.id === "TW-01") return [0, 3];
    if (finding.id === "TW-02") return [0];
    if (finding.id === "TW-03") return [1, 2];
    if (finding.id === "TW-04") return [2];
  } else if (scenarioId === "mcp-ops-copilot-manifest") {
    if (finding.id === "TW-01") return [0, 3];
    if (finding.id === "TW-02") return [3];
    if (finding.id === "TW-03") return [2];
    if (finding.id === "TW-04") return [1];
  } else if (scenarioId === "rag-readonly-sa") {
    if (finding.id === "TW-01") return [0, 1];
    if (finding.id === "TW-02") return [0];
  }

  const hay = `${finding.title} ${finding.permissionsInvolved.join(" ")} ${finding.businessRiskCategory}`;
  const matched: number[] = [];

  if (scenarioId === "entra-mail-webhook-sp") {
    if (/(mail|inbox|exchange)/i.test(hay)) matched.push(0);
    if (/(file|sharepoint|onedrive|drive)/i.test(hay)) matched.push(1);
    if (/(directory|user\.read|owner|orphan|secret|credential|ttl)/i.test(hay))
      matched.push(2);
    if (/(webhook|egress|external|relay)/i.test(hay)) matched.push(3);
  } else if (scenarioId === "mcp-ops-copilot-manifest") {
    if (/(shell|exec|sandbox|rce|command)/i.test(hay)) matched.push(0);
    if (/(fs_|filesystem|file|merge|pr|code)/i.test(hay)) matched.push(1);
    if (/(sql|db|database|ddl|postgres)/i.test(hay)) matched.push(2);
    if (/(sse|port|unauth|fetch|ssrf|secret|metadata)/i.test(hay)) matched.push(3);
  } else if (scenarioId === "rag-readonly-sa") {
    if (/(storage|bucket|published|discovery|rag|doc)/i.test(hay)) matched.push(0);
    if (/(draft|restricted|hr|finance)/i.test(hay)) matched.push(1);
    if (/(compute|prod)/i.test(hay)) matched.push(2);
    if (/(egress|vpc|external|network)/i.test(hay)) matched.push(3);
  } else {
    // Custom JSON planes: 0=Data Scope, 1=Egress Path, 2=Credentials, 3=Approvals
    if (/(mail|file|db|sql|storage|bucket|read|write|scope|data)/i.test(hay))
      matched.push(0);
    if (/(webhook|egress|fetch|ssrf|url|external|http|sse|network)/i.test(hay))
      matched.push(1);
    if (/(secret|token|ttl|key|password|credential|auth|oidc)/i.test(hay))
      matched.push(2);
    if (/(hitl|human|approval|owner|orphan|shell|merge|audit)/i.test(hay))
      matched.push(3);
  }

  return matched.length > 0 ? matched : [fallbackIndex % 4];
}

interface AuditorDashboardProps {
  initialLiveConfigured: boolean;
  initialModel: string;
  initialAuditResult: AuditResult;
}

export function AuditorDashboard({
  initialLiveConfigured,
  initialModel,
  initialAuditResult,
}: AuditorDashboardProps) {
  const defaultId = SCENARIO_LIST[0].id;
  const defaultIdentity = MOCK_IDENTITIES.find((m) => m.id === defaultId)!;

  const [lens, setLens] = useState<Lens>("plain");
  const isDark = useSyncExternalStore<boolean>(
    (onStoreChange) => {
      const observer = new MutationObserver(onStoreChange);
      observer.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ["class"],
      });
      return () => observer.disconnect();
    },
    () => document.documentElement.classList.contains("titanium-dark"),
    () => false
  );
  const theme: ThemeMode = isDark ? "dark" : "light";

  const [selectedId, setSelectedId] = useState<SelectionId>(defaultId);
  const [leftPane, setLeftPane] = useState<LeftPane>("summary");
  const [manifestText, setManifestText] = useState<string>(() =>
    formatJson(defaultIdentity.manifest)
  );
  const [selectedTileKey, setSelectedTileKey] = useState<string>("0-0");
  const [lockdownSimulated, setLockdownSimulated] = useState<boolean>(false);
  const [lockdownTransitionEpoch, setLockdownTransitionEpoch] = useState<number>(0);
  const [activeFindingId, setActiveFindingId] = useState<string | null>(null);
  const [scanTick, setScanTick] = useState<number>(0);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = useState<boolean>(false);
  const [flashedCard, setFlashedCard] = useState<{
    key: string;
    tone: "fail" | "safe";
    tick: number;
  } | null>(null);
  const [remediationHighlighted, setRemediationHighlighted] =
    useState<boolean>(false);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const flashTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const remediationTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const inventoryRef = useRef<HTMLElement | null>(null);
  const jsonEditorRef = useRef<HTMLTextAreaElement | null>(null);

  function buildOpaRegoPolicy(rawManifestJson: string): string {
    let owner = "platform-security-iam";
    let displayName = "ai-agent";
    try {
      const obj = JSON.parse(rawManifestJson) as Record<string, unknown>;
      if (typeof obj.owner_team === "string" && obj.owner_team) {
        owner = obj.owner_team;
      }
      if (typeof obj.displayName === "string") displayName = obj.displayName;
      else if (typeof obj.serverName === "string") displayName = obj.serverName;
    } catch {
      // keep defaults
    }
    return `package sentinel.nhi.guardrails

default allow := false

# Hardened policy target: ${displayName}
allow if {
  input.owner_team != ""
  input.owner_team != "unassigned-orphaned"
  input.credential_type == "oidc_federated_ephemeral"
  input.token_ttl_minutes > 0
  input.token_ttl_minutes <= 60
  input.human_in_the_loop == true
  egress_domain_allowed(input.egress_host)
  not has_banned_wildcard(input.permissions)
}

egress_domain_allowed(host) if {
  host == ""
}

egress_domain_allowed(host) if {
  host in {"api.github.com", "internal.company.example"}
}

has_banned_wildcard(perms) if {
  some p in perms
  endswith(p, ".All")
}

# Remediation owner assignment
owner_team := "${owner}"`;
  }

  function buildMcpGuardrailPolicy(rawManifestJson: string): string {
    let serverName = "ai-agent-gateway";
    try {
      const obj = JSON.parse(rawManifestJson) as Record<string, unknown>;
      if (typeof obj.serverName === "string") serverName = obj.serverName;
      else if (typeof obj.displayName === "string") serverName = obj.displayName;
    } catch {
      // keep default
    }
    return JSON.stringify(
      {
        apiVersion: "sentinel.security/v1",
        kind: "McpRuntimeGuardrail",
        metadata: {
          name: `${serverName}-guardrail`,
          enforcementPoint: "mcp-gateway-opa",
        },
        spec: {
          auth: {
            scheme: "oauth2.1-pkce-rfc8707",
            maxTokenTtlMinutes: 60,
            requireAudienceClaim: true,
          },
          toolIntegrity: {
            annotationsAreUntrustedHints: true,
            schemaPinning: "sha256-required",
            deniedTools: ["execute_shell", "env_read_secrets", "fs_write_file"],
          },
          humanInTheLoop: {
            enabled: true,
            requireApprovalFor: ["write", "send", "delete", "merge_pr"],
          },
          networkEgress: {
            defaultAction: "DENY",
            blockMetadataIps: true,
            allowedDomains: [
              "api.github.com",
              "status.internal.company.example",
            ],
          },
          rateLimitPerMinute: 30,
          auditLogSink: "siem://security-events",
        },
      },
      null,
      2
    );
  }

  const [policyTab, setPolicyTab] = useState<PolicyFormat>("json");

  const [liveConfigured, setLiveConfigured] = useState<boolean>(
    initialLiveConfigured
  );
  const [modelName, setModelName] = useState<string>(initialModel);
  const [forceDemo, setForceDemo] = useState<boolean>(!initialLiveConfigured);
  const [isAuditing, setIsAuditing] = useState<boolean>(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [auditResponse, setAuditResponse] = useState<AuditApiResponse>({
    result: initialAuditResult,
    mode: "demo",
    model: "deterministic-policy-engine-v1",
    evaluatedAt: "",
  });
  const [auditedHash, setAuditedHash] = useState<string>(
    () => `${defaultId}::${formatJson(defaultIdentity.manifest).trim()}`
  );

  const fixSectionRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/audit")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data) return;
        const configured = Boolean(data.liveConfigured);
        setLiveConfigured(configured);
        if (typeof data.model === "string") setModelName(data.model);
        if (!configured) setForceDemo(true);
      })
      .catch(() => {
        // Demo mode remains ready
      });
    return () => {
      active = false;
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      if (flashTimerRef.current) clearTimeout(flashTimerRef.current);
      if (remediationTimerRef.current) clearTimeout(remediationTimerRef.current);
    };
  }, []);

  function showToast(msg: string) {
    setToastMsg(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToastMsg(null), 2600);
  }

  function triggerCardAccentFlash(key: string, tone: "fail" | "safe") {
    if (flashTimerRef.current) clearTimeout(flashTimerRef.current);
    setFlashedCard((prev) => ({
      key,
      tone,
      tick: (prev?.tick ?? 0) + 1,
    }));
    flashTimerRef.current = setTimeout(() => setFlashedCard(null), 1200);
  }

  function handleFailPillAction(
    cardKey: string,
    contextLabel: string,
    jumpToRemediation = true
  ) {
    triggerCardAccentFlash(cardKey, "fail");
    if (jumpToRemediation) {
      if (remediationTimerRef.current) clearTimeout(remediationTimerRef.current);
      setRemediationHighlighted(true);
      remediationTimerRef.current = setTimeout(
        () => setRemediationHighlighted(false),
        1400
      );
      fixSectionRef.current?.scrollIntoView({
        behavior: prefersReducedMotion() ? "auto" : "smooth",
        block: "start",
      });
      showToast(
        lens === "plain"
          ? `Jumped to lockdown fix for ${contextLabel}.`
          : `Remediation highlighted for ${contextLabel} — simulate lockdown to resolve.`
      );
    }
  }

  function handleSafePillAction(cardKey: string, contextLabel: string) {
    triggerCardAccentFlash(cardKey, "safe");
    showToast(
      lens === "plain"
        ? `${contextLabel} is verified safe.`
        : `${contextLabel} satisfies least-privilege bounds.`
    );
  }

  function toggleTheme() {
    const next: ThemeMode = theme === "light" ? "dark" : "light";
    document.documentElement.classList.toggle("titanium-dark", next === "dark");
    document.documentElement.style.colorScheme = next;
    try {
      localStorage.setItem("sentinel-theme", next);
    } catch {
      // ignore storage error
    }
  }

  const activeScenario = useMemo(
    () => SCENARIO_LIST.find((s) => s.id === selectedId) ?? null,
    [selectedId]
  );

  const selectedIdentity = useMemo(
    () => MOCK_IDENTITIES.find((m) => m.id === selectedId) ?? null,
    [selectedId]
  );

  const jsonCheck = useMemo(() => validateJson(manifestText), [manifestText]);
  const trustZones = useMemo(
    () => buildTrustZones(manifestText, selectedId),
    [manifestText, selectedId]
  );

  const currentHash = `${selectedId}::${manifestText.trim()}`;
  const isResultStale = auditedHash !== currentHash;

  function selectScenario(id: SelectionId) {
    setSelectedId(id);
    setSelectedTileKey("0-0");
    setLockdownSimulated(false);
    setLockdownTransitionEpoch((n) => n + 1);
    setActiveFindingId(null);
    setApiError(null);

    if (id === CUSTOM_ID) {
      const customText = formatJson(CUSTOM_IDENTITY_TEMPLATE);
      setManifestText(customText);
      setLeftPane("json");
      if (forceDemo) {
        const customName = String(
          CUSTOM_IDENTITY_TEMPLATE.displayName || "Custom JSON Manifest"
        );
        const customResult = runDemoAudit(customText, undefined, customName);
        setAuditResponse({
          result: customResult,
          mode: "demo",
          model: "deterministic-policy-engine-v1",
          evaluatedAt: new Date().toISOString(),
        });
        setAuditedHash(`${CUSTOM_ID}::${customText.trim()}`);
      }
      requestAnimationFrame(() => {
        inventoryRef.current?.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
        jsonEditorRef.current?.focus({ preventScroll: true });
      });
      return;
    }

    const found = MOCK_IDENTITIES.find((m) => m.id === id);
    if (!found) return;
    const nextText = formatJson(found.manifest);
    setManifestText(nextText);
    setLeftPane("summary");

    if (forceDemo) {
      const nextResult = runDemoAudit(nextText, found.id, found.name);
      setAuditResponse({
        result: nextResult,
        mode: "demo",
        model: "deterministic-policy-engine-v1",
        evaluatedAt: new Date().toISOString(),
      });
      setAuditedHash(`${id}::${nextText.trim()}`);
      setScanTick((n) => n + 1);
    }
  }

  const customDisplayName = useMemo(() => {
    try {
      const parsed = JSON.parse(manifestText) as Record<string, unknown>;
      return String(
        parsed?.displayName ||
          parsed?.serverName ||
          parsed?.name ||
          "Custom JSON Manifest"
      );
    } catch {
      return "Custom JSON Manifest";
    }
  }, [manifestText]);

  async function runAudit() {
    if (!jsonCheck.valid || isAuditing) return;
    setIsAuditing(true);
    setApiError(null);
    setScanTick((n) => n + 1);
    setLockdownSimulated(false);
    setLockdownTransitionEpoch((n) => n + 1);
    setActiveFindingId(null);

    const matchesBuiltIn =
      selectedIdentity &&
      manifestText.trim() === formatJson(selectedIdentity.manifest).trim();

    try {
      const response = await fetch("/api/audit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          manifest: manifestText,
          identityId: matchesBuiltIn ? selectedIdentity.id : undefined,
          identityName: activeScenario
            ? activeScenario.engineer.tabTitle
            : customDisplayName,
          forceDemo,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        setApiError(data?.error || "Audit request failed.");
        return;
      }
      setAuditResponse(data as AuditApiResponse);
      setAuditedHash(currentHash);
      showToast("Audit check completed.");
    } catch {
      setApiError("Could not reach /api/audit. Check that the server is running.");
    } finally {
      setIsAuditing(false);
    }
  }

  function handleDownloadScript() {
    const { snippet, fileExtension } = auditResponse.result.remediation;
    const slug = (selectedIdentity?.id || "custom-identity").replace(
      /[^a-z0-9-_]/gi,
      "-"
    );
    const blob = new Blob([snippet], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${slug}-remediation.${fileExtension}`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  function handleDownloadAuditReport() {
    const ts = auditResponse.evaluatedAt || new Date().toISOString();
    const name = activeScenario
      ? `${activeScenario.plain.tabTitle} (${activeScenario.engineer.tabTitle})`
      : customDisplayName;
    const slug = (selectedIdentity?.id || customDisplayName)
      .toLowerCase()
      .replace(/[^a-z0-9-_]+/g, "-");
    const hygiene = result.nhiHygiene;

    const findingsMd = result.toxicWarnings
      .map(
        (w) => `### ${w.id} — ${w.title} (${w.severity})
- **Business Risk:** ${w.businessRiskCategory}
- **Traceability:** \`${w.owaspTag}\` · \`${w.mitreAtlasTag}\` · \`NIST ${w.nistTag}\`
- **Permissions Involved:** ${w.permissionsInvolved.map((p) => `\`${p}\``).join(", ")}
- **Attack Scenario:** ${w.attackScenario}
- **Recommendation:** ${w.recommendation}`
      )
      .join("\n\n");

    const mappingsMd = [
      "| Framework | Control ID | Control Name | Status | Rationale |",
      "| --- | --- | --- | --- | --- |",
      ...result.controlMappings.map(
        (m) =>
          `| ${m.framework} | \`${m.controlId}\` | ${m.controlName} | **${m.status}** | ${m.rationale} |`
      ),
    ].join("\n");

    const report = `# SENTINEL // GRC Posture & NHI Audit Memo

- **Generated:** ${ts}
- **Evaluation Mode:** ${auditResponse.mode === "live" ? `Live Gemini (${auditResponse.model})` : "Demo Mode (deterministic-policy-engine-v1)"}
- **Agent / Identity:** ${name}
- **Posture View:** ${lockdownSimulated ? "Simulated Least-Privilege Target (Lockdown Preview)" : "Current Standing Grants"}
- **Risk Score:** **${effectiveScore} / 100** (${effectiveLevel} — ${lockdownSimulated ? "Target Least-Privilege" : result.leastPrivilegeVerdict})

---

## Executive Summary

${result.identitySummary}

**Blast Radius:** ${result.blastRadiusSummary}

---

## NHI Lifecycle & Hygiene Metadata

| Field | Value | Status |
| --- | --- | --- |
| \`owner_team\` | \`${hygiene.ownerTeam ?? "null"}\` | ${hygiene.isOrphaned ? "FAIL (Orphaned)" : "PASS"} |
| \`credential_type\` | \`${hygiene.credentialType}\` | ${/(static|none_unauth)/i.test(hygiene.credentialType) ? "FAIL (High Risk)" : "PASS"} |
| \`token_ttl_minutes\` | \`${hygiene.tokenTtlMinutes !== null ? hygiene.tokenTtlMinutes : "unset"}\` | ${hygiene.tokenTtlMinutes === null || hygiene.tokenTtlMinutes === 0 || hygiene.tokenTtlMinutes > 60 ? "FAIL (> 60m TTL)" : "PASS"} |
| \`human_in_the_loop\` | \`${hygiene.humanInTheLoop}\` | ${hygiene.humanInTheLoop ? "PASS" : "FAIL (No HITL Gate)"} |

${hygiene.hygieneSummary}

---

## Findings & Threat Traceability

${findingsMd}

---

## Compliance Framework Mappings

${mappingsMd}

---

## Remediated Least-Privilege Manifest (JSON)

\`\`\`json
${result.remediation.remediatedManifestJson}
\`\`\`

## Automated Remediation Script (${result.remediation.format})

\`\`\`${result.remediation.fileExtension === "ps1" ? "powershell" : "json"}
${result.remediation.snippet}
\`\`\`

---

> *Scope Note:* ${result.confidenceNote}
`;

    const blob = new Blob([report], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `sentinel-audit-${slug}-${ts.slice(0, 10)}.md`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast("Downloaded GRC Audit Report (.md).");
  }

  const { result } = auditResponse;
  const isCritical = activeScenario
    ? activeScenario.severity === "critical"
    : result.riskScore >= 45;
  const effectiveCrit = isCritical && !lockdownSimulated;
  const effectiveRedText = effectiveCrit
    ? "var(--signal-red-text)"
    : "var(--signal-green)";
  const effectiveSafe = lockdownSimulated || !isCritical;
  const effectiveScore = lockdownSimulated
    ? 18
    : result.riskScore;
  const effectiveLevel = scoreToLevel(effectiveScore);
  const animatedScore = useAnimatedScore(effectiveScore, POSTURE_SCORE_DURATION_MS);
  const animatedScoreDisplay = Math.max(1, Math.min(100, Math.round(animatedScore)));
  const animatedScoreTone = postureScoreColor(animatedScore);

  const activeFindingTelemetry = useMemo(() => {
    if (lockdownSimulated || !activeFindingId) {
      return { nodes: null as number[] | null, label: null as string | null };
    }
    const idx = result.toxicWarnings.findIndex((w) => w.id === activeFindingId);
    if (idx === -1) {
      return { nodes: null as number[] | null, label: null as string | null };
    }
    const finding = result.toxicWarnings[idx];
    const nodes = mapFindingToTopologyNodes(
      finding,
      activeScenario?.id ?? null,
      idx
    );
    const label =
      lens === "engineer" ? finding.id : finding.businessRiskCategory;
    return { nodes, label };
  }, [
    lockdownSimulated,
    activeFindingId,
    result.toxicWarnings,
    activeScenario?.id,
    lens,
  ]);

  const accentColor = effectiveCrit ? "var(--signal-red)" : "var(--signal-green)";
  const softBg = effectiveCrit ? "var(--signal-red-bg)" : "var(--signal-green-bg)";

  const copy = activeScenario ? activeScenario[lens] : null;
  const activeAsset: HardwareAssetSpec = activeScenario
    ? activeScenario.asset
    : HARDWARE_ASSETS.agentCore;

  const blastTargets: [
    TopologyTarget,
    TopologyTarget,
    TopologyTarget,
    TopologyTarget,
  ] = copy?.blastTargets ?? [
    { short: "Data Scope", exposed: result.scoreBreakdown[0]?.score >= 15 },
    { short: "Egress Path", exposed: result.scoreBreakdown[1]?.score >= 15 },
    { short: "Credentials", exposed: result.scoreBreakdown[2]?.score >= 15 },
    { short: "Approvals", exposed: result.scoreBreakdown[3]?.score >= 15 },
  ];

  const sequenceSteps: [SequenceStep, SequenceStep, SequenceStep] =
    copy?.sequenceSteps ?? [
      {
        step: lens === "plain" ? "STEP ①" : "STAGE ①",
        title: lens === "plain" ? "Custom Input Arrives" : "Custom Manifest Parsed",
        caption: "Your pasted configuration enters the least-privilege policy engine.",
      },
      {
        step: lens === "plain" ? "STEP ②" : "STAGE ②",
        title: lens === "plain" ? "Permissions Checked" : "Effective Scope Analysis",
        caption: `${result.toxicWarnings.length} risk finding${result.toxicWarnings.length === 1 ? "" : "s"} identified across access scopes.`,
      },
      {
        step: lens === "plain" ? "STEP ③" : "STAGE ③",
        title: effectiveCrit
          ? lens === "plain"
            ? "Risky Exit Detected"
            : "Unbounded Blast Radius"
          : lens === "plain"
            ? "Contained Posture"
            : "Egress Bounded",
        caption: result.blastRadiusSummary,
      },
    ];

  // Radar 4 risk pillars (0..100 risk — smaller polygon inside green r=24 target ring = safer!)
  const toRiskPct = (idx: number, fallback: number) => {
    const dim = result.scoreBreakdown[idx];
    return dim ? Math.round((dim.score / dim.maxScore) * 100) : fallback;
  };
  const radarValues = lockdownSimulated
    ? [18, 14, 16, 20]
    : [
        toRiskPct(0, 50),
        toRiskPct(2, 50),
        toRiskPct(1, 50),
        toRiskPct(3, 50),
      ];
  const plainPillarNotes =
    activeScenario?.id === "entra-mail-webhook-sp"
      ? [
          "Reads and edits every inbox instead of one support mailbox.",
          "Uses saved two-year passwords instead of short-lived badges.",
          "Sends inbox events outside without checking the destination.",
          "No team owner listed and no human approval on outgoing mail.",
        ]
      : activeScenario?.id === "mcp-ops-copilot-manifest"
        ? [
            "Can run server commands, edit files, and change live tables.",
            "No sign-in check protects the network connection.",
            "Can reach any outside website and read stored passwords.",
            "No team owner, no safety wall, and no approval step.",
          ]
        : activeScenario?.id === "rag-readonly-sa"
          ? [
              "Only reads approved handbook pages with zero edit access.",
              "Uses short 60-minute badges with zero saved passwords.",
              "Outside internet exits stay blocked by a network fence.",
              "Team owner assigned with active monitoring alerts.",
            ]
          : [
              "Checks how broadly this bot can read or change files.",
              "Checks how long its sign-in keys stay valid.",
              "Checks whether data can leave the company network.",
              "Checks if a team owns it and reviews risky actions.",
            ];

  const lockedPillarNotesPlain = [
    "Locked to approved read-only scope; broad write and admin keys are revoked.",
    "Short 1-hour auto-expiring badges replace all saved passwords.",
    "Outside web exits are blocked by an allowlisted network fence.",
    "Accountable team owner assigned and human approval required on changes.",
  ];
  const lockedPillarNotesEngineer = [
    "Downscoped to minimal read-only bindings; tenant-wide write/exec grants revoked.",
    "Migrated to oidc_federated_ephemeral credentials with <= 60m token_ttl_minutes.",
    "Unverified egress severed; outbound traffic restricted to explicit allowlist / VPC-SC.",
    "Accountable owner_team assigned with human_in_the_loop: true and SIEM alerting.",
  ];

  const pillarRows = [
    {
      name: lens === "plain" ? "Data Reach" : "Privilege Scope",
      score: radarValues[0],
      desc: lockdownSimulated
        ? lens === "plain"
          ? lockedPillarNotesPlain[0]
          : lockedPillarNotesEngineer[0]
        : lens === "plain"
          ? plainPillarNotes[0]
          : result.scoreBreakdown[0]?.rationale ||
            "Evaluates read/write/delete breadth.",
    },
    {
      name: lens === "plain" ? "Key Safety" : "Secret Hygiene",
      score: radarValues[1],
      desc: lockdownSimulated
        ? lens === "plain"
          ? lockedPillarNotesPlain[1]
          : lockedPillarNotesEngineer[1]
        : lens === "plain"
          ? plainPillarNotes[1]
          : result.scoreBreakdown[2]?.rationale ||
            "Checks credential_type and token_ttl_minutes.",
    },
    {
      name: lens === "plain" ? "Outside Exit" : "Egress Control",
      score: radarValues[2],
      desc: lockdownSimulated
        ? lens === "plain"
          ? lockedPillarNotesPlain[2]
          : lockedPillarNotesEngineer[2]
        : lens === "plain"
          ? plainPillarNotes[2]
          : result.scoreBreakdown[1]?.rationale ||
            "Checks webhooks, SSRF exposure, and VPC perimeter.",
    },
    {
      name: lens === "plain" ? "Human Check" : "HITL Guardrails",
      score: radarValues[3],
      desc: lockdownSimulated
        ? lens === "plain"
          ? lockedPillarNotesPlain[3]
          : lockedPillarNotesEngineer[3]
        : lens === "plain"
          ? plainPillarNotes[3]
          : result.scoreBreakdown[3]?.rationale ||
            "Checks owner_team, human_in_the_loop, and SIEM alerts.",
    },
  ];
  const safetyDimensions: [
    { label: string; riskScore: number },
    { label: string; riskScore: number },
    { label: string; riskScore: number },
    { label: string; riskScore: number },
  ] = [
    { label: lens === "plain" ? "Data Reach" : "SCOPE", riskScore: radarValues[0] },
    { label: lens === "plain" ? "Key Safety" : "AUTH", riskScore: radarValues[1] },
    { label: lens === "plain" ? "Outside Exit" : "EGRESS", riskScore: radarValues[2] },
    { label: lens === "plain" ? "Human Check" : "HITL", riskScore: radarValues[3] },
  ];

  // Compliance 2×2 grid matching FIG 6
  const owaspPass =
    lockdownSimulated ||
    !result.controlMappings.some(
      (m) => m.framework === "OWASP LLM Top 10" && m.status === "Gap"
    );
  const nistPass =
    lockdownSimulated ||
    !result.controlMappings.some(
      (m) => m.framework === "NIST AI RMF" && m.status === "Gap"
    );
  const isoPass = lockdownSimulated || result.riskScore < 45;
  const socPass = lockdownSimulated || result.riskScore < 45;

  const complianceCards = [
    {
      code: lens === "plain" ? "BOT POWER LIMIT" : "OWASP LLM06",
      title: lens === "plain" ? "Excessive Bot Power" : "Excessive Agency",
      pass: owaspPass,
      owaspTag: "OWASP LLM06:2025",
      mitreTag: "MITRE AML.T0054",
      desc:
        lens === "plain"
          ? owaspPass
            ? "This bot stays within safe, read-only limits."
            : "This bot can edit, send, or run commands without asking a human first."
          : owaspPass
            ? "Read-only scoping and HITL gates bound autonomous tool invocation."
            : "Write, send, or exec capabilities run without least-privilege scoping or HITL confirmation.",
    },
    {
      code: lens === "plain" ? "TRICK-PROOFING" : "OWASP LLM01",
      title: lens === "plain" ? "Trick Instructions" : "Prompt Injection",
      pass: owaspPass,
      owaspTag: "OWASP LLM01:2025",
      mitreTag: "MITRE AML.T0051",
      desc:
        lens === "plain"
          ? owaspPass
            ? "Strict fences stop sneaky messages from leaking company data."
            : "A hidden command inside an email or webpage could steer this bot."
          : owaspPass
            ? "Trust-boundary tagging and blocked egress contain indirect prompt injection."
            : "Untrusted input shares execution context with privileged tools or external egress.",
    },
    {
      code: lens === "plain" ? "DATA FENCES" : "NIST AI RMF",
      title:
        lens === "plain"
          ? "Access Boundaries"
          : "MANAGE 2.2 · Containment",
      pass: nistPass,
      owaspTag: "OWASP LLM02:2025",
      mitreTag: "MITRE AML.T0025",
      desc:
        lens === "plain"
          ? nistPass
            ? "Folder locks and a named team owner keep access contained."
            : "Missing folder limits, team ownership, or approval checkpoints."
          : nistPass
            ? "Least-privilege IAM conditions, VPC-SC boundaries, and owner reviews are active."
            : "Missing scoped RBAC/IAM isolation, accountable owner_team, or HITL boundaries.",
    },
    {
      code: lens === "plain" ? "KEYS & LOGS" : "ISO 42001 / SOC 2",
      title:
        lens === "plain" ? "Key Hygiene & Logs" : "A.6.2 · CC6.1 Access",
      pass: isoPass && socPass,
      owaspTag: "OWASP LLM03:2025",
      mitreTag: "MITRE AML.T0048",
      desc:
        lens === "plain"
          ? isoPass && socPass
            ? "Short auto-expiring badges and activity logs keep audits clean."
            : "Long-lived passwords or missing activity logs will flag in an audit."
          : isoPass && socPass
            ? "Ephemeral OIDC tokens (<= 60m) and SIEM audit forwarding satisfy CC6 & ISO controls."
            : "Static long-lived secrets or missing telemetry trigger CC6.1 / A.6.2 exceptions.",
    },
  ];

  // Deduplicated OWASP LLM Top 10 & MITRE ATLAS tags for Security Engineer Spec header strip
  const heroFrameworkTags = useMemo(() => {
    const seen = new Set<string>();
    const tags: { kind: "OWASP" | "MITRE"; label: string }[] = [];
    for (const w of result.toxicWarnings) {
      const owaspShort = w.owaspTag.split(":")[0]?.trim() || w.owaspTag;
      const mitreShort = w.mitreAtlasTag.split(":")[0]?.trim() || w.mitreAtlasTag;
      if (!seen.has(`OWASP:${owaspShort}`)) {
        seen.add(`OWASP:${owaspShort}`);
        tags.push({ kind: "OWASP", label: `OWASP ${owaspShort}` });
      }
      if (!seen.has(`MITRE:${mitreShort}`)) {
        seen.add(`MITRE:${mitreShort}`);
        tags.push({ kind: "MITRE", label: `MITRE ${mitreShort}` });
      }
    }
    return tags.slice(0, 6);
  }, [result.toxicWarnings]);

  // Crisp plain-English finding summaries so Plain English cards stay jargon-free
  const plainFindingCopy = (w: AuditResult["toxicWarnings"][number]) => {
    if (w.businessRiskCategory === "Data Theft Risk") {
      return {
        headline: "Private data can leak outside",
        summary:
          "Cut the unapproved outside web link and limit this bot to one approved folder or mailbox.",
      };
    }
    if (w.businessRiskCategory === "Unauthorized Actions") {
      return {
        headline: "Bot can change or send data without asking",
        summary:
          "Turn off automatic edit and send powers, and require a human click before any risky change.",
      };
    }
    if (w.businessRiskCategory === "Over-Broad Access") {
      return {
        headline: "Bot opens far more company rooms than needed",
        summary:
          "Remove access to shared drives and staff lists that this bot does not need for its job.",
      };
    }
    if (
      w.businessRiskCategory === "Orphaned Access & Weak Keys" ||
      w.businessRiskCategory === "Weak Key Protection"
    ) {
      return {
        headline: "No named owner and long-lived saved passwords",
        summary:
          "Assign a responsible team and swap long-lived passwords for auto-expiring 1-hour badges.",
      };
    }
    if (w.businessRiskCategory === "Full Server Takeover") {
      return {
        headline: "Bot can run raw commands on live servers",
        summary:
          "Remove direct terminal access and require a secure sign-in check on every request.",
      };
    }
    if (w.businessRiskCategory === "Password & Data Theft") {
      return {
        headline: "Bot can read saved passwords and reach any site",
        summary:
          "Block access to stored passwords and restrict web calls to an approved allowlist.",
      };
    }
    if (w.businessRiskCategory === "Live Data Destruction") {
      return {
        headline: "Bot can edit or erase live database tables",
        summary:
          "Switch the bot to a read-only database copy and require human review for changes.",
      };
    }
    if (w.businessRiskCategory === "Unreviewed Code Changes") {
      return {
        headline: "Bot can overwrite files and ship unreviewed code",
        summary:
          "Assign a team owner, lock files to read-only, and require human review before merging code.",
      };
    }
    if (w.businessRiskCategory === "Configuration Drift Watch") {
      return {
        headline: "Keep folder boundary checks tested in updates",
        summary:
          "Add an automated check so future updates cannot widen access beyond approved pages.",
      };
    }
    if (w.businessRiskCategory === "Content Integrity Watch") {
      return {
        headline: "Verify documents before publishing to the bot",
        summary:
          "Keep source tagging on so approved handbook pages stay checked for hidden instructions.",
      };
    }
    return {
      headline: w.businessRiskCategory,
      summary: w.recommendation,
    };
  };

  const activePolicyCode =
    policyTab === "json"
      ? result.remediation.remediatedManifestJson
      : policyTab === "rego"
        ? buildOpaRegoPolicy(result.remediation.remediatedManifestJson)
        : buildMcpGuardrailPolicy(result.remediation.remediatedManifestJson);

  const removedPills = result.remediation.removedPermissions;
  const keptPills = result.remediation.retainedPermissions;
  const displayRemovedPills =
    lens === "plain" && activeScenario?.plain.plainRemoved
      ? activeScenario.plain.plainRemoved
      : removedPills;
  const displayKeptPills =
    lens === "plain" && activeScenario?.plain.plainKept
      ? activeScenario.plain.plainKept
      : keptPills;

  // Single source of truth for standing vs. target key/scope counts across Steps 3 & 5
  const targetGrantCount = Math.max(1, keptPills.length);
  const standingGrantCount = isCritical
    ? removedPills.length + keptPills.length
    : targetGrantCount;
  const effectiveGrantCount = lockdownSimulated
    ? targetGrantCount
    : standingGrantCount;
  const unusedGrantCount = Math.max(0, effectiveGrantCount - targetGrantCount);
  const unusedGrantPct = Math.round(
    (unusedGrantCount / Math.max(1, effectiveGrantCount)) * 100
  );
  const usedGrantPct = 100 - unusedGrantPct;

  const exposedCount = lockdownSimulated
    ? 0
    : blastTargets.filter((t) => t.exposed).length;

  return (
    <div className="min-h-screen bg-[var(--canvas)] pb-20 text-[var(--ink)] antialiased">
      {/* Skip Navigation Link for Keyboard Accessibility */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-xl focus:px-4 focus:py-2 focus:font-ui focus:text-xs focus:font-semibold focus:shadow-lg focus:outline-2 focus:outline-offset-2"
        style={{
          backgroundColor: "var(--ink)",
          color: "var(--surface)",
        }}
      >
        Skip to main content
      </a>

      {/* TOP NAVIGATION BAR (sticky on tablet/desktop only so mobile keeps full viewport height) */}
      <header className="z-40 border-b border-[var(--hairline)] bg-[var(--canvas)]/90 backdrop-blur-md md:sticky md:top-0">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2.5 px-4 py-2.5 sm:gap-4 sm:px-6 sm:py-3 lg:px-8">
          {/* Brand Identity */}
          <div className="flex items-center gap-2.5 sm:gap-3">
            <div
              className="flex h-8 w-8 items-center justify-center rounded-xl shadow-xs sm:h-9 sm:w-9"
              style={{ backgroundColor: "var(--ink)", color: "var(--surface)" }}
            >
              <Box className="h-4 w-4 sm:h-5 sm:w-5" aria-hidden="true" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-heading text-base font-bold tracking-tight">
                  SENTINEL
                </span>
                <span className="rounded-full border border-[var(--hairline)] bg-[var(--surface-birch)] px-2 py-0.5 font-mono text-[10px] font-semibold text-[var(--ink-secondary)]">
                  NHI MANUAL 5.0
                </span>
              </div>
              <p className="hidden font-ui text-xs text-[var(--ink-secondary)] sm:block">
                {lens === "plain"
                  ? "Plain-language safety audit for AI bots"
                  : "Least-privilege review for NHIs & MCP tools"}
              </p>
            </div>
          </div>

          {/* Audience Lens Switcher */}
          <div className="segmented-pill order-3 flex w-full items-center sm:order-none sm:w-auto" role="group" aria-label="Audience lens">
            <button
              type="button"
              onClick={() => setLens("plain")}
              aria-pressed={lens === "plain"}
              className={`segmented-item min-h-[34px] flex-1 cursor-pointer px-3 py-1 font-ui text-xs font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)] sm:flex-none sm:px-3.5 sm:py-1.5 md:min-h-0 ${
                lens === "plain"
                  ? "segmented-item-active"
                  : "text-[var(--ink-birch-secondary)] hover:text-[var(--ink)]"
              }`}
            >
              Plain English Guide
            </button>
            <button
              type="button"
              onClick={() => setLens("engineer")}
              aria-pressed={lens === "engineer"}
              className={`segmented-item min-h-[34px] flex-1 cursor-pointer px-3 py-1 font-ui text-xs font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)] sm:flex-none sm:px-3.5 sm:py-1.5 md:min-h-0 ${
                lens === "engineer"
                  ? "segmented-item-active"
                  : "text-[var(--ink-birch-secondary)] hover:text-[var(--ink)]"
              }`}
            >
              Security Engineer Spec
            </button>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            {liveConfigured ? (
              <button
                type="button"
                onClick={() => setForceDemo((d) => !d)}
                title={`Model: ${modelName}`}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--hairline)] bg-[var(--surface)] px-2.5 py-1.5 font-ui text-xs font-semibold shadow-xs transition-colors hover:border-[var(--hairline-strong)] sm:px-3"
              >
                {forceDemo ? (
                  <>
                    <FlaskConical className="h-3.5 w-3.5" aria-hidden="true" />
                    Demo
                  </>
                ) : (
                  <>
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    Live AI
                  </>
                )}
              </button>
            ) : null}

            <button
              type="button"
              onClick={runAudit}
              disabled={!jsonCheck.valid || isAuditing}
              className="min-h-[34px] cursor-pointer rounded-xl border border-[var(--hairline)] bg-[var(--surface)] px-2.5 py-1 font-ui text-xs font-semibold shadow-xs transition-colors hover:border-[var(--hairline-strong)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)] disabled:opacity-45 sm:px-3.5 sm:py-1.5 md:min-h-0"
            >
              {isAuditing ? "Checking..." : "Re-Check"}
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === "light" ? "Titanium Dark" : "Nordic Light"} theme`}
              className="min-h-[34px] cursor-pointer rounded-xl border border-[var(--hairline)] bg-[var(--surface)] px-2.5 py-1 font-ui text-xs font-semibold shadow-xs transition-colors hover:border-[var(--hairline-strong)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)] sm:px-3.5 sm:py-1.5 md:min-h-0"
            >
              {theme === "light" ? "Titanium Dark" : "Nordic Light"}
            </button>
          </div>
        </div>
      </header>

      <main
        id="main-content"
        className="mx-auto max-w-7xl space-y-6 px-4 pt-5 sm:space-y-7 sm:px-6 sm:pt-6 lg:px-8"
      >
        {/* ENTERPRISE FLEET POSTURE BAR — restrained monochrome telemetry */}
        <section
          aria-label="Enterprise NHI fleet posture overview"
          className="nordic-card px-4 py-3 sm:px-6 sm:py-3.5"
        >
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-5">
              <div>
                <div className="arch-eyebrow">
                  {lens === "plain" ? "AI Bots Tracked" : "Discovered NHIs"}
                </div>
                <div className="mt-0.5 flex items-baseline gap-1.5">
                  <span className="font-heading text-xl font-bold tabular-nums text-[var(--ink)] sm:text-2xl">
                    42
                  </span>
                  <span className="font-mono text-[10px] text-[var(--ink-secondary)]">
                    {lens === "plain" ? "active" : "fleet"}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => selectScenario("entra-mail-webhook-sp")}
                className="group cursor-pointer rounded-lg px-1.5 py-0.5 text-left transition-colors hover:bg-[var(--surface-birch)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)]"
              >
                <div className="arch-eyebrow">
                  {lens === "plain" ? "Risky Chains" : "Toxic Combos"}
                </div>
                <div className="mt-0.5 flex items-baseline gap-1.5">
                  <span className="font-heading text-xl font-bold tabular-nums text-[var(--ink)] sm:text-2xl">
                    6
                  </span>
                  <span className="font-mono text-[10px] text-[var(--ink-secondary)] underline-offset-2 group-hover:underline">
                    inspect
                  </span>
                </div>
              </button>

              <button
                type="button"
                onClick={() => selectScenario("mcp-ops-copilot-manifest")}
                className="group cursor-pointer rounded-lg px-1.5 py-0.5 text-left transition-colors hover:bg-[var(--surface-birch)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)]"
              >
                <div className="arch-eyebrow">
                  {lens === "plain" ? "No Owner Listed" : "Orphaned NHIs"}
                </div>
                <div className="mt-0.5 flex items-baseline gap-1.5">
                  <span className="font-heading text-xl font-bold tabular-nums text-[var(--ink)] sm:text-2xl">
                    11
                  </span>
                  <span className="font-mono text-[10px] text-[var(--ink-secondary)] underline-offset-2 group-hover:underline">
                    inspect
                  </span>
                </div>
              </button>

              <button
                type="button"
                onClick={() => selectScenario("entra-mail-webhook-sp")}
                className="group cursor-pointer rounded-lg px-1.5 py-0.5 text-left transition-colors hover:bg-[var(--surface-birch)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)]"
              >
                <div className="arch-eyebrow">
                  {lens === "plain" ? "Unused Keys" : "Unused Scopes"}
                </div>
                <div className="mt-0.5 flex items-baseline gap-1.5">
                  <span className="font-heading text-xl font-bold tabular-nums text-[var(--ink)] sm:text-2xl">
                    78%
                  </span>
                  <span className="font-mono text-[10px] text-[var(--ink-secondary)]">
                    30d avg
                  </span>
                </div>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 border-t border-[var(--hairline)] pt-2.5 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-5">
              <span className="arch-eyebrow mr-1">
                Quick Jump
              </span>
              {[
                {
                  id: "entra-mail-webhook-sp",
                  label: lens === "plain" ? "Email" : "Email SP",
                },
                {
                  id: "mcp-ops-copilot-manifest",
                  label: lens === "plain" ? "Coding" : "Ops MCP",
                },
                {
                  id: "rag-readonly-sa",
                  label: lens === "plain" ? "Handbook" : "RAG SA",
                },
              ].map((pill) => {
                const active = selectedId === pill.id;
                return (
                  <button
                    key={pill.id}
                    type="button"
                    onClick={() => selectScenario(pill.id)}
                    aria-pressed={active}
                    className="min-h-[32px] cursor-pointer whitespace-nowrap rounded-[4px] border px-2.5 py-1 font-mono text-[11px] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)] md:min-h-0"
                    style={
                      active
                        ? {
                            backgroundColor: "var(--ink)",
                            color: "var(--surface)",
                            borderColor: "var(--ink)",
                          }
                        : {
                            backgroundColor: "var(--surface-birch)",
                            color: "var(--ink)",
                            borderColor: "var(--hairline)",
                          }
                    }
                  >
                    {pill.label}
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* STEP 1: CHOOSE AN AI BOT TO INSPECT */}
        <section>
          <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 px-1">
            <div className="flex items-center gap-2">
              <span className="step-pin">1</span>
              <span className="font-ui text-xs font-semibold uppercase tracking-wider text-[var(--ink-secondary)]">
                {lens === "plain" ? "Choose an AI Bot" : "Select Identity Manifest"}
              </span>
            </div>
            <span className="arch-eyebrow">
              {lens === "plain"
                ? "PLAIN ENGLISH · BUSINESS RISK VIEW"
                : "ENGINEER SPEC · IAM / GRC VIEW"}
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 lg:grid-cols-4">
            {SCENARIO_LIST.map((s) => {
              const sCopy = s[lens];
              const isActive = s.id === selectedId;
              const isCrit = s.severity === "critical";
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => selectScenario(s.id)}
                  aria-pressed={isActive}
                  className={`scenario-tile flex min-h-[132px] cursor-pointer flex-col justify-between gap-3 p-4 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)] sm:min-h-[144px] sm:p-5 ${
                    isActive ? "scenario-tile-active" : ""
                  }`}
                >
                  <div className="flex w-full items-center justify-between gap-2">
                    <span className="arch-eyebrow whitespace-nowrap">
                      {s.caseCode}
                    </span>
                    <span
                      className={`shrink-0 px-2.5 py-0.5 text-[10.5px] uppercase ${
                        isCrit ? "status-pill-fail" : "status-pill-safe"
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className={
                          isCrit ? "status-pill-dot-fail" : "status-pill-dot-safe"
                        }
                      />
                      {sCopy.tabBadge}
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <Image
                      src={s.asset.src}
                      alt={s.asset.alt}
                      width={52}
                      height={52}
                      loading="eager"
                      className="hardware-icon-float h-12 w-12 shrink-0 object-contain select-none sm:h-13 sm:w-13"
                    />
                    <div className="min-w-0">
                      <div className="font-heading text-base font-bold leading-snug tracking-tight">
                        {sCopy.tabTitle}
                      </div>
                      <div className="mt-0.5 font-ui text-xs leading-snug text-[var(--ink-secondary)]">
                        {sCopy.tabSub}
                      </div>
                    </div>
                  </div>
                </button>
              );
            })}

            {/* 4th Card: Custom JSON */}
            <button
              type="button"
              onClick={() => selectScenario(CUSTOM_ID)}
              aria-pressed={selectedId === CUSTOM_ID}
              className={`scenario-tile flex min-h-[132px] cursor-pointer flex-col justify-between gap-3 p-4 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)] sm:min-h-[144px] sm:p-5 ${
                selectedId === CUSTOM_ID ? "scenario-tile-active" : ""
              }`}
              style={{ borderStyle: selectedId === CUSTOM_ID ? "solid" : "dashed" }}
            >
              <div className="flex w-full items-center justify-between gap-2">
                <span className="arch-eyebrow whitespace-nowrap">
                  CUSTOM JSON
                </span>
                <span className="rounded-full border border-[var(--hairline)] bg-[var(--surface-birch)] px-2.5 py-0.5 font-ui text-xs font-semibold text-[var(--ink-secondary)]">
                  Editable
                </span>
              </div>
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-[var(--hairline)] bg-[var(--surface-birch)] sm:h-13 sm:w-13">
                  <Braces className="h-5 w-5 text-[var(--ink-secondary)]" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <div className="font-heading text-base font-bold leading-snug tracking-tight">
                    {lens === "plain" ? "Custom Bot JSON" : "Custom Manifest"}
                  </div>
                  <div className="mt-0.5 font-ui text-xs leading-snug text-[var(--ink-secondary)]">
                    {lens === "plain"
                      ? "Check any account or agent setup"
                      : "Audit raw JSON via /api/audit"}
                  </div>
                </div>
              </div>
            </button>
          </div>
        </section>

        {/* Notice banner for fallback or edited JSON */}
        {(auditResponse.fallbackFromLiveError || isResultStale) && (
          <div
            className="rounded-2xl border px-4 py-2.5 font-ui text-xs font-medium"
            style={{
              backgroundColor: "var(--signal-amber-bg)",
              borderColor: "var(--signal-amber-border)",
              color: "var(--ink)",
            }}
          >
            {auditResponse.fallbackFromLiveError
              ? auditResponse.notice
              : "Manifest edited — click Re-Check in the header or Run Audit below to refresh this verdict."}
          </div>
        )}

        {/* HERO VERDICT + FIG 1 3D ACCESS TOPOLOGY (grounded card, FIG 1 leads dynamically) */}
        <section
          className={`nordic-card relative ${
            flashedCard?.key === "hero-verdict"
              ? flashedCard.tone === "fail"
                ? "card-accent-flash-fail"
                : "card-accent-flash-safe"
              : ""
          }`}
        >
          {scanTick > 0 && (
            <div
              key={scanTick}
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 overflow-hidden rounded-[22px]"
            >
              <div
                className="sweep-active absolute top-0 bottom-0 z-30 w-0.5"
                style={{ backgroundColor: "var(--signal-red)" }}
              />
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12">
            {/* Left 7 Cols: Quiet Confidence Verdict */}
            <div className="flex min-w-0 flex-col justify-between gap-5 rounded-t-[20px] border-b border-[var(--hairline)] p-6 sm:p-7 lg:col-span-7 lg:rounded-l-[20px] lg:rounded-tr-none lg:border-r lg:border-b-0">
              <div className="space-y-3.5">
                <div className="flex flex-wrap items-center gap-3">
                  <Image
                    src={activeAsset.src}
                    alt={activeAsset.alt}
                    width={44}
                    height={44}
                    loading="eager"
                    className="hardware-icon-float h-11 w-11 shrink-0 object-contain select-none"
                  />
                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      key={
                        effectiveCrit
                          ? "hero-pill-fail"
                          : `hero-pill-safe-${lockdownTransitionEpoch}`
                      }
                      type="button"
                      onClick={() =>
                        effectiveCrit
                          ? handleFailPillAction(
                              "hero-verdict",
                              copy?.tabTitle || customDisplayName,
                              true
                            )
                          : handleSafePillAction(
                              "hero-verdict",
                              copy?.tabTitle || customDisplayName
                            )
                      }
                      className={`status-pill-interactive px-3 py-1 text-[11px] uppercase focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)] ${
                        effectiveCrit
                          ? "status-pill-fail"
                          : "status-pill-safe status-pill-shimmer"
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className={
                          effectiveCrit
                            ? "status-pill-dot-fail"
                            : "status-pill-dot-safe"
                        }
                      />
                      {lockdownSimulated
                        ? lens === "plain"
                          ? "SAFE · Lockdown Preview"
                          : "SAFE · Least-Privilege Active"
                        : copy?.verdictBadge || `${effectiveLevel} · ${result.leastPrivilegeVerdict}`}
                    </button>
                    <span className="arch-eyebrow">
                      {copy?.dossierCode || `CUSTOM // ${customDisplayName}`}
                    </span>
                  </div>
                </div>

                <h1 className="font-heading text-[24px] leading-[1.15] font-bold tracking-tight sm:text-[31px]">
                  {lockdownSimulated
                    ? lens === "plain"
                      ? "Extra keys are removed and outside exits stay sealed."
                      : "Target least-privilege posture: read-only bindings with perimeter egress lock."
                    : copy?.headline ||
                      (lens === "plain"
                        ? result.riskScore >= 60
                          ? "This custom setup has wide-open access that should be trimmed before launch."
                          : result.riskScore >= 30
                            ? "This custom setup needs tighter limits on keys or outside access."
                            : "This custom setup looks contained with minimal detected risk."
                        : `Custom manifest "${customDisplayName}" flagged ${result.toxicWarnings.length} risk ${result.toxicWarnings.length === 1 ? "finding" : "findings"}.`)}
                </h1>

                <p className="max-w-2xl text-[15px] leading-relaxed text-[var(--ink-secondary)]">
                  {lockdownSimulated
                    ? lens === "plain"
                      ? "No risky permissions or unverified outside links remain active in this preview."
                      : "All excessive scopes, static credentials, and unverified egress paths are removed in target state."
                    : copy?.subcopy || result.blastRadiusSummary}
                </p>

                {/* OWASP LLM Top 10 & MITRE ATLAS Control Tag Strip in Security Engineer Spec mode */}
                {lens === "engineer" && heroFrameworkTags.length > 0 && (
                  <div
                    className="flex flex-wrap items-center gap-1.5"
                    aria-label="Mapped OWASP LLM Top 10 and MITRE ATLAS controls"
                  >
                    {heroFrameworkTags.map((tag) => (
                      <span
                        key={tag.label}
                        className="rounded-[4px] border border-[var(--hairline)] bg-[var(--surface-birch)] px-2 py-0.5 font-mono text-[10px] font-semibold text-[var(--ink-secondary)]"
                      >
                        {tag.label}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Apple Health-Inspired Telemetry Footer */}
              <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[var(--hairline)] pt-4 sm:gap-5">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-3 sm:gap-5">
                  <RiskGauge
                    score={effectiveScore}
                    animatedScore={animatedScore}
                    level={effectiveLevel}
                  />
                  <div>
                    <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-[var(--ink-secondary)]">
                      <span
                        aria-hidden="true"
                        className="mechanical-spring h-1.5 w-1.5 rounded-full transition-colors duration-[220ms]"
                        style={{ backgroundColor: animatedScoreTone }}
                      />
                      <span>RISK SCORE</span>
                    </div>
                    <div className="flex items-baseline gap-1">
                      <span className="font-heading text-3xl font-bold tabular-nums">
                        {animatedScoreDisplay}
                      </span>
                      <span className="font-mono text-xs text-[var(--ink-secondary)]">
                        / 100
                      </span>
                    </div>
                  </div>
                  <div className="hidden h-9 w-px bg-[var(--hairline)] sm:block" />
                  <div>
                    <div className="font-mono text-[10px] uppercase tracking-wider text-[var(--ink-secondary)]">
                      {copy?.blastLabel ||
                        (lens === "plain" ? "EXPOSED SYSTEMS" : "BLAST RADIUS")}
                    </div>
                    <div
                      className="font-heading text-base font-bold sm:whitespace-nowrap sm:text-lg"
                      style={{ color: effectiveRedText }}
                    >
                      {lockdownSimulated
                        ? lens === "plain"
                          ? "0 of 4 Rooms Open"
                          : "0 of 4 Planes Exposed"
                        : copy?.blastValue ||
                          `${exposedCount} of 4 ${lens === "plain" ? "Rooms Open" : "Planes Exposed"}`}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    fixSectionRef.current?.scrollIntoView({ behavior: "smooth" })
                  }
                  className="min-h-[42px] cursor-pointer rounded-full px-5 py-2.5 font-ui text-xs font-semibold shadow-xs transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)] md:min-h-0"
                  style={{
                    backgroundColor: "var(--ink)",
                    color: "var(--surface)",
                  }}
                >
                  {lens === "plain"
                    ? "See How to Lock It Down ↓"
                    : "Jump to Lockdown Policy ↓"}
                </button>
              </div>
            </div>

            {/* Right 5 Cols: Warm Birch FIG 1 3D Plinth Column */}
            <div className="flex min-w-0 flex-col justify-between rounded-b-[20px] bg-[var(--surface-birch)] p-6 lg:col-span-5 lg:rounded-r-[20px] lg:rounded-bl-none">
              <div className="mb-3 flex items-center justify-between">
                <span className="arch-eyebrow !text-[var(--ink)]">
                  FIG 1 · ACCESS TOPOLOGY
                </span>
                <span
                  className="font-mono text-[11px] font-semibold"
                  style={{ color: effectiveRedText }}
                >
                  {lockdownSimulated
                    ? "All Sealed"
                    : copy?.blastLegend || `${exposedCount} Exposed`}
                </span>
              </div>

              <div className="min-h-[300px]">
                <AccessTopologyFigure
                  targets={blastTargets}
                  attackChain={
                    activeScenario?.id === "entra-mail-webhook-sp"
                      ? [0, 1, 3]
                      : activeScenario?.id === "mcp-ops-copilot-manifest"
                        ? [3, 0, 2]
                        : !effectiveSafe
                          ? [0, 1]
                          : []
                  }
                  highlightedNodes={activeFindingTelemetry.nodes}
                  activeFindingLabel={activeFindingTelemetry.label}
                  transitionEpoch={lockdownTransitionEpoch}
                  isCritical={isCritical}
                  lockdownSimulated={lockdownSimulated}
                  isDark={isDark}
                />
              </div>

              {/* Multi-Hop Toxic Attack Chain Strip */}
              {effectiveCrit && (
                <div
                  className="mt-3 rounded-[6px] border px-3 py-2 font-mono text-[10.5px] font-semibold"
                  style={{
                    backgroundColor: "var(--signal-red-bg)",
                    borderColor: "var(--signal-red-border)",
                    color: "var(--signal-red-text)",
                  }}
                >
                  <span className="mr-1.5 uppercase opacity-80">
                    Toxic Path:
                  </span>
                  {activeScenario?.id === "entra-mail-webhook-sp"
                    ? lens === "plain"
                      ? "Email → All Inboxes → Outside Web"
                      : "SMTP → Mail.ReadWrite → Ext Webhook"
                    : activeScenario?.id === "mcp-ops-copilot-manifest"
                      ? lens === "plain"
                        ? "Open Port → Host Shell → Live DB"
                        : "Unauth SSE → execute_shell → Prod DDL"
                      : lens === "plain"
                        ? "Broad Read → Unchecked Exit"
                        : "Over-Scoped Role → External Egress"}
                </div>
              )}

              <p className="mt-3 font-ui text-xs leading-relaxed text-[var(--ink-birch-secondary)]">
                {copy?.orbitalCaption ||
                  "Dashed red pathways show active read/write connections available without human approval."}
              </p>
            </div>
          </div>
        </section>

        {/* STEP 2: FIG 2 · 3-PANEL ISOMETRIC SEQUENCE DIAGRAM */}
        <section className="nordic-card p-6 sm:p-8">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-[var(--hairline)] pb-5">
            <div className="flex items-center gap-3">
              <span className="step-pin">2</span>
              <div>
                <span className="arch-eyebrow block">
                  FIG 2 · SEQUENCE DIAGRAM
                </span>
                <h2 className="font-heading text-xl font-bold sm:text-2xl">
                  {copy?.storyboardTitle ||
                    (lens === "plain"
                      ? "Trace the Risk Path"
                      : "Analyze Blast-Radius Flow")}
                </h2>
              </div>
            </div>
            <span className="arch-eyebrow rounded-full border border-[var(--hairline)] bg-[var(--surface-birch)] px-3 py-1">
              {lens === "plain"
                ? "3-STEP STORY"
                : effectiveCrit
                  ? "3-STAGE KILL-CHAIN"
                  : "VERIFIED FLOW"}
            </span>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            {sequenceSteps.map((step, idx) => (
              <article
                key={step.step}
                className="nordic-subcard flex flex-col justify-between gap-4 p-5"
              >
                <SequenceIllustration
                  index={idx as 0 | 1 | 2}
                  isCritical={effectiveCrit}
                  isDark={isDark}
                />
                <div>
                  <div className="inline-flex items-center gap-1.5 font-mono text-[10.5px] font-bold tracking-[0.06em] text-[var(--ink-secondary)]">
                    <span
                      aria-hidden="true"
                      className="h-1.5 w-1.5 rounded-full"
                      style={{ backgroundColor: accentColor }}
                    />
                    {step.step}
                  </div>
                  <h3 className="mt-1 font-heading text-lg font-bold">
                    {step.title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-[var(--ink-secondary)]">
                    {step.caption}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* STEPS 3–6: TWO-COLUMN HARDWARE KEYCHAIN & REMEDIATION */}
        <div className="grid grid-cols-1 items-start gap-7 lg:grid-cols-12">
          {/* LEFT 5 COLS: STEP 3 / FIG 3 · ASSIGNED KEYS (sticky on desktop to eliminate empty column whitespace) */}
          <aside
            ref={inventoryRef}
            className="nordic-card min-w-0 space-y-5 p-6 sm:p-7 lg:sticky lg:top-[84px] lg:col-span-5"
          >
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--hairline)] pb-4">
              <div className="flex min-w-0 items-center gap-2.5">
                <span className="step-pin">3</span>
                <Image
                  src={HARDWARE_ASSETS.keyToken.src}
                  alt={HARDWARE_ASSETS.keyToken.alt}
                  width={40}
                  height={40}
                  className="hardware-icon-float h-10 w-10 shrink-0 object-contain select-none"
                />
                <div className="min-w-0">
                  <span className="arch-eyebrow block">
                    FIG 3 · ASSIGNED KEYS
                  </span>
                  <h2 className="font-heading text-xl font-bold leading-snug sm:text-2xl">
                    {lens === "plain"
                      ? "Inspect Assigned Keys"
                      : "Audit Credentials & Scopes"}
                  </h2>
                </div>
              </div>

              <div className="segmented-pill flex shrink-0 items-center" role="group" aria-label="Inventory view">
                <button
                  type="button"
                  onClick={() => setLeftPane("summary")}
                  aria-pressed={leftPane === "summary"}
                  className={`segmented-item min-h-[36px] cursor-pointer px-3 py-1 font-ui text-[11px] font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)] md:min-h-0 md:px-2.5 ${
                    leftPane === "summary"
                      ? "segmented-item-active"
                      : "text-[var(--ink-birch-secondary)] hover:text-[var(--ink)]"
                  }`}
                >
                  Summary
                </button>
                <button
                  type="button"
                  onClick={() => setLeftPane("json")}
                  aria-pressed={leftPane === "json"}
                  className={`segmented-item min-h-[36px] cursor-pointer px-3 py-1 font-ui text-[11px] font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)] md:min-h-0 md:px-2.5 ${
                    leftPane === "json"
                      ? "segmented-item-active"
                      : "text-[var(--ink-birch-secondary)] hover:text-[var(--ink)]"
                  }`}
                >
                  JSON
                </button>
              </div>
            </div>

            {leftPane === "summary" ? (
              <div className="space-y-5">
                {/* Interactive 3D Dual-State Containment Chamber */}
                <ContainmentChamber3D
                  isExposed={effectiveCrit}
                  lens={lens}
                  transitionEpoch={lockdownTransitionEpoch}
                  isDark={isDark}
                />

                {/* Bot Passport Card — elevated floating plinth */}
                <div className="floating-plinth flex items-center justify-between gap-4 bg-[var(--surface-birch)] p-4">
                  <div className="flex min-w-0 items-center gap-3.5">
                    <div className="flex h-13 w-13 shrink-0 items-center justify-center rounded-2xl border border-[var(--hairline)] bg-[var(--surface)] p-1 shadow-xs">
                      <Image
                        src={activeAsset.src}
                        alt={activeAsset.alt}
                        width={44}
                        height={44}
                        className="hardware-icon-float h-11 w-11 object-contain select-none"
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="font-mono text-[10px] uppercase tracking-wider text-[var(--ink-secondary)]">
                        {copy?.botSerial || "UNIT // CUSTOM"}
                      </div>
                      <div className="font-heading text-base font-bold leading-tight">
                        {copy?.botName || customDisplayName}
                      </div>
                      <span
                        className="mt-1 inline-block rounded-full px-2.5 py-0.5 font-ui text-[11px] font-semibold"
                        style={{ backgroundColor: softBg, color: effectiveRedText }}
                      >
                        {lockdownSimulated
                          ? lens === "plain"
                            ? "1-Hour Auto Badge"
                            : "Scoped OIDC (60m)"
                          : copy?.authBadge || "Custom Config"}
                      </span>
                    </div>
                  </div>
                  <div className="shrink-0 border-l border-[var(--hairline)] pl-3.5 text-right">
                    <div
                      className="font-heading text-xl font-bold tabular-nums"
                      style={{ color: accentColor }}
                    >
                      {lockdownSimulated ? "60m" : copy?.ttlValue || "CHECK"}
                    </div>
                    <div className="font-mono text-[10px] uppercase text-[var(--ink-secondary)]">
                      {copy?.ttlLabel || "TTL"}
                    </div>
                  </div>
                </div>

                {/* NHI Lifecycle & Hygiene Metadata Grid — restrained monochrome values + semantic dot */}
                {(() => {
                  const ownerFail = result.nhiHygiene.isOrphaned && !lockdownSimulated;
                  const credFail =
                    !lockdownSimulated &&
                    /(static|none_unauth)/i.test(result.nhiHygiene.credentialType);
                  const ttlFail =
                    !lockdownSimulated &&
                    (result.nhiHygiene.tokenTtlMinutes === null ||
                      result.nhiHygiene.tokenTtlMinutes === 0 ||
                      result.nhiHygiene.tokenTtlMinutes > 60);
                  const hitlPass = lockdownSimulated || result.nhiHygiene.humanInTheLoop;
                  return (
                    <div className="grid grid-cols-2 gap-2.5">
                      <div className="nordic-subcard p-3">
                        <div className="arch-eyebrow !text-[9.5px]">
                          {lens === "plain" ? "Owning Team" : "owner_team"}
                        </div>
                        <div className="mt-1 flex items-center gap-1.5 font-mono text-[11px] font-semibold text-[var(--ink)]">
                          <span
                            aria-hidden="true"
                            className="h-1.5 w-1.5 shrink-0 rounded-full"
                            style={{
                              backgroundColor: ownerFail
                                ? "var(--signal-red)"
                                : "var(--signal-green)",
                            }}
                          />
                          <span className="truncate">
                            {lockdownSimulated
                              ? lens === "plain"
                                ? "Security Team"
                                : "assigned-iam-team"
                              : result.nhiHygiene.isOrphaned
                                ? lens === "plain"
                                  ? "None Assigned"
                                  : "ORPHANED"
                                : result.nhiHygiene.ownerTeam}
                          </span>
                        </div>
                      </div>
                      <div className="nordic-subcard p-3">
                        <div className="arch-eyebrow !text-[9.5px]">
                          {lens === "plain" ? "Sign-In Type" : "credential_type"}
                        </div>
                        <div className="mt-1 flex items-center gap-1.5 font-mono text-[11px] font-semibold text-[var(--ink)]">
                          <span
                            aria-hidden="true"
                            className="h-1.5 w-1.5 shrink-0 rounded-full"
                            style={{
                              backgroundColor: credFail
                                ? "var(--signal-red)"
                                : "var(--signal-green)",
                            }}
                          />
                          <span className="truncate">
                            {lockdownSimulated
                              ? lens === "plain"
                                ? "Auto Badge"
                                : "oidc_federated"
                              : lens === "plain"
                                ? /none_unauth/i.test(result.nhiHygiene.credentialType)
                                  ? "No Sign-In"
                                  : /static/i.test(result.nhiHygiene.credentialType)
                                    ? "Saved Password"
                                    : "Auto Badge"
                                : result.nhiHygiene.credentialType}
                          </span>
                        </div>
                      </div>
                      <div className="nordic-subcard p-3">
                        <div className="arch-eyebrow !text-[9.5px]">
                          {lens === "plain" ? "Key Lifetime" : "token_ttl_minutes"}
                        </div>
                        <div className="mt-1 flex items-center gap-1.5 font-mono text-[11px] font-semibold tabular-nums text-[var(--ink)]">
                          <span
                            aria-hidden="true"
                            className="h-1.5 w-1.5 shrink-0 rounded-full"
                            style={{
                              backgroundColor: ttlFail
                                ? "var(--signal-red)"
                                : "var(--signal-green)",
                            }}
                          />
                          <span className="truncate">
                            {lockdownSimulated
                              ? lens === "plain"
                                ? "1 Hour"
                                : "60m max"
                              : result.nhiHygiene.tokenTtlMinutes === 0
                                ? lens === "plain"
                                  ? "Never Expires"
                                  : "0 (open)"
                                : result.nhiHygiene.tokenTtlMinutes !== null
                                  ? lens === "plain"
                                    ? result.nhiHygiene.tokenTtlMinutes >= 1440
                                      ? `${Math.round(result.nhiHygiene.tokenTtlMinutes / 1440)} Days`
                                      : `${result.nhiHygiene.tokenTtlMinutes} Min`
                                    : `${result.nhiHygiene.tokenTtlMinutes.toLocaleString()}m`
                                  : lens === "plain"
                                    ? "Not Set"
                                    : "unset"}
                          </span>
                        </div>
                      </div>
                      <div className="nordic-subcard p-3">
                        <div className="arch-eyebrow !text-[9.5px]">
                          {lens === "plain" ? "Human Approval" : "human_in_the_loop"}
                        </div>
                        <div className="mt-1 flex items-center gap-1.5 font-mono text-[11px] font-semibold text-[var(--ink)]">
                          <span
                            aria-hidden="true"
                            className="h-1.5 w-1.5 shrink-0 rounded-full"
                            style={{
                              backgroundColor: hitlPass
                                ? "var(--signal-green)"
                                : "var(--signal-red)",
                            }}
                          />
                          <span className="truncate">
                            {hitlPass
                              ? lens === "plain"
                                ? "On (Required)"
                                : "true"
                              : lens === "plain"
                                ? "Off (Auto-Run)"
                                : "false"}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })()}

                {/* Privilege Capacity Bar with Vertical Threshold Marker (single source of truth counts) */}
                <div className="nordic-subcard space-y-2.5 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="arch-eyebrow !text-[10px]">
                      {lens === "plain"
                        ? "KEYS GRANTED VS. SAFE LIMIT"
                        : "PRIVILEGE WATERLINE"}
                    </span>
                    <span className="font-mono text-[11px] font-semibold text-[var(--ink)]">
                      {lockdownSimulated
                        ? lens === "plain"
                          ? `${targetGrantCount} of ${targetGrantCount} Safe Keys Active`
                          : `${targetGrantCount} of ${targetGrantCount} Scoped Grants Active`
                        : lens === "plain"
                          ? `${standingGrantCount} Keys Granted · ${targetGrantCount} Needed`
                          : `${standingGrantCount} Active Scopes · ${targetGrantCount} Required`}
                    </span>
                  </div>
                  <div className="relative h-2.5 overflow-hidden rounded-full border border-[var(--hairline)] bg-[var(--surface-birch)]">
                    <div
                      className="iso-transition h-full rounded-full transition-all duration-[620ms]"
                      style={{
                        width: `${Math.min(
                          100,
                          Math.round(
                            (effectiveGrantCount / Math.max(standingGrantCount, 1)) *
                              100
                          )
                        )}%`,
                        backgroundColor: accentColor,
                      }}
                    />
                    <div
                      title="Least-privilege baseline"
                      className="absolute top-0 bottom-0 w-0.5"
                      style={{
                        left: `${Math.min(
                          96,
                          Math.round(
                            (targetGrantCount / Math.max(standingGrantCount, 1)) *
                              100
                          )
                        )}%`,
                        backgroundColor: "var(--ink)",
                      }}
                    />
                  </div>
                </div>

                {/* 3 Grouped Compartment Cards with Interactive 2-Col Tiles */}
                <div className="space-y-4">
                  {trustZones.map((zone, zIdx) => {
                    const zRisk = zone.risky && !lockdownSimulated;
                    const activeTileInZone = zone.tiles.find(
                      (t) => t.id === selectedTileKey
                    );

                    return (
                      <div key={zIdx} className="nordic-subcard space-y-3 p-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="min-w-0">
                            <div className="arch-eyebrow !text-[10px]">
                              {lens === "plain" ? zone.ringPlain : zone.ringEngineer}
                            </div>
                            <div className="font-heading text-base font-bold">
                              {lens === "plain" ? zone.titlePlain : zone.titleEngineer}
                            </div>
                          </div>
                          <span
                            key={
                              zRisk
                                ? `zone-fail-${zIdx}`
                                : `zone-safe-${zIdx}-${lockdownTransitionEpoch}`
                            }
                            className={`shrink-0 px-2.5 py-0.5 text-[10px] uppercase ${
                              zRisk
                                ? "status-pill-fail"
                                : "status-pill-safe status-pill-shimmer"
                            }`}
                          >
                            <span
                              aria-hidden="true"
                              className={
                                zRisk
                                  ? "status-pill-dot-fail"
                                  : "status-pill-dot-safe"
                              }
                            />
                            {lockdownSimulated
                              ? lens === "plain"
                                ? "SAFE · Locked"
                                : "SAFE · Hardened"
                              : lens === "plain"
                                ? zone.statusPlain
                                : zone.statusEngineer}
                          </span>
                        </div>

                        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                          {zone.tiles.map((tile) => {
                            const isSelected = selectedTileKey === tile.id;
                            const isRevokedInLockdown = lockdownSimulated && tile.risky;
                            const tRisk = tile.risky && !lockdownSimulated;
                            const tPower = isRevokedInLockdown
                              ? 0
                              : lockdownSimulated
                                ? 1
                                : tile.power;
                            return (
                              <button
                                key={tile.id}
                                type="button"
                                onClick={() => setSelectedTileKey(tile.id)}
                                aria-pressed={isSelected}
                                className="mechanical-spring flex cursor-pointer flex-col justify-between gap-2.5 rounded-xl border p-3.5 text-left transition-all duration-[200ms] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)]"
                                style={
                                  isSelected
                                    ? {
                                        backgroundColor: "var(--tile-selected-bg)",
                                        color: "var(--ink)",
                                        borderColor: "var(--tile-selected-border)",
                                        boxShadow: "var(--tile-selected-shadow)",
                                      }
                                    : {
                                        backgroundColor: "var(--surface)",
                                        color: "var(--ink)",
                                        borderColor: "var(--hairline)",
                                        opacity: isRevokedInLockdown ? 0.68 : 1,
                                      }
                                }
                              >
                                <div className="flex w-full items-center justify-between gap-2">
                                  {isRevokedInLockdown ? (
                                    <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--hairline)] bg-[var(--surface-birch)] px-2 py-0.5 font-mono text-[9.5px] font-bold uppercase text-[var(--ink-secondary)]">
                                      <span
                                        aria-hidden="true"
                                        className="h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--ink-tertiary)]"
                                      />
                                      {lens === "plain" ? "REMOVED" : "REVOKED"}
                                    </span>
                                  ) : (
                                    <span
                                      key={
                                        tRisk
                                          ? `tile-fail-${tile.id}`
                                          : `tile-safe-${tile.id}-${lockdownTransitionEpoch}`
                                      }
                                      className={`px-2 py-0.5 text-[9.5px] uppercase ${
                                        tRisk
                                          ? "status-pill-fail"
                                          : "status-pill-safe status-pill-shimmer"
                                      }`}
                                    >
                                      <span
                                        aria-hidden="true"
                                        className={
                                          tRisk
                                            ? "status-pill-dot-fail"
                                            : "status-pill-dot-safe"
                                        }
                                      />
                                      {lens === "plain"
                                        ? tRisk
                                          ? "FAIL"
                                          : "SAFE"
                                        : tRisk
                                          ? "FAIL"
                                          : "SAFE"}
                                    </span>
                                  )}
                                  <div className="flex items-center gap-1">
                                    {[1, 2, 3, 4].map((d) => (
                                      <span
                                        key={d}
                                        className="h-1.5 w-1.5 rounded-full"
                                        style={{
                                          backgroundColor:
                                            d <= tPower
                                              ? tRisk
                                                ? "var(--signal-red)"
                                                : "var(--signal-green)"
                                              : "var(--hairline-strong)",
                                        }}
                                      />
                                    ))}
                                  </div>
                                </div>
                                <div>
                                  <div
                                    className={`font-heading text-sm font-bold leading-snug ${
                                      isRevokedInLockdown ? "line-through opacity-75" : ""
                                    }`}
                                  >
                                    {lens === "plain"
                                      ? tile.labelPlain
                                      : tile.labelEngineer}
                                  </div>
                                  <div className="mt-0.5 font-ui text-xs text-[var(--ink-secondary)]">
                                    {isRevokedInLockdown
                                      ? lens === "plain"
                                        ? "Removed in lockdown preview"
                                        : "Revoked in target policy"
                                      : lens === "plain"
                                        ? tile.subPlain
                                        : tile.subEngineer}
                                  </div>
                                </div>
                              </button>
                            );
                          })}
                        </div>

                        {activeTileInZone && (
                          <div className="flex items-start gap-2.5 rounded-xl border border-[var(--hairline)] bg-[var(--surface-birch)] p-3.5">
                            <ShieldCheck
                              className="mt-0.5 h-4 w-4 shrink-0 text-[var(--ink)]"
                              aria-hidden="true"
                            />
                            <div className="min-w-0 flex-1">
                              <div className="arch-eyebrow !text-[10px]">
                                {lockdownSimulated && activeTileInZone.risky
                                  ? lens === "plain"
                                    ? "LOCKDOWN ACTION"
                                    : "TARGET REMEDIATION"
                                  : lens === "plain"
                                    ? "WHY IT MATTERS"
                                    : "CONTROL NOTE"}{" "}
                                ·{" "}
                                {lens === "plain"
                                  ? activeTileInZone.labelPlain
                                  : activeTileInZone.labelEngineer}
                              </div>
                              <p className="mt-1 text-xs leading-relaxed text-[var(--ink)] sm:text-sm">
                                {lockdownSimulated && activeTileInZone.risky
                                  ? lens === "plain"
                                    ? "Removed in this lockdown preview. Replaced by short-lived 1-hour badges, scoped read-only access, and human approval."
                                    : "Revoked in target least-privilege policy. Standing high-risk grant is replaced by ephemeral OIDC credentials (<= 60m TTL), scoped read-only bindings, and HITL gates."
                                  : lens === "plain"
                                    ? activeTileInZone.notePlain
                                    : activeTileInZone.noteEngineer}
                              </p>
                              {lens === "engineer" &&
                                (activeTileInZone.owaspTag ||
                                  activeTileInZone.mitreTag) && (
                                  <div className="mt-2 flex flex-wrap gap-1.5">
                                    {activeTileInZone.owaspTag && (
                                      <span className="rounded-[4px] border border-[var(--hairline)] bg-[var(--surface)] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[var(--ink-secondary)]">
                                        OWASP {activeTileInZone.owaspTag}
                                      </span>
                                    )}
                                    {activeTileInZone.mitreTag && (
                                      <span className="rounded-[4px] border border-[var(--hairline)] bg-[var(--surface)] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[var(--ink-secondary)]">
                                        MITRE {activeTileInZone.mitreTag}
                                      </span>
                                    )}
                                  </div>
                                )}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              /* Editable JSON Manifest View inside floating plinth container */
              <div className="floating-plinth space-y-3 bg-[var(--surface-birch)] p-4">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="manifest-editor"
                    className="font-mono text-xs font-semibold"
                  >
                    manifest.json
                  </label>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        jsonCheck.valid &&
                        setManifestText(formatJson(JSON.parse(manifestText)))
                      }
                      disabled={!jsonCheck.valid}
                      className="min-h-[34px] cursor-pointer rounded-lg border border-[var(--hairline)] bg-[var(--surface-birch)] px-2.5 py-1 font-ui text-[11px] font-semibold hover:border-[var(--hairline-strong)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)] disabled:opacity-40 md:min-h-0"
                    >
                      Format
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setApiError(null);
                        setManifestText(
                          formatJson(
                            selectedIdentity?.manifest || CUSTOM_IDENTITY_TEMPLATE
                          )
                        );
                      }}
                      className="inline-flex min-h-[34px] cursor-pointer items-center gap-1 rounded-lg border border-[var(--hairline)] bg-[var(--surface-birch)] px-2.5 py-1 font-ui text-[11px] font-semibold hover:border-[var(--hairline-strong)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)] md:min-h-0"
                    >
                      <RotateCcw className="h-3 w-3" aria-hidden="true" />
                      Reset
                    </button>
                  </div>
                </div>
                <div className="cad-input-frame">
                  <span aria-hidden="true" className="cad-reg-tick cad-reg-tl" />
                  <span aria-hidden="true" className="cad-reg-tick cad-reg-tr" />
                  <span aria-hidden="true" className="cad-reg-tick cad-reg-bl" />
                  <span aria-hidden="true" className="cad-reg-tick cad-reg-br" />
                  <div className="cad-input-well">
                    <textarea
                      ref={jsonEditorRef}
                      id="manifest-editor"
                      value={manifestText}
                      onChange={(e) => {
                        setManifestText(e.target.value);
                        if (apiError) setApiError(null);
                      }}
                      onKeyDown={(e) => {
                        if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
                          e.preventDefault();
                          runAudit();
                        }
                      }}
                      spellCheck={false}
                      rows={18}
                      aria-describedby="manifest-status"
                      aria-invalid={!jsonCheck.valid}
                      className="cad-textarea-flat resize-y p-4 font-mono text-xs leading-relaxed"
                    />
                  </div>
                </div>
                <div
                  id="manifest-status"
                  className="flex flex-wrap items-center justify-between gap-2 text-xs"
                >
                  {jsonCheck.valid ? (
                    <span
                      className="inline-flex items-center gap-1.5 font-ui font-medium"
                      style={{ color: "var(--signal-green)" }}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Valid JSON
                    </span>
                  ) : (
                    <span
                      role="alert"
                      className="inline-flex items-start gap-1.5 font-ui font-medium"
                      style={{ color: "var(--signal-red-text)" }}
                    >
                      <AlertTriangle
                        className="mt-0.5 h-3.5 w-3.5 shrink-0"
                        aria-hidden="true"
                      />
                      {jsonCheck.error}
                    </span>
                  )}
                  <span className="font-mono text-[10px] text-[var(--ink-secondary)]">
                    Cmd/Ctrl + Enter
                  </span>
                </div>
                {apiError && (
                  <div
                    role="alert"
                    className="rounded-xl border p-2.5 text-xs"
                    style={{
                      backgroundColor: "var(--signal-red-bg)",
                      borderColor: "var(--signal-red-border)",
                      color: "var(--signal-red)",
                    }}
                  >
                    {apiError}
                  </div>
                )}
                <button
                  type="button"
                  onClick={runAudit}
                  disabled={!jsonCheck.valid || isAuditing}
                  className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-full px-4 py-2.5 font-ui text-xs font-semibold transition-opacity hover:opacity-90 disabled:opacity-45"
                  style={{
                    backgroundColor: "var(--ink)",
                    color: "var(--surface)",
                  }}
                >
                  {isAuditing ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      Evaluating Manifest...
                    </>
                  ) : (
                    <>
                      <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                      Run Audit on JSON
                    </>
                  )}
                </button>
              </div>
            )}
          </aside>

          {/* RIGHT 7 COLS: STEPS 4, 5, 6 (min-w-0 prevents wide <pre> blocks from overflowing grid) */}
          <div className="min-w-0 space-y-7 lg:col-span-7">
            {/* STEP 4: FIG 4 · POSTURE TELEMETRY — Interactive 3D Architectural Containment Core */}
            <section className="nordic-card p-6 sm:p-8">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--hairline)] pb-5">
                <div className="flex items-center gap-2.5">
                  <span className="step-pin">4</span>
                  <Image
                    src={HARDWARE_ASSETS.agentCore.src}
                    alt={HARDWARE_ASSETS.agentCore.alt}
                    width={40}
                    height={40}
                    className="hardware-icon-float h-10 w-10 shrink-0 object-contain select-none"
                  />
                  <div>
                    <span className="arch-eyebrow block">
                      FIG 4 · CONTAINMENT CORE 3D
                    </span>
                    <h2 className="font-heading text-xl font-bold sm:text-2xl">
                      {lens === "plain"
                        ? "Check Safety Dimensions"
                        : "Evaluate Containment Core"}
                    </h2>
                  </div>
                </div>
                <span className="arch-eyebrow">
                  {lens === "plain"
                    ? "TALLER PILLAR = SAFER"
                    : "HEIGHT = CONTROL MATURITY"}
                </span>
              </div>

              <div className="space-y-5">
                <SafetyDimensions3D
                  dimensions={safetyDimensions}
                  transitionEpoch={lockdownTransitionEpoch}
                  lockdownSimulated={lockdownSimulated}
                  isDark={isDark}
                />

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {pillarRows.map((p) => {
                    const risky = p.score >= 40 && !lockdownSimulated;
                    const barCol = risky ? "var(--signal-red)" : "var(--signal-green)";
                    return (
                      <div key={p.name} className="nordic-subcard space-y-2 p-3.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-heading text-sm font-bold">
                            {p.name}
                          </span>
                          <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold tabular-nums text-[var(--ink)]">
                            <span
                              aria-hidden="true"
                              className="h-1.5 w-1.5 rounded-full"
                              style={{ backgroundColor: barCol }}
                            />
                            {p.score}/100 risk
                          </span>
                        </div>
                        <div className="h-2 overflow-hidden rounded-full bg-[var(--surface-birch)]">
                          <div
                            className="iso-transition h-full rounded-full transition-all duration-[620ms]"
                            style={{
                              width: `${p.score}%`,
                              backgroundColor: barCol,
                            }}
                          />
                        </div>
                        <p className="text-xs leading-relaxed text-[var(--ink-secondary)]">
                          {p.desc}
                        </p>
                      </div>
                    );
                  })}
                </div>

                {/* Findings & Threat Traceability Badges (OWASP LLM / MITRE ATLAS / NIST AI RMF vs Plain English Categories) */}
                {lockdownSimulated ? (
                  <div
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border px-4 py-3"
                    style={{
                      backgroundColor: "var(--signal-green-bg)",
                      borderColor: "var(--signal-green-border)",
                      color: "var(--signal-green)",
                    }}
                  >
                    <span className="font-ui text-xs font-semibold">
                      {lens === "plain"
                        ? "All flagged risks are closed in this lockdown preview."
                        : "All OWASP LLM Top 10 & MITRE ATLAS findings mitigated in target state."}
                    </span>
                    <span
                      key={`zero-gaps-${lockdownTransitionEpoch}`}
                      className="status-pill-safe status-pill-shimmer px-2.5 py-0.5 text-[10px] uppercase"
                    >
                      <span
                        aria-hidden="true"
                        className="status-pill-dot-safe"
                      />
                      SAFE · 0 ACTIVE GAPS
                    </span>
                  </div>
                ) : (
                  result.toxicWarnings.length > 0 && (
                    <div className="space-y-3 border-t border-[var(--hairline)] pt-5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="arch-eyebrow">
                          {lens === "plain"
                            ? "What Needs Fixing"
                            : "GRC Traceability · OWASP LLM Top 10 & MITRE ATLAS"}
                        </span>
                        <span className="font-mono text-[10.5px] font-semibold text-[var(--ink-secondary)]">
                          {result.toxicWarnings.length}{" "}
                          {result.toxicWarnings.length === 1 ? "finding" : "findings"}
                        </span>
                      </div>

                      <div className="space-y-2.5">
                        {result.toxicWarnings.map((w, findingIdx) => {
                          const isCritW = w.severity === "Critical";
                          const isLowW = w.severity === "Low";
                          const toneFg = isLowW
                            ? "var(--signal-green)"
                            : isCritW
                              ? "var(--signal-red-text)"
                              : "var(--signal-amber-text)";
                          const toneDot = isLowW
                            ? "var(--signal-green)"
                            : isCritW
                              ? "var(--signal-red)"
                              : "var(--signal-amber)";
                          const toneBg = isLowW
                            ? "var(--signal-green-bg)"
                            : isCritW
                              ? "var(--signal-red-bg)"
                              : "var(--signal-amber-bg)";
                          const toneBorder = isLowW
                            ? "var(--signal-green-border)"
                            : isCritW
                              ? "var(--signal-red-border)"
                              : "var(--signal-amber-border)";
                          const plainCopy = plainFindingCopy(w);
                          const linkedNodes = mapFindingToTopologyNodes(
                            w,
                            activeScenario?.id ?? null,
                            findingIdx
                          );
                          const linkedLabels = linkedNodes
                            .map((nIdx) => blastTargets[nIdx]?.short)
                            .filter(Boolean)
                            .join(" · ");
                          const isFocusedFinding = activeFindingId === w.id;

                          return (
                            <div
                              key={w.id}
                              tabIndex={0}
                              role="group"
                              aria-label={`${lens === "plain" ? plainCopy.headline : w.title}. Highlights ${linkedLabels} in Figure 1 3D topology.`}
                              data-highlighted={isFocusedFinding ? "true" : "false"}
                              onMouseEnter={() => setActiveFindingId(w.id)}
                              onMouseLeave={() =>
                                setActiveFindingId((cur) =>
                                  cur === w.id ? null : cur
                                )
                              }
                              onFocus={() => setActiveFindingId(w.id)}
                              onBlur={() =>
                                setActiveFindingId((cur) =>
                                  cur === w.id ? null : cur
                                )
                              }
                              className={`nordic-subcard finding-row-interactive cursor-pointer p-3.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)] ${
                                flashedCard?.key === `finding-${w.id}`
                                  ? flashedCard.tone === "fail"
                                    ? "card-accent-flash-fail"
                                    : "card-accent-flash-safe"
                                  : ""
                              }`}
                              style={
                                {
                                  "--finding-accent": toneDot,
                                } as React.CSSProperties
                              }
                            >
                              <div className="flex flex-wrap items-start justify-between gap-2">
                                <div className="font-heading text-sm font-bold text-[var(--ink)]">
                                  {lens === "engineer" && (
                                    <span className="mr-2 font-mono text-[11px] font-semibold text-[var(--ink-secondary)]">
                                      {w.id}
                                    </span>
                                  )}
                                  {lens === "plain" ? plainCopy.headline : w.title}
                                </div>
                                {isCritW ? (
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleFailPillAction(
                                        `finding-${w.id}`,
                                        lens === "plain" ? plainCopy.headline : w.id,
                                        true
                                      );
                                    }}
                                    title="Jump to remediation step"
                                    className="status-pill-fail status-pill-interactive shrink-0 px-2.5 py-0.5 text-[10px] uppercase focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)]"
                                  >
                                    <span
                                      aria-hidden="true"
                                      className="status-pill-dot-fail"
                                    />
                                    FAIL · {w.severity}
                                  </button>
                                ) : isLowW ? (
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleSafePillAction(
                                        `finding-${w.id}`,
                                        lens === "plain" ? plainCopy.headline : w.id
                                      );
                                    }}
                                    className="status-pill-safe status-pill-interactive shrink-0 px-2.5 py-0.5 text-[10px] uppercase focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)]"
                                  >
                                    <span
                                      aria-hidden="true"
                                      className="status-pill-dot-safe"
                                    />
                                    SAFE · {w.severity}
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleFailPillAction(
                                        `finding-${w.id}`,
                                        lens === "plain" ? plainCopy.headline : w.id,
                                        true
                                      );
                                    }}
                                    title="Jump to remediation step"
                                    className="shrink-0 cursor-pointer rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase transition-transform duration-200 hover:scale-[1.06] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)]"
                                    style={{
                                      color: toneFg,
                                      backgroundColor: toneBg,
                                      borderColor: toneBorder,
                                    }}
                                  >
                                    {w.severity}
                                  </button>
                                )}
                              </div>

                              <p className="mt-1.5 text-xs leading-relaxed text-[var(--ink-secondary)]">
                                {lens === "plain"
                                  ? plainCopy.summary
                                  : w.attackScenario}
                              </p>

                              {/* Lens-aware framework / business risk tags + FIG 1 telemetry link */}
                              <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                                <div className="flex flex-wrap gap-1.5">
                                  {lens === "plain" ? (
                                    <span
                                      className="rounded-[4px] border px-2 py-0.5 font-mono text-[10.5px] font-medium"
                                      style={{
                                        color: "var(--ink)",
                                        backgroundColor: "var(--surface)",
                                        borderColor: "var(--hairline-strong)",
                                      }}
                                    >
                                      {w.businessRiskCategory}
                                    </span>
                                  ) : (
                                    <>
                                      <span className="rounded-[4px] border border-[var(--hairline-strong)] bg-[var(--surface)] px-2 py-0.5 font-mono text-[10px] font-semibold text-[var(--ink)]">
                                        OWASP {w.owaspTag}
                                      </span>
                                      <span className="rounded-[4px] border border-[var(--hairline-strong)] bg-[var(--surface)] px-2 py-0.5 font-mono text-[10px] font-semibold text-[var(--ink)]">
                                        MITRE {w.mitreAtlasTag}
                                      </span>
                                      <span className="rounded-[4px] border border-[var(--hairline-strong)] bg-[var(--surface)] px-2 py-0.5 font-mono text-[10px] font-semibold text-[var(--ink)]">
                                        NIST {w.nistTag}
                                      </span>
                                    </>
                                  )}
                                </div>

                                {linkedLabels && (
                                  <span
                                    className="mechanical-spring inline-flex items-center gap-1.5 rounded-[4px] border px-2 py-0.5 font-mono text-[10px] font-semibold transition-colors duration-[220ms]"
                                    style={
                                      isFocusedFinding
                                        ? {
                                            backgroundColor: "var(--ink)",
                                            color: "var(--surface)",
                                            borderColor: "var(--ink)",
                                          }
                                        : {
                                            backgroundColor: "var(--surface-birch)",
                                            color: "var(--ink-secondary)",
                                            borderColor: "var(--hairline)",
                                          }
                                    }
                                  >
                                    <span
                                      aria-hidden="true"
                                      className="h-1.5 w-1.5 shrink-0 rounded-full"
                                      style={{ backgroundColor: toneDot }}
                                    />
                                    <span>FIG 1 · {linkedLabels}</span>
                                  </span>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )
                )}
              </div>
            </section>

            {/* STEP 5: FIG 5 · LEAST-PRIVILEGE FIX */}
            <section
              ref={fixSectionRef}
              id="remediation-section"
              className={`nordic-card min-w-0 space-y-6 p-6 sm:p-8 ${
                lockdownSimulated ? "lockdown-card-active" : ""
              } ${remediationHighlighted ? "remediation-flash-target" : ""}`}
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--hairline)] pb-5">
                <div className="flex items-center gap-2.5">
                  <span className="step-pin">5</span>
                  <Image
                    src={HARDWARE_ASSETS.vaultLock.src}
                    alt={HARDWARE_ASSETS.vaultLock.alt}
                    width={40}
                    height={40}
                    className="hardware-icon-float h-10 w-10 shrink-0 object-contain select-none"
                  />
                  <div>
                    <span className="arch-eyebrow block">
                      FIG 5 · LOCKDOWN SIMULATOR
                    </span>
                    <h2 className="font-heading text-xl font-bold sm:text-2xl">
                      {lens === "plain"
                        ? "Lock Down Permissions"
                        : "Simulate Least-Privilege Lockdown"}
                    </h2>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setLockdownTransitionEpoch((n) => n + 1);
                      setActiveFindingId(null);
                      setLockdownSimulated((prev) => {
                        const next = !prev;
                        showToast(
                          next
                            ? lens === "plain"
                              ? "Showing safe locked-down preview."
                              : "Simulated least-privilege target policy."
                            : lens === "plain"
                              ? "Returned to current bot setup."
                              : "Restored standing granted permissions."
                        );
                        return next;
                      });
                    }}
                    aria-pressed={lockdownSimulated}
                    className="mechanical-spring min-h-[40px] cursor-pointer rounded-full px-4 py-2 font-ui text-xs font-semibold shadow-xs transition-all duration-[220ms] hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)] motion-safe:active:scale-[0.98] md:min-h-0"
                    style={{
                      backgroundColor: lockdownSimulated
                        ? "var(--ink)"
                        : "var(--signal-green-btn, #1e6b40)",
                      color: lockdownSimulated
                        ? "var(--surface)"
                        : "var(--signal-green-btn-ink, #ffffff)",
                    }}
                  >
                    {lockdownSimulated
                      ? lens === "plain"
                        ? "Show Current Setup"
                        : "Restore Standing Grants"
                      : lens === "plain"
                        ? "Preview Safe Lockdown"
                        : "Simulate Lockdown"}
                  </button>
                  <CopyButton
                    text={activePolicyCode}
                    label={lens === "plain" ? "Copy Safe Setup" : "Copy Remediated Policy"}
                    copiedLabel="Policy Copied"
                    ariaLabel="Copy Remediated Policy"
                    variant="secondary"
                  />
                  <button
                    type="button"
                    onClick={handleDownloadAuditReport}
                    className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-1.5 font-ui text-xs font-semibold transition-colors hover:border-[var(--hairline-strong)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)]"
                    style={{
                      backgroundColor: "var(--surface)",
                      color: "var(--ink)",
                      borderColor: "var(--hairline-strong)",
                    }}
                  >
                    <FileDown className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>Download Report (.md)</span>
                  </button>
                </div>
              </div>

              {/* 30-Day Runtime Behavioral Drift & Unused Entitlement Telemetry (synchronized counts) */}
              <div className="nordic-subcard p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="arch-eyebrow !text-[10px]">
                    {lens === "plain"
                      ? "Keys Actually Used · Last 30 Days"
                      : "30d Runtime Usage vs. Standing Grants"}
                  </span>
                  <span
                    className="inline-flex items-center gap-1.5 rounded-[4px] border px-2 py-0.5 font-mono text-[10.5px] font-semibold"
                    style={{
                      color: "var(--ink)",
                      backgroundColor: "var(--surface)",
                      borderColor: "var(--hairline)",
                    }}
                  >
                    <span
                      aria-hidden="true"
                      className="h-1.5 w-1.5 rounded-full"
                      style={{
                        backgroundColor:
                          unusedGrantPct > 0
                            ? "var(--signal-red)"
                            : "var(--signal-green)",
                      }}
                    />
                    {lens === "plain"
                      ? `${unusedGrantPct}% unused keys`
                      : `${unusedGrantPct}% entitlement bloat`}
                  </span>
                </div>
                <div className="mt-2 font-heading text-sm font-bold text-[var(--ink)]">
                  {lens === "plain"
                    ? `${targetGrantCount} of ${effectiveGrantCount} keys actually used this month`
                    : `${targetGrantCount} of ${effectiveGrantCount} granted scopes actively invoked in 30d`}
                </div>
                <div className="mt-2.5 flex h-2.5 w-full overflow-hidden rounded-full bg-[var(--surface-birch)]">
                  <div
                    className="iso-transition h-full transition-all duration-[620ms]"
                    style={{
                      width: `${usedGrantPct}%`,
                      backgroundColor: "var(--signal-green)",
                    }}
                  />
                  <div
                    className="iso-transition h-full transition-all duration-[620ms]"
                    style={{
                      width: `${unusedGrantPct}%`,
                      backgroundColor: "var(--signal-red)",
                    }}
                  />
                </div>
                <div className="mt-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 font-mono text-[10px] text-[var(--ink-secondary)]">
                  <span className="inline-flex items-center gap-1.5">
                    <span
                      aria-hidden="true"
                      className="h-2 w-2 rounded-[1px]"
                      style={{ backgroundColor: "var(--signal-green)" }}
                    />
                    {lens === "plain" ? "Used" : "Observed"} ({targetGrantCount})
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span
                      aria-hidden="true"
                      className="h-2 w-2 rounded-[1px]"
                      style={{ backgroundColor: "var(--signal-red)" }}
                    />
                    {lens === "plain"
                      ? "Unused extras"
                      : "Unused standing grants"}{" "}
                    ({unusedGrantCount})
                  </span>
                </div>
              </div>

              {/* Key-Shaving Hardware Medallion Visual */}
              <div
                className={`floating-plinth relative isolate flex flex-wrap items-center gap-4 overflow-hidden bg-[var(--surface-birch)] p-5 ${
                  flashedCard?.key === "key-medallion-banner"
                    ? flashedCard.tone === "fail"
                      ? "card-accent-flash-fail"
                      : "card-accent-flash-safe"
                    : ""
                }`}
              >
                <KeyShavingGraphic
                  effectiveSafe={effectiveSafe}
                  transitionEpoch={lockdownTransitionEpoch}
                />
                <div className="min-w-[200px] flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      key={
                        effectiveSafe
                          ? `medallion-pill-safe-${lockdownTransitionEpoch}`
                          : "medallion-pill-fail"
                      }
                      className={`px-2.5 py-0.5 text-[10px] uppercase ${
                        effectiveSafe
                          ? "status-pill-safe status-pill-shimmer"
                          : "status-pill-fail"
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className={
                          effectiveSafe
                            ? "status-pill-dot-safe"
                            : "status-pill-dot-fail"
                        }
                      />
                      {effectiveSafe ? "SAFE" : "FAIL"}
                    </span>
                    <span
                      className="font-mono text-[10.5px] font-bold uppercase tracking-[0.06em]"
                      style={{
                        color: effectiveSafe
                          ? "var(--signal-green)"
                          : "var(--signal-red-text)",
                      }}
                    >
                      {effectiveSafe
                        ? lens === "plain"
                          ? "SAFE KEYS ACTIVE"
                          : "LEAST-PRIVILEGE PROFILE ACTIVE"
                        : lens === "plain"
                          ? "TRIM EXTRA MASTER KEYS"
                          : "ENTITLEMENT DOWNSCOPE & EGRESS LOCK"}
                    </span>
                  </div>
                  <div className="font-heading text-base font-bold sm:text-lg">
                    {effectiveSafe
                      ? lens === "plain"
                        ? "Extra master keys are cut away; only the safe lock remains."
                        : "Standing app roles trimmed to scoped read-only bindings."
                      : lens === "plain"
                        ? "Remove unused master keys and block unapproved outside links."
                        : "Revoke over-broad scopes, rotate static secrets to OIDC, and seal egress."}
                  </div>
                </div>
              </div>

              {/* Proportional Before / After Bars (animated recessed wells + hover reduction delta) */}
              {(() => {
                const targetRatioPct = Math.max(
                  18,
                  Math.round(
                    (targetGrantCount / Math.max(1, standingGrantCount)) * 100
                  )
                );
                const reductionPct = Math.max(
                  0,
                  Math.round(
                    ((standingGrantCount - targetGrantCount) /
                      Math.max(1, standingGrantCount)) *
                      100
                  )
                );
                const standingBarWidth = isCritical
                  ? lockdownSimulated
                    ? `${targetRatioPct}%`
                    : "100%"
                  : `${targetRatioPct}%`;
                const targetBarWidth = `${targetRatioPct}%`;
                const deltaText =
                  reductionPct > 0
                    ? lens === "plain"
                      ? `-${reductionPct}% Risk Surface`
                      : `-${reductionPct}% Attack Surface`
                    : lens === "plain"
                      ? "0% Extra Keys"
                      : "0% Excess · Optimal";

                return (
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div
                      tabIndex={0}
                      role="group"
                      aria-label={`${lens === "plain" ? "Before Fix" : "Current Standing Grants"}: ${standingGrantCount} ${lens === "plain" ? "Keys" : "Scopes"}. ${deltaText}.`}
                      className="nordic-subcard grant-progress-card space-y-2.5 p-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)]"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-heading text-sm font-bold">
                          {lens === "plain"
                            ? "Before Fix"
                            : "Current Standing Grants"}
                        </span>
                        <span className="font-mono text-xs font-semibold tabular-nums text-[var(--ink)]">
                          {standingGrantCount}{" "}
                          {lens === "plain" ? "Keys" : "Scopes"}
                        </span>
                      </div>

                      <div className="grant-progress-track">
                        <div
                          className={`grant-progress-fill ${
                            isCritical
                              ? "grant-progress-fill-danger"
                              : "grant-progress-fill-safe"
                          } ${!lockdownSimulated ? "grant-bar-shimmer" : ""}`}
                          style={{ width: standingBarWidth }}
                        />
                      </div>

                      <div className="flex min-h-[22px] items-center justify-between gap-2 pt-0.5">
                        <span className="min-w-0 truncate font-mono text-[10px] text-[var(--ink-secondary)]">
                          {lockdownSimulated && isCritical
                            ? lens === "plain"
                              ? "Trimmed to safe limit"
                              : "Downscoped preview"
                            : isCritical
                              ? lens === "plain"
                                ? "Standing exposure"
                                : "Standing exposure"
                              : lens === "plain"
                                ? "Already minimal"
                                : "Baseline active"}
                        </span>
                        <span
                          className="grant-delta-badge inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border px-2 py-0.5 font-mono text-[10px] font-bold tracking-[0.02em]"
                          style={
                            reductionPct > 0
                              ? {
                                  backgroundColor: "rgba(220, 38, 38, 0.14)",
                                  borderColor: "rgba(220, 38, 38, 0.42)",
                                  color: "var(--signal-red-text)",
                                }
                              : {
                                  backgroundColor: "var(--signal-green-bg)",
                                  borderColor: "var(--signal-green-border)",
                                  color: "var(--signal-green)",
                                }
                          }
                        >
                          {deltaText}
                        </span>
                      </div>
                    </div>

                    <div
                      tabIndex={0}
                      role="group"
                      aria-label={`${lens === "plain" ? "After Fix" : "Remediated Target"}: ${targetGrantCount} ${lens === "plain" ? "Safe Keys" : "Scoped Grants"}. ${deltaText}.`}
                      className="nordic-subcard grant-progress-card space-y-2.5 p-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)]"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-heading text-sm font-bold">
                          {lens === "plain" ? "After Fix" : "Remediated Target"}
                        </span>
                        <span className="font-mono text-xs font-semibold tabular-nums text-[var(--ink)]">
                          {targetGrantCount}{" "}
                          {lens === "plain"
                            ? `Safe ${targetGrantCount === 1 ? "Key" : "Keys"}`
                            : `Scoped ${targetGrantCount === 1 ? "Grant" : "Grants"}`}
                        </span>
                      </div>

                      <div className="grant-progress-track">
                        <div
                          className={`grant-progress-fill grant-progress-fill-safe ${
                            lockdownSimulated || !isCritical
                              ? "grant-bar-shimmer"
                              : ""
                          }`}
                          style={{ width: targetBarWidth }}
                        />
                      </div>

                      <div className="flex min-h-[22px] items-center justify-between gap-2 pt-0.5">
                        <span className="min-w-0 truncate font-mono text-[10px] text-[var(--ink-secondary)]">
                          {lockdownSimulated
                            ? lens === "plain"
                              ? "Safe limit active"
                              : "Target policy active"
                            : lens === "plain"
                              ? "Safe footprint"
                              : "Scoped target"}
                        </span>
                        <span
                          className="grant-delta-badge inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border px-2 py-0.5 font-mono text-[10px] font-bold tracking-[0.02em]"
                          style={{
                            backgroundColor: "var(--signal-green-bg)",
                            borderColor: "var(--signal-green-border)",
                            color: "var(--signal-green)",
                          }}
                        >
                          {deltaText}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* Removed vs Retained Chips — Clean Contained Chips with Zero Overlapping Icons */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="nordic-subcard relative isolate space-y-2.5 overflow-hidden p-4">
                  <div className="arch-eyebrow !text-[10px]">
                    {lens === "plain" ? "KEYS REMOVED" : "REVOKED CAPABILITIES"}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {displayRemovedPills.map((item) => (
                      <span
                        key={item}
                        className="inline-flex max-w-full items-center gap-2 rounded-lg border border-[var(--hairline)] bg-[var(--surface)] px-2.5 py-1.5 font-ui text-xs font-medium text-[var(--ink-secondary)]"
                      >
                        <span
                          aria-hidden="true"
                          className="h-2 w-2 shrink-0 rounded-full"
                          style={{ backgroundColor: "var(--signal-red)" }}
                        />
                        <span
                          className={`min-w-0 break-words ${
                            isCritical ? "line-through" : ""
                          }`}
                        >
                          {item}
                        </span>
                      </span>
                    ))}
                  </div>
                </div>

                <div className="nordic-subcard relative isolate space-y-2.5 overflow-hidden p-4">
                  <div className="arch-eyebrow !text-[10px]">
                    {lens === "plain"
                      ? "SAFE CONTROLS KEPT"
                      : "RETAINED LEAST-PRIVILEGE CONTROLS"}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {displayKeptPills.map((item) => (
                      <span
                        key={item}
                        className="inline-flex max-w-full items-center gap-2 rounded-lg border border-[var(--hairline)] bg-[var(--surface)] px-2.5 py-1.5 font-ui text-xs font-medium text-[var(--ink)]"
                      >
                        <span
                          aria-hidden="true"
                          className="h-2 w-2 shrink-0 rounded-full"
                          style={{ backgroundColor: "var(--signal-green)" }}
                        />
                        <span className="min-w-0 break-words">{item}</span>
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Multi-Target Policy-as-Code Export (JSON / OPA Rego / MCP Gateway) */}
              {(() => {
                const activeLabel =
                  policyTab === "json"
                    ? "Copy JSON"
                    : policyTab === "rego"
                      ? "Copy OPA Rego"
                      : "Copy MCP Guardrail";
                return (
                  <div className="floating-plinth w-full max-w-full overflow-hidden bg-[var(--surface-birch)]">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--hairline)] px-4 py-3">
                      <div className="min-w-0 space-y-1.5">
                        <div className="arch-eyebrow !text-[10px]">
                          {lens === "plain"
                            ? "Shareable Safe Setup for IT"
                            : "Multi-Target Policy-as-Code Export"}
                        </div>
                        <div
                          role="tablist"
                          aria-label="Policy export format"
                          className="segmented-pill inline-flex flex-wrap items-center gap-0.5"
                        >
                          {(
                            [
                              { id: "json", label: "IAM / MCP JSON" },
                              { id: "rego", label: "OPA Rego" },
                              { id: "mcp", label: "MCP Guardrail" },
                            ] as { id: PolicyFormat; label: string }[]
                          ).map((tab) => {
                            const selected = policyTab === tab.id;
                            return (
                              <button
                                key={tab.id}
                                type="button"
                                role="tab"
                                aria-selected={selected}
                                onClick={() => setPolicyTab(tab.id)}
                                className={`segmented-item min-h-[34px] cursor-pointer px-2.5 py-1 font-ui text-[11px] font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)] md:min-h-0 ${
                                  selected
                                    ? "segmented-item-active"
                                    : "text-[var(--ink-birch-secondary)] hover:text-[var(--ink)]"
                                }`}
                              >
                                {tab.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                      <CopyButton
                        text={activePolicyCode}
                        label={activeLabel}
                        copiedLabel="Policy Copied"
                        ariaLabel={activeLabel}
                        variant="primary"
                      />
                    </div>
                    <pre
                      tabIndex={0}
                      className="max-h-[270px] w-full max-w-full overflow-x-auto overflow-y-auto rounded-b-[17px] p-4 font-mono text-[11.5px] leading-relaxed text-[#F5F5F7] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[var(--ink)]"
                      style={{ backgroundColor: "var(--surface-code)" }}
                    >
                      <code>{activePolicyCode}</code>
                    </pre>
                  </div>
                );
              })()}

              {/* Collapsible Automated Remediation Script (valid accessible sibling controls — zero nested interactive elements!) */}
              <div className="border-t border-[var(--hairline)] pt-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setDrawerOpen((o) => !o)}
                    aria-expanded={drawerOpen}
                    aria-controls="remediation-script-drawer"
                    className="min-h-[40px] cursor-pointer rounded-lg px-1 py-1.5 text-left font-ui text-xs font-semibold text-[var(--ink)] hover:opacity-80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)] md:min-h-0"
                  >
                    {drawerOpen ? "▾" : "▸"}{" "}
                    {lens === "plain"
                      ? `IT Handoff Script (${result.remediation.format})`
                      : `View Automated Remediation Script (${result.remediation.format})`}
                  </button>
                  <CopyButton
                    text={result.remediation.snippet}
                    label="Copy Script"
                  />
                </div>
                {drawerOpen && (
                  <div id="remediation-script-drawer" className="mt-3 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono text-[11px] text-[var(--ink-secondary)]">
                        {result.remediation.snippetLabel}
                      </span>
                      <button
                        type="button"
                        onClick={handleDownloadScript}
                        className="min-h-[36px] cursor-pointer rounded-lg border border-[var(--hairline)] bg-[var(--surface-birch)] px-2.5 py-1 font-mono text-[11px] font-semibold hover:border-[var(--hairline-strong)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)] md:min-h-0"
                      >
                        Download .{result.remediation.fileExtension}
                      </button>
                    </div>
                    <pre
                      tabIndex={0}
                      className="nordic-subcard max-h-[380px] w-full max-w-full overflow-x-auto overflow-y-auto p-4 font-mono text-xs leading-relaxed text-[#F5F5F7] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)]"
                      style={{ backgroundColor: "var(--surface-code)" }}
                    >
                      <code>{result.remediation.snippet}</code>
                    </pre>
                  </div>
                )}
              </div>
            </section>

            {/* STEP 6: FIG 6 · COMPLIANCE CHECKLIST (40x40 emblem restores exact x-axis alignment with Steps 4 & 5) */}
            <section className="nordic-card p-6 sm:p-8">
              <div className="mb-6 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--hairline)] pb-5">
                <div className="flex items-center gap-2.5">
                  <span className="step-pin">6</span>
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--hairline)] bg-[var(--surface-birch)]">
                    <ShieldCheck
                      className="h-5 w-5 text-[var(--ink)]"
                      aria-hidden="true"
                    />
                  </div>
                  <div>
                    <span className="arch-eyebrow block">
                      FIG 6 · COMPLIANCE CHECKLIST
                    </span>
                    <h2 className="font-heading text-xl font-bold sm:text-2xl">
                      {lens === "plain"
                        ? "Verify Compliance Status"
                        : "Cross-Walk Control Coverage"}
                    </h2>
                  </div>
                </div>
                <span className="arch-eyebrow">
                  {lens === "plain"
                    ? "SAFETY STANDARDS"
                    : "OWASP · ATLAS · NIST · ISO · SOC 2"}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {complianceCards.map((c) => {
                  const cardKey = `compliance-${c.code}`;
                  const isFlashing = flashedCard?.key === cardKey;
                  return (
                    <div
                      key={c.code}
                      className={`nordic-subcard flex flex-col justify-between gap-2.5 p-4 ${
                        isFlashing
                          ? flashedCard.tone === "fail"
                            ? "card-accent-flash-fail"
                            : "card-accent-flash-safe"
                          : ""
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs font-bold">
                          {c.code}
                        </span>
                        {c.pass ? (
                          <button
                            key={`compliance-pass-${c.code}-${lockdownTransitionEpoch}`}
                            type="button"
                            onClick={() => handleSafePillAction(cardKey, c.code)}
                            title={`${c.code} passed — click to verify`}
                            className="status-pill-safe status-pill-interactive status-pill-shimmer px-2.5 py-1 text-[10.5px] uppercase focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)]"
                          >
                            <span
                              aria-hidden="true"
                              className="status-pill-dot-safe"
                            />
                            PASS
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              handleFailPillAction(cardKey, c.code, true)
                            }
                            title={`Failed ${c.code} — click to jump to remediation`}
                            className="status-pill-fail status-pill-interactive px-2.5 py-1 text-[10.5px] uppercase focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)]"
                          >
                            <span
                              aria-hidden="true"
                              className="status-pill-dot-fail"
                            />
                            FAIL
                          </button>
                        )}
                      </div>
                      <div>
                        <div className="font-heading text-base font-bold">
                          {c.title}
                        </div>
                        <p className="mt-1 text-xs leading-relaxed text-[var(--ink-secondary)] sm:text-sm">
                          {c.desc}
                        </p>
                        {lens === "engineer" && (
                          <div className="mt-2.5 flex flex-wrap gap-1.5">
                            <span className="rounded-[4px] border border-[var(--hairline-strong)] bg-[var(--surface)] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[var(--ink)]">
                              {c.owaspTag}
                            </span>
                            <span className="rounded-[4px] border border-[var(--hairline-strong)] bg-[var(--surface)] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[var(--ink)]">
                              {c.mitreTag}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>
        </div>
      </main>

      {/* APPLE-STYLE FLOATING TOAST (non-blocking pointer-events-none, compact on mobile) */}
      {toastMsg && (
        <div
          role="status"
          aria-live="polite"
          className="pointer-events-none fixed right-4 bottom-4 z-50 rounded-full px-3.5 py-2 font-ui text-xs font-medium shadow-lg sm:right-6 sm:bottom-6 sm:px-4 sm:py-2.5"
          style={{
            backgroundColor: "var(--ink)",
            color: "var(--surface)",
          }}
        >
          {toastMsg}
        </div>
      )}
    </div>
  );
}
