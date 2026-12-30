"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import {
  ShieldCheck,
  Mail,
  Terminal,
  BookOpen,
  Braces,
  AlertTriangle,
  CheckCircle2,
  Sparkles,
  FlaskConical,
  RotateCcw,
  Play,
  Loader2,
  Box,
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
import { RiskGauge } from "@/components/RiskGauge";
import {
  AccessTopologyFigure,
  SequenceIllustration,
  PostureRadarFigure,
  KeyShavingGraphic,
  type TopologyTarget,
  type RadarPillar,
} from "@/components/AssemblyFigures";

type Lens = "plain" | "engineer";
type ThemeMode = "light" | "dark";
type LeftPane = "summary" | "json";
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
}

interface ScenarioMeta {
  id: string;
  caseCode: string;
  severity: "critical" | "low";
  icon: React.ReactNode;
  plain: ScenarioCopy;
  engineer: ScenarioCopy;
}

const SCENARIO_LIST: ScenarioMeta[] = [
  {
    id: "entra-mail-webhook-sp",
    caseCode: "MODEL 01-A",
    severity: "critical",
    icon: <Mail className="h-4 w-4" aria-hidden="true" />,
    plain: {
      tabTitle: "Email Helper Bot",
      tabSub: "Reads & sorts incoming company emails",
      tabBadge: "High Risk · 89",
      dossierCode: "ASSEMBLY // NHI-01-A",
      verdictBadge: "Action Needed · High Risk",
      headline:
        "If a sneaky email tricks this bot, it can read every inbox and send company secrets outside.",
      subcopy:
        "This Email Helper Bot was given master keys to the entire company instead of just its own inbox, plus an open line to an outside website.",
      blastLabel: "EXPOSED SYSTEMS",
      blastValue: "3 of 4 Rooms Open",
      blastLegend: "3 Exposed",
      orbitalCaption:
        "Dashed red lines show company rooms this bot can enter and copy files from without human approval.",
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
            "An outside sender emails a document containing invisible instructions telling the bot to forward private messages.",
        },
        {
          step: "STEP ②",
          title: "Bot Opens Executive Mail",
          caption:
            "Because the bot holds master keys, it silently reads confidential HR and executive emails without alerting staff.",
        },
        {
          step: "STEP ③",
          title: "Data Sent Outside",
          caption:
            "The bot packages those private emails and sends them out through its unapproved external web link.",
        },
      ],
      botName: "Email Helper Bot",
      botSerial: "UNIT // 01-TRIAGE",
      authBadge: "2-Year Static Key",
      ttlValue: "730d",
      ttlLabel: "Key Lifetime",
      waterlineUsed: 8,
      waterlineSafe: 2,
      waterlineLabel: "8 Keys Granted · Only 2 Needed",
    },
    engineer: {
      tabTitle: "Exec-Email-Triage-SP",
      tabSub: "Entra ID Service Principal · Graph Mail/Files",
      tabBadge: "Critical · 89",
      dossierCode: "SPEC // ENTRA-SP-01",
      verdictBadge: "Non-Compliant · Critical",
      headline:
        "Over-scoped Graph Mail.ReadWrite + unverified egress webhook creates a zero-click exfiltration path.",
      subcopy:
        "Tenant-wide application permissions paired with a 730-day static client secret enable indirect prompt injection from external mail to exfiltrate executive correspondence.",
      blastLabel: "BLAST RADIUS",
      blastValue: "3 of 4 Planes Exposed",
      blastLegend: "3 Exposed",
      orbitalCaption:
        "Application-level Graph scopes bypass user-level RBAC boundaries across Exchange & SharePoint.",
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
            "External SMTP message containing hidden prompt injection instructions is ingested by the triage loop.",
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
            "Harvested messages are POSTed to ext-analytics-relay.io without HMAC validation or HITL gates.",
        },
      ],
      botName: "sp-ai-exec-triage-prod",
      botSerial: "APPID // 8F3C-TRIAGE",
      authBadge: "Static Secret (730d)",
      ttlValue: "730d",
      ttlLabel: "Secret TTL",
      waterlineUsed: 8,
      waterlineSafe: 2,
      waterlineLabel: "8 Active Scopes · 2 Least-Privilege Required",
    },
  },
  {
    id: "mcp-ops-copilot-manifest",
    caseCode: "MODEL 02-B",
    severity: "critical",
    icon: <Terminal className="h-4 w-4" aria-hidden="true" />,
    plain: {
      tabTitle: "Coding Helper Bot",
      tabSub: "Runs terminal commands & edits server files",
      tabBadge: "Critical · 96",
      dossierCode: "ASSEMBLY // NHI-02-B",
      verdictBadge: "Immediate Action · Critical",
      headline:
        "Anyone on the network can command this bot to run terminal code and overwrite live servers.",
      subcopy:
        "This Coding Helper Bot has no login password at all and holds full power to run system commands and change production databases.",
      blastLabel: "EXPOSED SYSTEMS",
      blastValue: "4 of 4 Rooms Open",
      blastLegend: "4 Exposed",
      orbitalCaption:
        "Every core engineering system is directly reachable without a login check.",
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
            "Because the bot server has no password check, any script on the network can talk to it directly.",
        },
        {
          step: "STEP ②",
          title: "Terminal Commands Run",
          caption:
            "The bot obeys a command to run shell scripts and rewrite live configuration files.",
        },
        {
          step: "STEP ③",
          title: "Database Records Copied",
          caption:
            "Using its unrestricted database key, the bot exports live customer tables without asking a human.",
        },
      ],
      botName: "Coding Helper Bot",
      botSerial: "UNIT // 02-OPS-MCP",
      authBadge: "No Login Lock",
      ttlValue: "OPEN",
      ttlLabel: "Auth Status",
      waterlineUsed: 7,
      waterlineSafe: 1,
      waterlineLabel: "7 Danger Powers · Only 1 Needed",
    },
    engineer: {
      tabTitle: "Ops-Copilot-MCP-SSE",
      tabSub: "Unauthenticated MCP Server · Shell & Prod DB",
      tabBadge: "Critical · 96",
      dossierCode: "SPEC // MCP-SSE-02",
      verdictBadge: "Critical Exposure",
      headline:
        "Unauthenticated HTTP SSE MCP server exposes arbitrary shell execution and R/W prod DB tools.",
      subcopy:
        "Lack of transport authentication combined with execute_shell, wildcard filesystem writes, and exposed env secrets permits full remote host compromise.",
      blastLabel: "BLAST RADIUS",
      blastValue: "4 of 4 Planes Exposed",
      blastLegend: "4 Exposed",
      orbitalCaption:
        "All host execution, filesystem, and production relational planes are exposed without auth.",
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
            "Any lateral-movement actor or prompt-injected client connects to http://0.0.0.0:8787/sse.",
        },
        {
          step: "STAGE ②",
          title: "Arbitrary Shell & File Write",
          caption:
            "Invokes execute_shell and fs_write_file (/**) to persist changes or read runtime env secrets.",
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
      waterlineUsed: 7,
      waterlineSafe: 1,
      waterlineLabel: "7 High-Risk Capabilities · 1 Scoped Tool",
    },
  },
  {
    id: "rag-readonly-sa",
    caseCode: "MODEL 03-C",
    severity: "low",
    icon: <BookOpen className="h-4 w-4" aria-hidden="true" />,
    plain: {
      tabTitle: "Company Handbook Bot",
      tabSub: "Read-only search of approved HR & IT guides",
      tabBadge: "Verified Safe · 18",
      dossierCode: "ASSEMBLY // NHI-03-C",
      verdictBadge: "Verified Safe · Least Privilege",
      headline:
        "Locked down properly: this bot can only read public handbooks and cannot send anything outside.",
      subcopy:
        "Built using best-practice safety rules—short-lived keys, read-only access to one approved folder, and a strict digital fence blocking outside internet exits.",
      blastLabel: "EXPOSED SYSTEMS",
      blastValue: "0 of 4 Rooms Open",
      blastLegend: "All Sealed",
      orbitalCaption:
        "All sensitive rooms and outside web exits are sealed behind verified green locks.",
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
          title: "Employee Asks Policy Question",
          caption:
            "A staff member asks the bot about policy rules from the approved company handbook.",
        },
        {
          step: "STEP ②",
          title: "Reads Only Approved Folder",
          caption:
            "The bot opens only the approved handbook folder—HR and Finance vaults stay completely locked.",
        },
        {
          step: "STEP ③",
          title: "Zero Outside Exit Possible",
          caption:
            "Even if someone tried to trick the bot, the digital perimeter fence blocks all outside data transfers.",
        },
      ],
      botName: "Company Handbook Bot",
      botSerial: "UNIT // 03-KB-RAG",
      authBadge: "Short Auto Key",
      ttlValue: "60m",
      ttlLabel: "Auto-Rotates",
      waterlineUsed: 1,
      waterlineSafe: 2,
      waterlineLabel: "1 Read-Only Key · Within Safe Limit",
    },
    engineer: {
      tabTitle: "kb-retriever-rag@prod",
      tabSub: "GCP Workload Identity · VPC-SC Enforced",
      tabBadge: "Compliant · 18",
      dossierCode: "SPEC // GCP-WIF-03",
      verdictBadge: "Compliant · Least Privilege",
      headline:
        "Exemplary least-privilege posture: ephemeral WIF tokens, conditional objectViewer, and VPC-SC lock.",
      subcopy:
        "Eliminates static service account keys via Workload Identity Federation and enforces prefix-level IAM conditions inside a VPC Service Controls perimeter.",
      blastLabel: "BLAST RADIUS",
      blastValue: "0 of 4 Planes Exposed",
      blastLegend: "Perimeter Sealed",
      orbitalCaption:
        "VPC Service Controls perimeter and conditional IAM isolate retrieval strictly to published/.",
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
            "Workload exchanges OIDC identity for a 60-minute scoped GCP access token with no static keys.",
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
      waterlineUsed: 1,
      waterlineSafe: 2,
      waterlineLabel: "1 Read-Only IAM Binding · Within Baseline",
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
  const [scanTick, setScanTick] = useState<number>(0);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = useState<boolean>(false);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const inventoryRef = useRef<HTMLElement | null>(null);
  const jsonEditorRef = useRef<HTMLTextAreaElement | null>(null);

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
    };
  }, []);

  function showToast(msg: string) {
    setToastMsg(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToastMsg(null), 2600);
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

  const accentColor = effectiveCrit ? "var(--signal-red)" : "var(--signal-green)";
  const softBg = effectiveCrit ? "var(--signal-red-bg)" : "var(--signal-green-bg)";

  const copy = activeScenario ? activeScenario[lens] : null;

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
  const pillarRows = [
    {
      name: lens === "plain" ? "Data Reach" : "Privilege Scope",
      score: radarValues[0],
      desc:
        result.scoreBreakdown[0]?.rationale ||
        "Evaluates read/write/delete breadth.",
    },
    {
      name: lens === "plain" ? "Key Safety" : "Secret Hygiene",
      score: radarValues[1],
      desc:
        result.scoreBreakdown[2]?.rationale ||
        "Checks credential TTL and federation.",
    },
    {
      name: lens === "plain" ? "Outside Exit" : "Egress Control",
      score: radarValues[2],
      desc:
        result.scoreBreakdown[1]?.rationale ||
        "Checks webhooks, URLs, and VPC fencing.",
    },
    {
      name: lens === "plain" ? "Human Check" : "HITL Guardrails",
      score: radarValues[3],
      desc:
        result.scoreBreakdown[3]?.rationale ||
        "Verifies approvals, owner, and logging.",
    },
  ];
  const radarPillars: [RadarPillar, RadarPillar, RadarPillar, RadarPillar] = [
    { label: "REACH", riskScore: radarValues[0] },
    { label: "KEYS", riskScore: radarValues[1] },
    { label: "EXIT", riskScore: radarValues[2] },
    { label: "CHECK", riskScore: radarValues[3] },
  ];

  // Compliance 2×2 grid matching FIG 6
  const complianceCards = useMemo(() => {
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

    return [
      {
        code: "OWASP LLM06",
        title: lens === "plain" ? "Excessive Autonomy" : "Excessive Agency",
        pass: owaspPass,
        desc: owaspPass
          ? "Bot stays within safe, scoped read-only boundaries."
          : "Write/send/exec tools operate without least-privilege scoping or HITL confirmation.",
      },
      {
        code: "OWASP LLM01",
        title: lens === "plain" ? "Prompt Trickery" : "Prompt Injection",
        pass: owaspPass,
        desc: owaspPass
          ? "Trust boundaries and blocked egress contain trick prompts."
          : "Untrusted input shares context with privileged tools or external egress.",
      },
      {
        code: "NIST AI RMF",
        title:
          lens === "plain"
            ? "Compartment Limits"
            : "MANAGE 2.2 · Containment",
        pass: nistPass,
        desc: nistPass
          ? "Least-privilege constraints and ownership reviews are active."
          : "Missing scoped RBAC/IAM isolation, owner sign-off, or HITL boundaries.",
      },
      {
        code: "ISO 42001 / SOC 2",
        title:
          lens === "plain" ? "Key Rotation & Logs" : "A.6.2 · CC6.1 Access",
        pass: isoPass && socPass,
        desc:
          isoPass && socPass
            ? "Ephemeral credentials and audit logging satisfy CC6 & ISO controls."
            : "Static long-lived secrets or missing telemetry trigger audit exceptions.",
      },
    ];
  }, [lens, lockdownSimulated, result.controlMappings, result.riskScore]);

  const removedPills = result.remediation.removedPermissions;
  const keptPills = result.remediation.retainedPermissions;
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
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
          {/* Brand Identity */}
          <div className="flex items-center gap-3">
            <div
              className="flex h-9 w-9 items-center justify-center rounded-xl shadow-xs"
              style={{ backgroundColor: "var(--ink)", color: "var(--surface)" }}
            >
              <Box className="h-5 w-5" aria-hidden="true" />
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
              <p className="font-ui text-xs text-[var(--ink-secondary)]">
                AI Agent &amp; Service Account Safety Guide
              </p>
            </div>
          </div>

          {/* Audience Lens Switcher */}
          <div className="segmented-pill flex items-center" role="group" aria-label="Audience lens">
            <button
              type="button"
              onClick={() => setLens("plain")}
              aria-pressed={lens === "plain"}
              className={`segmented-item min-h-[38px] cursor-pointer px-3.5 py-1.5 font-ui text-xs font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)] md:min-h-0 ${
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
              className={`segmented-item min-h-[38px] cursor-pointer px-3.5 py-1.5 font-ui text-xs font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)] md:min-h-0 ${
                lens === "engineer"
                  ? "segmented-item-active"
                  : "text-[var(--ink-birch-secondary)] hover:text-[var(--ink)]"
              }`}
            >
              Security Engineer Spec
            </button>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-2">
            {liveConfigured ? (
              <button
                type="button"
                onClick={() => setForceDemo((d) => !d)}
                title={`Model: ${modelName}`}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--hairline)] bg-[var(--surface)] px-3 py-1.5 font-ui text-xs font-semibold shadow-xs transition-colors hover:border-[var(--hairline-strong)]"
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
              className="min-h-[38px] cursor-pointer rounded-xl border border-[var(--hairline)] bg-[var(--surface)] px-3.5 py-1.5 font-ui text-xs font-semibold shadow-xs transition-colors hover:border-[var(--hairline-strong)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)] disabled:opacity-45 md:min-h-0"
            >
              {isAuditing ? "Checking..." : "Re-Check"}
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === "light" ? "Titanium Dark" : "Nordic Light"} theme`}
              className="min-h-[38px] cursor-pointer rounded-xl border border-[var(--hairline)] bg-[var(--surface)] px-3.5 py-1.5 font-ui text-xs font-semibold shadow-xs transition-colors hover:border-[var(--hairline-strong)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)] md:min-h-0"
            >
              {theme === "light" ? "Titanium Dark" : "Nordic Light"}
            </button>
          </div>
        </div>
      </header>

      <main
        id="main-content"
        className="mx-auto max-w-7xl space-y-8 px-4 pt-7 sm:px-6 lg:px-8"
      >
        {/* STEP 1: CHOOSE AN AI BOT TO INSPECT */}
        <section>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 px-1">
            <div className="flex items-center gap-2">
              <span className="step-pin">1</span>
              <span className="font-ui text-xs font-semibold uppercase tracking-wider text-[var(--ink-secondary)]">
                Choose an AI Bot to Inspect
              </span>
            </div>
            <span className="font-mono text-[11px] text-[var(--ink-secondary)]">
              {lens === "plain"
                ? "VIEWING: CLEAR MANAGER BRIEFING"
                : "VIEWING: SECURITY ENGINEER SPECIFICATION"}
            </span>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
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
                  className={`scenario-tile flex cursor-pointer flex-col justify-between gap-3 p-5 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)] ${
                    isActive ? "scenario-tile-active" : ""
                  }`}
                >
                  <div className="flex w-full items-center justify-between gap-2">
                    <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-secondary)]">
                      {s.caseCode}
                    </span>
                    <span
                      className="rounded-full px-2.5 py-0.5 font-ui text-xs font-semibold"
                      style={{
                        backgroundColor: isCrit
                          ? "var(--signal-red-bg)"
                          : "var(--signal-green-bg)",
                        color: isCrit ? "var(--signal-red-text)" : "var(--signal-green)",
                      }}
                    >
                      {sCopy.tabBadge}
                    </span>
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      {s.icon}
                      <span className="font-heading text-lg font-bold leading-snug">
                        {sCopy.tabTitle}
                      </span>
                    </div>
                    <div className="mt-1 font-ui text-xs text-[var(--ink-secondary)]">
                      {sCopy.tabSub}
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
              className={`scenario-tile flex cursor-pointer flex-col justify-between gap-3 p-5 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)] ${
                selectedId === CUSTOM_ID ? "scenario-tile-active" : ""
              }`}
              style={{ borderStyle: selectedId === CUSTOM_ID ? "solid" : "dashed" }}
            >
              <div className="flex w-full items-center justify-between gap-2">
                <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-secondary)]">
                  CUSTOM JSON
                </span>
                <span className="rounded-full bg-[var(--surface-birch)] px-2.5 py-0.5 font-ui text-xs font-semibold text-[var(--ink-secondary)]">
                  Editable
                </span>
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <Braces className="h-4 w-4" aria-hidden="true" />
                  <span className="font-heading text-lg font-bold leading-snug">
                    {lens === "plain" ? "Paste Your Own Bot" : "Custom Manifest"}
                  </span>
                </div>
                <div className="mt-1 font-ui text-xs text-[var(--ink-secondary)]">
                  {lens === "plain"
                    ? "Check any account or agent setup"
                    : "Audit raw JSON via /api/audit"}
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

        {/* HERO VERDICT + FIG 1 ISOMETRIC ACCESS TOPOLOGY */}
        <section className="nordic-card relative overflow-hidden">
          {scanTick > 0 && (
            <div
              key={scanTick}
              aria-hidden="true"
              className="sweep-active pointer-events-none absolute top-0 bottom-0 z-30 w-0.5"
              style={{ backgroundColor: "var(--signal-red)" }}
            />
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12">
            {/* Left 7 Cols: Quiet Confidence Verdict */}
            <div className="flex flex-col justify-between gap-7 border-b border-[var(--hairline)] p-7 sm:p-9 lg:col-span-7 lg:border-r lg:border-b-0">
              <div className="space-y-4">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span
                    className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-ui text-xs font-semibold"
                    style={{ backgroundColor: softBg, color: effectiveRedText }}
                  >
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: accentColor }}
                    />
                    {lockdownSimulated
                      ? "Simulated Safe Posture"
                      : copy?.verdictBadge || `${effectiveLevel} · ${result.leastPrivilegeVerdict}`}
                  </span>
                  <span className="font-mono text-xs text-[var(--ink-secondary)]">
                    {copy?.dossierCode || `CUSTOM // ${customDisplayName}`}
                  </span>
                </div>

                <h1 className="font-heading text-2xl leading-[1.15] font-bold tracking-tight sm:text-4xl">
                  {lockdownSimulated
                    ? lens === "plain"
                      ? "With the recommended fix applied, excess keys are trimmed and outside exits stay sealed."
                      : "Target least-privilege posture: scoped read-only bindings with perimeter egress lock."
                    : copy?.headline ||
                      (lens === "plain"
                        ? result.riskScore >= 60
                          ? "This custom setup has wide-open access that should be trimmed before launch."
                          : result.riskScore >= 30
                            ? "This custom setup needs tighter limits on keys or outside access."
                            : "This custom setup looks contained with minimal detected risk."
                        : `Custom manifest "${customDisplayName}" flagged ${result.toxicWarnings.length} risk finding${result.toxicWarnings.length === 1 ? "" : "s"}.`)}
                </h1>

                <p className="max-w-2xl text-base leading-relaxed text-[var(--ink-secondary)]">
                  {lockdownSimulated
                    ? lens === "plain"
                      ? "No risky permissions or unverified outside connections remain active in this preview."
                      : "All excessive scopes, static credentials, and unverified egress paths are removed in target state."
                    : copy?.subcopy || result.blastRadiusSummary}
                </p>
              </div>

              {/* Apple Health-Inspired Telemetry Footer */}
              <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[var(--hairline)] pt-5 sm:gap-6">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-3 sm:gap-5">
                  <RiskGauge score={effectiveScore} level={effectiveLevel} />
                  <div>
                    <div className="font-mono text-[10px] uppercase tracking-wider text-[var(--ink-secondary)]">
                      RISK SCORE
                    </div>
                    <div className="flex items-baseline gap-1">
                      <span className="font-heading text-3xl font-bold tabular-nums">
                        {effectiveScore}
                      </span>
                      <span className="font-mono text-xs text-[var(--ink-secondary)]">
                        / 100
                      </span>
                    </div>
                  </div>
                  <div className="hidden h-9 w-px bg-[var(--hairline)] sm:block" />
                  <div>
                    <div className="font-mono text-[10px] uppercase tracking-wider text-[var(--ink-secondary)]">
                      {copy?.blastLabel || "EXPOSED SYSTEMS"}
                    </div>
                    <div
                      className="font-heading text-base font-bold sm:whitespace-nowrap sm:text-lg"
                      style={{ color: effectiveRedText }}
                    >
                      {lockdownSimulated
                        ? "0 of 4 Rooms Open"
                        : copy?.blastValue || `${exposedCount} of 4 Exposed`}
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
                  Review Recommended Fix ↓
                </button>
              </div>
            </div>

            {/* Right 5 Cols: Warm Birch FIG 1 Isometric Assembly Diagram */}
            <div className="flex flex-col justify-between bg-[var(--surface-birch)] p-7 lg:col-span-5">
              <div className="mb-3 flex items-center justify-between">
                <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-[var(--ink)]">
                  FIG 1 · ACCESS TOPOLOGY
                </span>
                <span
                  className="font-mono text-[11px] font-semibold"
                  style={{ color: accentColor }}
                >
                  {lockdownSimulated
                    ? "All Sealed"
                    : copy?.blastLegend || `${exposedCount} Exposed`}
                </span>
              </div>

              <div className="flex min-h-[260px] items-center justify-center rounded-2xl border border-[var(--hairline)] bg-[var(--surface)] p-4 shadow-xs">
                <AccessTopologyFigure
                  targets={blastTargets}
                  isCritical={isCritical}
                  lockdownSimulated={lockdownSimulated}
                  isDark={isDark}
                />
              </div>

              <p className="mt-3 font-ui text-xs leading-relaxed text-[var(--ink-birch-secondary)]">
                {copy?.orbitalCaption ||
                  "Dashed red pathways show active read/write connections available without human approval."}
              </p>
            </div>
          </div>
        </section>

        {/* STEP 2: FIG 2 · 3-PANEL ISOMETRIC SEQUENCE DIAGRAM */}
        <section className="nordic-card p-7 sm:p-9">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-[var(--hairline)] pb-5">
            <div className="flex items-center gap-3">
              <span className="step-pin">2</span>
              <div>
                <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--ink-secondary)]">
                  FIG 2 · SEQUENCE DIAGRAM
                </span>
                <h2 className="font-heading text-xl font-bold sm:text-2xl">
                  {copy?.storyboardTitle || "3-Step Access & Egress Flow"}
                </h2>
              </div>
            </div>
            <span className="rounded-full border border-[var(--hairline)] bg-[var(--surface-birch)] px-3 py-1 font-mono text-[11px] text-[var(--ink-secondary)]">
              3-STEP FLOW
            </span>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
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
                  <div
                    className="font-mono text-[11px] font-bold"
                    style={{ color: accentColor }}
                  >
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
        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
          {/* LEFT 5 COLS: STEP 3 / FIG 3 · ASSIGNED KEYS (sticky on desktop to eliminate empty column whitespace) */}
          <aside
            ref={inventoryRef}
            className="nordic-card space-y-6 p-7 lg:sticky lg:top-[84px] lg:col-span-5"
          >
            <div className="flex items-center justify-between gap-3 border-b border-[var(--hairline)] pb-4">
              <div className="flex items-center gap-2.5">
                <span className="step-pin">3</span>
                <div>
                  <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--ink-secondary)]">
                    FIG 3 · ASSIGNED KEYS
                  </span>
                  <h2 className="font-heading text-xl font-bold">
                    What This Bot Carries
                  </h2>
                </div>
              </div>

              <div className="segmented-pill flex items-center" role="group" aria-label="Inventory view">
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
                {/* Bot Passport Card */}
                <div className="birch-panel flex items-center justify-between gap-4 p-4">
                  <div className="flex min-w-0 items-center gap-3.5">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-[var(--hairline)] bg-[var(--surface)] shadow-xs">
                      <ShieldCheck
                        className="h-5 w-5"
                        style={{ color: accentColor }}
                        aria-hidden="true"
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="font-mono text-[10px] uppercase tracking-wider text-[var(--ink-secondary)]">
                        {copy?.botSerial || "UNIT // CUSTOM"}
                      </div>
                      <div className="truncate font-heading text-base font-bold leading-tight">
                        {copy?.botName || customDisplayName}
                      </div>
                      <span
                        className="mt-1 inline-block rounded-full px-2.5 py-0.5 font-ui text-[11px] font-semibold"
                        style={{ backgroundColor: softBg, color: effectiveRedText }}
                      >
                        {lockdownSimulated
                          ? "Scoped OIDC"
                          : copy?.authBadge || "Custom Config"}
                      </span>
                    </div>
                  </div>
                  <div className="shrink-0 border-l border-[var(--hairline)] pl-3.5 text-right">
                    <div
                      className="font-heading text-xl font-bold tabular-nums"
                      style={{ color: accentColor }}
                    >
                      {lockdownSimulated ? "15m" : copy?.ttlValue || "CHECK"}
                    </div>
                    <div className="font-mono text-[10px] uppercase text-[var(--ink-secondary)]">
                      {copy?.ttlLabel || "TTL"}
                    </div>
                  </div>
                </div>

                {/* Privilege Capacity Bar with Vertical Threshold Marker */}
                <div className="nordic-subcard space-y-2.5 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--ink-secondary)]">
                      PRIVILEGE CAPACITY
                    </span>
                    <span
                      className="font-ui text-xs font-semibold"
                      style={{ color: accentColor }}
                    >
                      {lockdownSimulated
                        ? "Within Least-Privilege Limit"
                        : copy?.waterlineLabel || `${result.toxicWarnings.length} Warnings`}
                    </span>
                  </div>
                  <div className="relative h-3 overflow-hidden rounded-full border border-[var(--hairline)] bg-[var(--surface-birch)]">
                    <div
                      className="iso-transition h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${Math.min(
                          100,
                          Math.round(
                            ((lockdownSimulated
                              ? copy?.waterlineSafe ?? 1
                              : copy?.waterlineUsed ?? 6) /
                              9) *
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
                          100,
                          Math.round(((copy?.waterlineSafe ?? 2) / 9) * 100)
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
                    const zStyle: React.CSSProperties = {
                      backgroundColor: zRisk
                        ? "var(--signal-red-bg)"
                        : "var(--signal-green-bg)",
                      color: zRisk ? "var(--signal-red)" : "var(--signal-green)",
                    };
                    const activeTileInZone = zone.tiles.find(
                      (t) => t.id === selectedTileKey
                    );

                    return (
                      <div key={zIdx} className="nordic-subcard space-y-3 p-4">
                        <div className="flex items-center justify-between gap-2">
                          <div>
                            <div className="font-mono text-[10px] uppercase tracking-wider text-[var(--ink-secondary)]">
                              {lens === "plain" ? zone.ringPlain : zone.ringEngineer}
                            </div>
                            <div className="font-heading text-base font-bold">
                              {lens === "plain" ? zone.titlePlain : zone.titleEngineer}
                            </div>
                          </div>
                          <span
                            className="rounded-full px-2.5 py-0.5 font-ui text-[11px] font-semibold"
                            style={zStyle}
                          >
                            {lockdownSimulated
                              ? "Scoped"
                              : lens === "plain"
                                ? zone.statusPlain
                                : zone.statusEngineer}
                          </span>
                        </div>

                        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                          {zone.tiles.map((tile) => {
                            const isSelected = selectedTileKey === tile.id;
                            const tRisk = tile.risky && !lockdownSimulated;
                            const tPower = lockdownSimulated ? 1 : tile.power;
                            return (
                              <button
                                key={tile.id}
                                type="button"
                                onClick={() => setSelectedTileKey(tile.id)}
                                aria-pressed={isSelected}
                                className="flex cursor-pointer flex-col justify-between gap-2.5 rounded-xl border p-3.5 text-left transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)]"
                                style={
                                  isSelected
                                    ? {
                                        backgroundColor: "var(--ink)",
                                        color: "var(--surface)",
                                        borderColor: "var(--ink)",
                                        boxShadow: "0 2px 8px rgba(0,0,0,0.12)",
                                      }
                                    : {
                                        backgroundColor: "var(--surface)",
                                        color: "var(--ink)",
                                        borderColor: "var(--hairline)",
                                      }
                                }
                              >
                                <div className="flex w-full items-center justify-between gap-2">
                                  <span
                                    className="font-mono text-[10px] font-semibold"
                                    style={{
                                      color: isSelected
                                        ? "inherit"
                                        : tRisk
                                          ? "var(--signal-red-text)"
                                          : "var(--signal-green)",
                                    }}
                                  >
                                    {tRisk ? "HIGH" : "SAFE"}
                                  </span>
                                  <div className="flex items-center gap-1">
                                    {[1, 2, 3, 4].map((d) => (
                                      <span
                                        key={d}
                                        className="h-1.5 w-1.5 rounded-full"
                                        style={{
                                          backgroundColor:
                                            d <= tPower
                                              ? isSelected
                                                ? "var(--surface)"
                                                : tRisk
                                                  ? "var(--signal-red)"
                                                  : "var(--signal-green)"
                                              : isSelected
                                                ? "color-mix(in srgb, var(--surface) 32%, transparent)"
                                                : "var(--hairline-strong)",
                                        }}
                                      />
                                    ))}
                                  </div>
                                </div>
                                <div>
                                  <div className="font-heading text-sm font-bold leading-snug">
                                    {lens === "plain"
                                      ? tile.labelPlain
                                      : tile.labelEngineer}
                                  </div>
                                  <div className="mt-0.5 font-ui text-xs opacity-75">
                                    {lens === "plain"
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
                            <div>
                              <div className="font-mono text-[10px] font-bold uppercase text-[var(--ink-secondary)]">
                                DETAIL NOTE ·{" "}
                                {lens === "plain"
                                  ? activeTileInZone.labelPlain
                                  : activeTileInZone.labelEngineer}
                              </div>
                              <p className="mt-1 text-xs leading-relaxed sm:text-sm">
                                {lens === "plain"
                                  ? activeTileInZone.notePlain
                                  : activeTileInZone.noteEngineer}
                              </p>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              /* Editable JSON Manifest View */
              <div className="space-y-3">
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
                  className="nordic-subcard w-full resize-y p-4 font-mono text-xs leading-relaxed text-[var(--ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)]"
                />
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

          {/* RIGHT 7 COLS: STEPS 4, 5, 6 */}
          <div className="space-y-8 lg:col-span-7">
            {/* STEP 4: FIG 4 · POSTURE TELEMETRY */}
            <section className="nordic-card p-7 sm:p-8">
              <div className="mb-6 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--hairline)] pb-5">
                <div className="flex items-center gap-2.5">
                  <span className="step-pin">4</span>
                  <div>
                    <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--ink-secondary)]">
                      FIG 4 · POSTURE TELEMETRY
                    </span>
                    <h2 className="font-heading text-xl font-bold sm:text-2xl">
                      Four Safety Dimensions
                    </h2>
                  </div>
                </div>
                <span className="font-mono text-[11px] text-[var(--ink-secondary)]">
                  GREEN RING = SAFE TARGET
                </span>
              </div>

              <div className="grid grid-cols-1 items-center gap-6 md:grid-cols-12">
                <div className="flex items-center justify-center md:col-span-5">
                  <PostureRadarFigure
                    pillars={radarPillars}
                    isCritical={isCritical}
                    lockdownSimulated={lockdownSimulated}
                  />
                </div>
                <div className="space-y-3 md:col-span-7">
                  {pillarRows.map((p) => {
                    const risky = p.score >= 40 && !lockdownSimulated;
                    const barCol = risky ? "var(--signal-red)" : "var(--signal-green)";
                    return (
                      <div key={p.name} className="nordic-subcard space-y-2 p-3.5">
                        <div className="flex items-center justify-between">
                          <span className="font-heading text-sm font-bold">
                            {p.name}
                          </span>
                          <span
                            className="font-mono text-xs font-bold tabular-nums"
                            style={{ color: barCol }}
                          >
                            {p.score}/100
                          </span>
                        </div>
                        <div className="h-2 overflow-hidden rounded-full bg-[var(--surface-birch)]">
                          <div
                            className="iso-transition h-full rounded-full transition-all duration-300"
                            style={{
                              width: `${p.score}%`,
                              backgroundColor: barCol,
                            }}
                          />
                        </div>
                        <p className="text-xs text-[var(--ink-secondary)]">
                          {p.desc}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            </section>

            {/* STEP 5: FIG 5 · LEAST-PRIVILEGE FIX */}
            <section
              ref={fixSectionRef}
              id="remediation-section"
              className="nordic-card space-y-6 p-7 sm:p-8"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--hairline)] pb-5">
                <div className="flex items-center gap-2.5">
                  <span className="step-pin">5</span>
                  <div>
                    <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--ink-secondary)]">
                      FIG 5 · LEAST-PRIVILEGE FIX
                    </span>
                    <h2 className="font-heading text-xl font-bold sm:text-2xl">
                      Lock Down Permissions
                    </h2>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setLockdownSimulated((prev) => {
                      const next = !prev;
                      showToast(
                        next
                          ? "Previewing locked-down least-privilege posture."
                          : "Returned to current configuration."
                      );
                      return next;
                    });
                  }}
                  aria-pressed={lockdownSimulated}
                  className="min-h-[42px] cursor-pointer rounded-full px-4 py-2 font-ui text-xs font-semibold shadow-xs transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)] md:min-h-0"
                  style={{
                    backgroundColor: lockdownSimulated
                      ? "var(--ink)"
                      : "var(--signal-green)",
                    color: lockdownSimulated
                      ? "var(--surface)"
                      : "var(--signal-green-ink)",
                  }}
                >
                  {lockdownSimulated
                    ? "Reset to Current Posture"
                    : "Preview Locked-Down State"}
                </button>
              </div>

              {/* Key-Shaving Hardware Visual */}
              <div className="birch-panel flex flex-wrap items-center gap-4 p-5">
                <KeyShavingGraphic effectiveSafe={effectiveSafe} />
                <div className="min-w-[200px] flex-1">
                  <div
                    className="font-mono text-[10px] font-bold uppercase"
                    style={{
                      color: effectiveSafe
                        ? "var(--signal-green)"
                        : "var(--signal-red)",
                    }}
                  >
                    {effectiveSafe
                      ? "LEAST-PRIVILEGE PROFILE ACTIVE"
                      : "KEY-SCOPING & PERIMETER LOCKDOWN"}
                  </div>
                  <div className="mt-0.5 font-heading text-base font-bold sm:text-lg">
                    {effectiveSafe
                      ? "Master permissions trimmed to a single scoped access lock."
                      : "Trim excessive master key teeth & seal unverified external exits."}
                  </div>
                </div>
              </div>

              {/* Proportional Before / After Bars */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="nordic-subcard space-y-2 p-4">
                  <div className="flex items-center justify-between">
                    <span className="font-heading text-sm font-bold">
                      Current Configuration
                    </span>
                    <span
                      className="font-mono text-xs font-bold"
                      style={{ color: "var(--signal-red)" }}
                    >
                      {removedPills.length + keptPills.length} Keys
                    </span>
                  </div>
                  <div className="h-2.5 overflow-hidden rounded-full bg-[var(--surface-birch)]">
                    <div
                      className="iso-transition h-full rounded-full transition-all duration-300"
                      style={{
                        width: effectiveSafe ? "22%" : "90%",
                        backgroundColor: "var(--signal-red)",
                      }}
                    />
                  </div>
                </div>
                <div className="nordic-subcard space-y-2 p-4">
                  <div className="flex items-center justify-between">
                    <span className="font-heading text-sm font-bold">
                      Recommended Configuration
                    </span>
                    <span
                      className="font-mono text-xs font-bold"
                      style={{ color: "var(--signal-green)" }}
                    >
                      {keptPills.length} Safe Key{keptPills.length === 1 ? "" : "s"}
                    </span>
                  </div>
                  <div className="h-2.5 overflow-hidden rounded-full bg-[var(--surface-birch)]">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: "22%",
                        backgroundColor: "var(--signal-green)",
                      }}
                    />
                  </div>
                </div>
              </div>

              {/* Removed vs Retained Chips */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="nordic-subcard space-y-2.5 p-4">
                  <div
                    className="font-mono text-[10px] font-bold uppercase"
                    style={{ color: "var(--signal-red-text)" }}
                  >
                    PERMISSIONS REMOVED
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {removedPills.map((item) => (
                      <span
                        key={item}
                        className={`rounded-lg px-2.5 py-1 font-ui text-xs font-medium ${
                          isCritical ? "line-through" : ""
                        }`}
                        style={{
                          backgroundColor: "var(--signal-red-bg)",
                          color: "var(--signal-red-text)",
                        }}
                      >
                        {item}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="nordic-subcard space-y-2.5 p-4">
                  <div
                    className="font-mono text-[10px] font-bold uppercase"
                    style={{ color: "var(--signal-green)" }}
                  >
                    SAFE CONTROLS RETAINED
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {keptPills.map((item) => (
                      <span
                        key={item}
                        className="rounded-lg px-2.5 py-1 font-ui text-xs font-medium"
                        style={{
                          backgroundColor: "var(--signal-green-bg)",
                          color: "var(--signal-green)",
                        }}
                      >
                        ✓ {item}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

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
                    {drawerOpen ? "▾" : "▸"} View Automated Remediation Script (
                    {result.remediation.format})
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
                      className="nordic-subcard max-h-[380px] overflow-auto p-4 font-mono text-xs leading-relaxed text-[#F5F5F7] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)]"
                      style={{ backgroundColor: "var(--surface-code)" }}
                    >
                      <code>{result.remediation.snippet}</code>
                    </pre>
                  </div>
                )}
              </div>
            </section>

            {/* STEP 6: FIG 6 · COMPLIANCE CHECKLIST */}
            <section className="nordic-card p-7 sm:p-8">
              <div className="mb-6 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--hairline)] pb-5">
                <div className="flex items-center gap-2.5">
                  <span className="step-pin">6</span>
                  <div>
                    <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--ink-secondary)]">
                      FIG 6 · COMPLIANCE CHECKLIST
                    </span>
                    <h2 className="font-heading text-xl font-bold sm:text-2xl">
                      Security Standards Alignment
                    </h2>
                  </div>
                </div>
                <span className="font-mono text-[11px] text-[var(--ink-secondary)]">
                  OWASP · NIST · ISO · SOC 2
                </span>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {complianceCards.map((c) => (
                  <div
                    key={c.code}
                    className="nordic-subcard flex flex-col justify-between gap-2.5 p-4"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-bold">
                        {c.code}
                      </span>
                      <span
                        className="rounded-full px-2.5 py-0.5 font-ui text-[11px] font-semibold"
                        style={{
                          backgroundColor: c.pass
                            ? "var(--signal-green-bg)"
                            : "var(--signal-red-bg)",
                          color: c.pass
                            ? "var(--signal-green)"
                            : "var(--signal-red-text)",
                        }}
                      >
                        {c.pass ? "PASS" : "FAIL"}
                      </span>
                    </div>
                    <div>
                      <div className="font-heading text-base font-bold">
                        {c.title}
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-[var(--ink-secondary)] sm:text-sm">
                        {c.desc}
                      </p>
                    </div>
                  </div>
                ))}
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
