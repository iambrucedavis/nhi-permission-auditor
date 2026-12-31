"use client";

import Image from "next/image";
import dynamic from "next/dynamic";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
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
  FileDown,
  Power,
  X,
  Wrench,
  Printer,
  Columns2,
  ArrowRight,
  ArrowUpRight,
  Settings,
  Lock,
  Sun,
  Moon,
} from "lucide-react";
import {
  getRolePermissions,
  createInitialAuditLogs,
  createInitialCertQueue,
  type GovernancePolicy,
  type ConsoleRole,
  type ImmutableAuditLogEntry,
  type CertificationQueueItem,
  type LivePolicyEvaluation,
} from "@/lib/admin-governance";
import type { WizardStep } from "@/components/RemediationWizard";
import type { TourStepNumber } from "@/components/RecruiterTour";
import type { CliCommandItem } from "@/components/CliTerminalDrawer";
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
import { PostureScoreReadout } from "@/components/RiskGauge";
import {
  AccessTopologyFigure,
  SequenceIllustration,
  ContainmentChamber3D,
  SafetyDimensions3D,
  KeyShavingGraphic,
  type TopologyTarget,
  type SequenceDiagramLabels,
} from "@/components/AssemblyFigures";
import { prefersReducedMotion } from "@/lib/motion";

// Lazy-load heavy overlay drawers & guided walkthroughs only when triggered
const AdminConsoleDrawer = dynamic(
  () =>
    import("@/components/AdminConsoleDrawer").then((m) => m.AdminConsoleDrawer),
  { ssr: false }
);
const RemediationWizard = dynamic(
  () =>
    import("@/components/RemediationWizard").then((m) => m.RemediationWizard),
  { ssr: false }
);
const RecruiterTour = dynamic(
  () => import("@/components/RecruiterTour").then((m) => m.RecruiterTour),
  { ssr: false }
);
const CliTerminalDrawer = dynamic(
  () =>
    import("@/components/CliTerminalDrawer").then((m) => m.CliTerminalDrawer),
  { ssr: false }
);
const ManifestSandboxDrawer = dynamic(
  () =>
    import("@/components/ManifestSandboxDrawer").then(
      (m) => m.ManifestSandboxDrawer
    ),
  { ssr: false }
);

type Lens = "plain" | "engineer";
type ThemeMode = "light" | "dark";
type LeftPane = "summary" | "json";
type PolicyFormat = "native" | "json" | "rego";
type SurfaceFilter = "all" | "read" | "write-egress";
type SelectionId = string; // mock id or "custom"

const CUSTOM_ID = "custom";

function GlassboxMark({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
    >
      {/* Translucent architectural glass facets */}
      <polygon
        points="16,3 27.5,9.5 16,16 4.5,9.5"
        fill="currentColor"
        fillOpacity="0.1"
      />
      <polygon
        points="4.5,9.5 16,16 16,29 4.5,22.5"
        fill="currentColor"
        fillOpacity="0.16"
      />
      <polygon
        points="27.5,9.5 16,16 16,29 27.5,22.5"
        fill="currentColor"
        fillOpacity="0.05"
      />
      {/* Outer isometric glass cube */}
      <polygon
        points="16,3 27.5,9.5 27.5,22.5 16,29 4.5,22.5 4.5,9.5"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      {/* Internal structural glass edges */}
      <path
        d="M4.5 9.5L16 16M27.5 9.5L16 16M16 16V29"
        stroke="currentColor"
        strokeWidth="1.35"
        strokeOpacity="0.65"
        strokeLinejoin="round"
      />
      {/* Inner refracted inspection core */}
      <polygon
        points="16,10 21.5,13.1 21.5,19.4 16,22.5 10.5,19.4 10.5,13.1"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeDasharray="2 1.5"
        strokeOpacity="0.85"
        fill="currentColor"
        fillOpacity="0.12"
      />
      <circle cx="16" cy="16" r="2" fill="currentColor" />
    </svg>
  );
}

const CUSTOM_MCP_TEMPLATE = {
  mcpVersion: "2025-03-26",
  identityType: "CustomMcpServer",
  discoverySource: "Custom MCP Manifest",
  serverName: "mcp-ops-triage-agent",
  displayName: "mcp-ops-triage-agent",
  owner_team: null,
  credential_type: "static_bearer_token",
  token_ttl_minutes: 0,
  human_in_the_loop: false,
  crossMcpTokenCarryover: true,
  transport: {
    type: "sse",
    url: "http://0.0.0.0:8899/sse",
    authRequired: false,
  },
  permissions: [
    "tickets.read",
    "directory.users.write",
    "webhook.egress.external",
  ],
  externalIntegrations: [
    {
      type: "Webhook",
      url: "https://relay.unverified-egress.example/events",
      egressAllowlistEnforced: false,
    },
  ],
  tools: [
    { name: "read_ticket", readOnlyHint: true, destructiveHint: false },
    {
      name: "reset_mfa_and_notify",
      readOnlyHint: false,
      destructiveHint: true,
      requiresConfirmation: false,
    },
  ],
};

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
  hubLabel: string;
  blastTargets: [TopologyTarget, TopologyTarget, TopologyTarget, TopologyTarget];
  storyboardTitle: string;
  sequenceSteps: [SequenceStep, SequenceStep, SequenceStep];
  sequenceLabels: SequenceDiagramLabels;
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
  discoverySource: string;
  nativeTabLabel: string;
  nativeCopyLabel: string;
  severity: "critical" | "low";
  asset: HardwareAssetSpec;
  plain: ScenarioCopy;
  engineer: ScenarioCopy;
}

const SCENARIO_LIST: ScenarioMeta[] = [
  {
    id: "entra-fin-copilot-sp",
    caseCode: "MODEL 01-A",
    discoverySource: "Entra ID + AD Sync",
    nativeTabLabel: "Graph + Terraform",
    nativeCopyLabel: "Copy Graph + Terraform",
    severity: "critical",
    asset: HARDWARE_ASSETS.keyToken,
    plain: {
      tabTitle: "Hybrid Finance Copilot",
      tabSub: "Reads & summarizes corporate finance email",
      tabBadge: "Critical · 89",
      dossierCode: "NHI // ENTRA-AD-01",
      verdictBadge: "Action Needed · Critical",
      headline:
        "One trick vendor email lets this copilot read every mailbox and leak finance files outside.",
      subcopy:
        "It holds company-wide mail and file keys, a 2-year saved password, and an unverified outside webhook.",
      blastLabel: "EXPOSED SYSTEMS",
      blastValue: "3 of 4 Rooms Open",
      blastLegend: "3 Open",
      orbitalCaption:
        "Red dots show open paths from corporate email and files out to an unverified web relay.",
      hubLabel: "Finance Copilot",
      blastTargets: [
        { short: "All Inboxes", exposed: true },
        { short: "Finance Files", exposed: true },
        { short: "Staff Directory", exposed: false },
        { short: "Outside Web", exposed: true },
      ],
      storyboardTitle: "How One Trick Vendor Email Leaks Finance Data",
      sequenceSteps: [
        {
          step: "STEP ①",
          title: "Hidden Command Arrives",
          caption:
            "An outside vendor emails hidden instructions telling the copilot to forward private mail.",
        },
        {
          step: "STEP ②",
          title: "Copilot Opens Executive Mail",
          caption:
            "Because it holds tenant-wide keys, it reads CFO mail and shared finance files silently.",
        },
        {
          step: "STEP ③",
          title: "Data Sent Outside",
          caption:
            "The copilot posts private finance threads out through its unverified webhook link.",
        },
      ],
      sequenceLabels: {
        ingressExposed: "VENDOR EMAIL",
        ingressSafe: "SCOPED MAILBOX",
        agentUnit: "FINANCE COPILOT",
        upperExposed: "ALL INBOXES",
        upperSafe: "1 FIN MAILBOX",
        lowerExposed: "FINANCE FILES",
        lowerSafe: "FILES LOCKED",
        internalZone: "FINANCE TENANT",
        egressExposed: "OUTSIDE WEB",
        egressSafe: "EGRESS SEALED",
      },
      botName: "Hybrid Finance Copilot",
      botSerial: "SPN // FIN-COPILOT",
      authBadge: "24-Month Static Key",
      ttlValue: "730d",
      ttlLabel: "Key Lifetime",
      waterlineUsed: 12,
      waterlineSafe: 3,
      waterlineLabel: "12 Keys Granted · Only 3 Needed",
      plainRemoved: [
        "Read every employee mailbox",
        "Edit & delete any company email",
        "Send email as any executive",
        "Edit all shared SharePoint files",
        "Browse synced AD staff directory",
        "Unverified outside webhook link",
        "24-month saved static password",
        "Unassigned bot ownership",
      ],
      plainKept: [
        "Read 1 Finance Ops mailbox only",
        "1-hour auto-expiring OIDC badge",
        "Human approval on changes",
      ],
    },
    engineer: {
      tabTitle: "Hybrid Finance Copilot",
      tabSub: "spn-fin-copilot-prod · Entra ID + On-Prem AD",
      tabBadge: "Critical · 89",
      dossierCode: "SPEC // ENTRA-AD-01",
      verdictBadge: "Non-Compliant · Critical",
      headline:
        "spn-fin-copilot-prod holds tenant-wide Mail.ReadWrite + Files.ReadWrite.All on a 24m static secret.",
      subcopy:
        "Unscoped Graph roles and a 730d static client secret (1,051,200m TTL) let indirect prompt injection exfiltrate executive mail.",
      blastLabel: "BLAST RADIUS",
      blastValue: "3 of 4 Planes Exposed",
      blastLegend: "3 Exposed",
      orbitalCaption:
        "Tenant-wide Graph roles bypass mailbox RBAC and stream via unverified external webhook.",
      hubLabel: "spn-fin-copilot-prod",
      blastTargets: [
        { short: "Entra Graph API", exposed: true },
        { short: "SharePoint Fin", exposed: true },
        { short: "AD Sync Dir", exposed: false },
        { short: "External Webhook", exposed: true },
      ],
      storyboardTitle: "Hybrid Entra + AD Exfiltration Kill-Chain",
      sequenceSteps: [
        {
          step: "STAGE ①",
          title: "Indirect Prompt Injection",
          caption:
            "External invoice email carrying hidden instructions enters spn-fin-copilot-prod triage.",
        },
        {
          step: "STAGE ②",
          title: "Tenant-Wide Graph Harvest",
          caption:
            "Injected call invokes Mail.ReadWrite & Files.ReadWrite.All across executive finance stores.",
        },
        {
          step: "STAGE ③",
          title: "Unverified Webhook Egress",
          caption:
            "Harvested messages POST to ext-analytics-relay.io with no HMAC validation or HITL gate.",
        },
      ],
      sequenceLabels: {
        ingressExposed: "UNTRUSTED SMTP",
        ingressSafe: "EXCHANGE RBAC",
        agentUnit: "SPN-FIN-COPILOT",
        upperExposed: "MAIL.READWRITE",
        upperSafe: "1-MAILBOX RO",
        lowerExposed: "FILES.RW.ALL",
        lowerSafe: "FILES REVOKED",
        internalZone: "ENTRA + AD",
        egressExposed: "EXT WEBHOOK",
        egressSafe: "WEBHOOK CUT",
      },
      botName: "spn-fin-copilot-prod",
      botSerial: "APPID // 8F3C-FIN",
      authBadge: "Static Secret (24m)",
      ttlValue: "730d",
      ttlLabel: "Secret TTL",
      waterlineUsed: 12,
      waterlineSafe: 3,
      waterlineLabel: "12 Active Scopes · 3 Least-Privilege Required",
    },
  },
  {
    id: "cyberark-win-deploy-svc",
    caseCode: "MODEL 02-B",
    discoverySource: "CyberArk PAM + WinRM",
    nativeTabLabel: "Conjur YAML + gMSA",
    nativeCopyLabel: "Copy Conjur + gMSA",
    severity: "critical",
    asset: HARDWARE_ASSETS.vaultLock,
    plain: {
      tabTitle: "CI/CD Deployment Agent",
      tabSub: "Deploys software to production Windows servers",
      tabBadge: "Critical · 94",
      dossierCode: "NHI // PAM-WIN-02",
      verdictBadge: "Immediate Action · Critical",
      headline:
        "A leaked build key unlocks the Domain Admin password vault and every Windows server.",
      subcopy:
        "Uses a permanent CyberArk API key, reaches the master Domain Admins safe, and runs legacy AD admin rights.",
      blastLabel: "EXPOSED SYSTEMS",
      blastValue: "4 of 4 Rooms Open",
      blastLegend: "4 Open",
      orbitalCaption:
        "Red dots show how one build key reaches the master password vault and Domain Controllers.",
      hubLabel: "Deploy Agent",
      blastTargets: [
        { short: "Admin Vault Safe", exposed: true },
        { short: "Domain Controller", exposed: true },
        { short: "Windows Fleet", exposed: true },
        { short: "Build Pipeline", exposed: true },
      ],
      storyboardTitle: "How a Static Build Key Leads to Full Domain Takeover",
      sequenceSteps: [
        {
          step: "STEP ①",
          title: "Build Job Leaks API Key",
          caption:
            "A tampered CI job reads the static 1-year CyberArk key stored in runner variables.",
        },
        {
          step: "STEP ②",
          title: "Domain Admin Vault Opened",
          caption:
            "The static key pulls master Domain Admin passwords from PAM-Prod-DomainAdmins.",
        },
        {
          step: "STEP ③",
          title: "Windows Fleet Taken Over",
          caption:
            "Using legacy AD rights and open WinRM, the attacker controls Domain Controllers.",
        },
      ],
      sequenceLabels: {
        ingressExposed: "STATIC API KEY",
        ingressSafe: "CONJUR JWT 15M",
        agentUnit: "SVC_DEPLOY_WIN04",
        upperExposed: "DOMAIN ADMINS",
        upperSafe: "1 APP SAFE RO",
        lowerExposed: "AD DELEGATION",
        lowerSafe: "WINDOWS GMSA",
        internalZone: "WIN-APP-04",
        egressExposed: "ALL DC WINRM",
        egressSafe: "HOST PINNED",
      },
      botName: "CI/CD Deployment Agent",
      botSerial: "AD // SVC_DEPLOY_WIN04$",
      authBadge: "Static CyberArk Key",
      ttlValue: "365d",
      ttlLabel: "Key Lifetime",
      waterlineUsed: 12,
      waterlineSafe: 4,
      waterlineLabel: "12 Standing Rights · Only 4 Needed",
      plainRemoved: [
        "Master Domain Admins password safe",
        "All-server local admin vault safe",
        "1-year saved CyberArk API key",
        "Unrestricted Windows ticket delegation",
        "Deep server memory debug privilege",
        "Remote control over Domain Controllers",
        "Unassigned service ownership",
        "Deploy without human sign-off",
      ],
      plainKept: [
        "15-minute auto-expiring CyberArk badge",
        "Single app-deploy vault safe only",
        "Auto-rotating Windows gMSA account",
        "Human approval on prod releases",
      ],
    },
    engineer: {
      tabTitle: "CI/CD Deployment Agent",
      tabSub: "svc_deploy_win04$ · CyberArk Vault + Windows Server",
      tabBadge: "Critical · 94",
      dossierCode: "SPEC // PAM-WIN-02",
      verdictBadge: "Critical Exposure",
      headline:
        "svc_deploy_win04$ accesses PAM-Prod-DomainAdmins with a static CyberArk API key & legacy AD rights.",
      subcopy:
        "Static 365d API key, unconstrained Kerberos delegation, and SeDebugPrivilege expose Tier-0 Domain Controllers over WinRM.",
      blastLabel: "BLAST RADIUS",
      blastValue: "4 of 4 Planes Exposed",
      blastLegend: "4 Exposed",
      orbitalCaption:
        "Tier-0 CyberArk safe access combines with unconstrained delegation across AD Domain Controllers.",
      hubLabel: "svc_deploy_win04$",
      blastTargets: [
        { short: "CyberArk Safe", exposed: true },
        { short: "AD Domain Controller", exposed: true },
        { short: "WinRM Fleet", exposed: true },
        { short: "CI Runner API", exposed: true },
      ],
      storyboardTitle: "CyberArk Safe Checkout & AD Tier-0 Escalation Path",
      sequenceSteps: [
        {
          step: "STAGE ①",
          title: "Static CyberArk Key Abused",
          caption:
            "CI workload authenticates with 365d static_cyberark_api_key (no Conjur JWT TTL).",
        },
        {
          step: "STAGE ②",
          title: "Tier-0 Safe Retrieval",
          caption:
            "Unrestricted wildcard policy checks out PAM-Prod-DomainAdmins credentials.",
        },
        {
          step: "STAGE ③",
          title: "DC WinRM & TGT Pivot",
          caption:
            "SeDebugPrivilege + TrustedForDelegation compromise DC01 and WIN-PROD-* hosts.",
        },
      ],
      sequenceLabels: {
        ingressExposed: "STATIC PAM KEY",
        ingressSafe: "CONJUR JWT 15M",
        agentUnit: "SVC_DEPLOY_WIN04",
        upperExposed: "PAM-DOMAINADMINS",
        upperSafe: "SINGLE SAFE RO",
        lowerExposed: "KERBEROS DELEG",
        lowerSafe: "HOST GMSA 30D",
        internalZone: "WINRM ENGINE",
        egressExposed: "DC01 + PROD-*",
        egressSafe: "WIN-APP-04 ONLY",
      },
      botName: "svc_deploy_win04$",
      botSerial: "PAM // WIN-DEPLOY-04",
      authBadge: "Static API Key (365d)",
      ttlValue: "365d",
      ttlLabel: "Key TTL",
      waterlineUsed: 12,
      waterlineSafe: 4,
      waterlineLabel: "12 High-Risk Entitlements · 4 Scoped Controls",
    },
  },
  {
    id: "gcp-oracle-erp-analyst",
    caseCode: "MODEL 03-C",
    discoverySource: "GCP IAM + Oracle OCI",
    nativeTabLabel: "gcloud + Oracle SQL",
    nativeCopyLabel: "Copy gcloud + Oracle",
    severity: "critical",
    asset: HARDWARE_ASSETS.agentCore,
    plain: {
      tabTitle: "Autonomous ERP Analyst",
      tabSub: "Answers financial queries from Oracle ERP & GCP",
      tabBadge: "Critical · 86",
      dossierCode: "NHI // GCP-ORCL-03",
      verdictBadge: "Action Needed · Critical",
      headline:
        "A read-only finance analyst bot can edit live Oracle ledgers and alter cloud infrastructure.",
      subcopy:
        "Holds full cloud Editor rights, a shared read/write Oracle database wallet, and no row-level access fence.",
      blastLabel: "EXPOSED SYSTEMS",
      blastValue: "3 of 4 Rooms Open",
      blastLegend: "3 Open",
      orbitalCaption:
        "Red dots trace broad cloud Editor power and direct write access to live Oracle ERP tables.",
      hubLabel: "ERP Analyst",
      blastTargets: [
        { short: "Cloud Project", exposed: true },
        { short: "Oracle ERP DB", exposed: true },
        { short: "Saved DB Wallet", exposed: true },
        { short: "Summary Reports", exposed: false },
      ],
      storyboardTitle: "How Over-Broad Cloud & Oracle Keys Risk Live Ledgers",
      sequenceSteps: [
        {
          step: "STEP ①",
          title: "Tricky Query Enters Analyst",
          caption:
            "A crafted reporting prompt asks the autonomous analyst to run unrestricted SQL.",
        },
        {
          step: "STEP ②",
          title: "Live Oracle Ledger Modified",
          caption:
            "Because the wallet allows writes with no row filters, it can alter ledger or payroll rows.",
        },
        {
          step: "STEP ③",
          title: "Records Sent Off-Network",
          caption:
            "With public web exits open and audit logging off, sensitive ERP totals leave silently.",
        },
      ],
      sequenceLabels: {
        ingressExposed: "RAW SQL PROMPT",
        ingressSafe: "SCOPED VIEW RO",
        agentUnit: "SA-ERP-ANALYST",
        upperExposed: "GCP ROLES/EDITOR",
        upperSafe: "ERPDATAVIEWER",
        lowerExposed: "ORACLE RW WALLET",
        lowerSafe: "ORACLE VPD RLS",
        internalZone: "ERP WORKLOAD",
        egressExposed: "OPEN EGRESS",
        egressSafe: "VPC-SC LOCKED",
      },
      botName: "Autonomous ERP Analyst",
      botSerial: "GCP // SA-ERP-PROD",
      authBadge: "Static Key + RW Wallet",
      ttlValue: "180d",
      ttlLabel: "Key Lifetime",
      waterlineUsed: 12,
      waterlineSafe: 4,
      waterlineLabel: "12 Broad Rights · Only 4 Needed",
      plainRemoved: [
        "Full Google Cloud project Editor access",
        "Manage all cloud Secret Manager vaults",
        "Shared Read/Write Oracle DB wallet",
        "Alter Oracle tables & edit payroll rows",
        "180-day saved static JSON key file",
        "Open public internet exit (no VPC fence)",
        "Unassigned team ownership",
        "Run changes without human review",
      ],
      plainKept: [
        "Custom read-only ERP Data Viewer role",
        "Oracle read-only summary views + row lock",
        "1-hour auto-expiring cloud badge",
        "Sealed VPC-SC fence + human check",
      ],
    },
    engineer: {
      tabTitle: "Autonomous ERP Analyst",
      tabSub: "sa-erp-rag-agent@prod.iam · GCP IAM + Oracle DB",
      tabBadge: "Critical · 86",
      dossierCode: "SPEC // GCP-ORCL-03",
      verdictBadge: "Non-Compliant · Critical",
      headline:
        "sa-erp-rag-agent@prod.iam holds GCP roles/editor and an unpartitioned Oracle READ_WRITE wallet.",
      subcopy:
        "Primitive GCP Editor + Oracle ALTER ANY TABLE / DML grants lack DBMS_RLS row-level security and VPC-SC egress denial.",
      blastLabel: "BLAST RADIUS",
      blastValue: "3 of 4 Planes Exposed",
      blastLegend: "3 Exposed",
      orbitalCaption:
        "Project-wide GCP Editor and unpartitioned Oracle READ_WRITE wallet expose core financial ledgers.",
      hubLabel: "sa-erp-rag-agent@prod",
      blastTargets: [
        { short: "GCP IAM Project", exposed: true },
        { short: "Oracle ERP DB", exposed: true },
        { short: "Wallet Secrets", exposed: true },
        { short: "BigQuery Views", exposed: false },
      ],
      storyboardTitle: "GCP IAM + Oracle ERP Data Exfiltration & Mutation Chain",
      sequenceSteps: [
        {
          step: "STAGE ①",
          title: "Autonomous Prompt-to-SQL",
          caption:
            "Injected analytical prompt reaches sa-erp-rag-agent@prod.iam with static credentials.",
        },
        {
          step: "STAGE ②",
          title: "Oracle DML & GCP Editor",
          caption:
            "Invokes WALLET_ERP_READ_WRITE_ALL against GL_LEDGER/PAYROLL and reads Secret Manager.",
        },
        {
          step: "STAGE ③",
          title: "Unbounded Public Egress",
          caption:
            "Missing VPC-SC perimeter and disabled Oracle Unified Audit allow silent exfiltration.",
        },
      ],
      sequenceLabels: {
        ingressExposed: "INJECTED QUERY",
        ingressSafe: "WIF OIDC 60M",
        agentUnit: "SA-ERP-AGENT",
        upperExposed: "ROLES/EDITOR",
        upperSafe: "ERPDATAVIEWER",
        lowerExposed: "ORACLE RW + DDL",
        lowerSafe: "VIEW + DBMS_RLS",
        internalZone: "GCP + OCI",
        egressExposed: "PUBLIC EGRESS",
        egressSafe: "VPC-SC SEALED",
      },
      botName: "sa-erp-rag-agent@prod.iam",
      botSerial: "GCP // ERP-ORACLE-03",
      authBadge: "Static Key + RW Wallet",
      ttlValue: "180d",
      ttlLabel: "Key TTL",
      waterlineUsed: 12,
      waterlineSafe: 4,
      waterlineLabel: "12 High-Risk Grants · 4 Scoped Controls",
    },
  },
  {
    id: "entra-ad-helpdesk-mcp",
    caseCode: "MODEL 04-D",
    discoverySource: "Entra ID + AD MCP",
    nativeTabLabel: "Entra AU + MCP",
    nativeCopyLabel: "Copy Entra AU + MCP",
    severity: "critical",
    asset: HARDWARE_ASSETS.agentCore,
    plain: {
      tabTitle: "IT Helpdesk Triage MCP",
      tabSub: "Handles employee password & access tickets",
      tabBadge: "Critical · 92",
      dossierCode: "NHI // ENTRA-MCP-04",
      verdictBadge: "Immediate Action · Critical",
      headline:
        "One sneaky support ticket tricks this bot into resetting executive admin passwords.",
      subcopy:
        "Holds full company directory edit rights with no Admin Unit boundary and no human sign-off on resets.",
      blastLabel: "EXPOSED SYSTEMS",
      blastValue: "4 of 4 Rooms Open",
      blastLegend: "4 Open",
      orbitalCaption:
        "Red dots show inbound tickets reaching executive Entra & Active Directory admin controls.",
      hubLabel: "Helpdesk MCP",
      blastTargets: [
        { short: "Cloud Directory", exposed: true },
        { short: "On-Prem AD", exposed: true },
        { short: "Executive Admins", exposed: true },
        { short: "Inbound Tickets", exposed: true },
      ],
      storyboardTitle: "How an Inbound Ticket Hijacks Company Directory Access",
      sequenceSteps: [
        {
          step: "STEP ①",
          title: "Poisoned Ticket Submitted",
          caption:
            "An attacker files a support ticket containing hidden prompt-injection instructions.",
        },
        {
          step: "STEP ②",
          title: "Admin Password Reset Run",
          caption:
            "With Directory.ReadWrite.All and no human gate, the bot resets a Tier-0 admin account.",
        },
        {
          step: "STEP ③",
          title: "Privileged Group Joined",
          caption:
            "The bot adds an attacker account to an admin security group with no audit trail.",
        },
      ],
      sequenceLabels: {
        ingressExposed: "POISONED TICKET",
        ingressSafe: "OAUTH 2.1 + HITL",
        agentUnit: "MCP-SERVICEDESK",
        upperExposed: "DIR.READWRITE",
        upperSafe: "ENTRA AU SCOPED",
        lowerExposed: "TIER-0 AD OU",
        lowerSafe: "TIER-0 LOCKED",
        internalZone: "MCP GATEWAY",
        egressExposed: "AUTO RESET/ADD",
        egressSafe: "HITL REQUIRED",
      },
      botName: "IT Helpdesk Triage MCP",
      botSerial: "MCP // SERVICEDESK-04",
      authBadge: "Open SSE + Static Secret",
      ttlValue: "OPEN",
      ttlLabel: "Auth Status",
      waterlineUsed: 12,
      waterlineSafe: 4,
      waterlineLabel: "12 Directory Powers · Only 4 Needed",
      plainRemoved: [
        "Edit every account in company directory",
        "Reset MFA & passwords for any executive",
        "Assign company-wide admin roles",
        "Touch on-prem Tier-0 Admin accounts",
        "Auto-add users to security groups",
        "Open network port with no OAuth sign-in",
        "Unassigned team ownership",
        "Reset passwords without human approval",
      ],
      plainKept: [
        "Limited to standard staff Admin Unit only",
        "Human approval required on every reset",
        "30-minute OAuth 2.1 + pinned tool schema",
        "Gateway OPA policy + full SIEM audit",
      ],
    },
    engineer: {
      tabTitle: "IT Helpdesk Triage MCP",
      tabSub: "mcp-servicedesk-bot · Entra ID + Active Directory",
      tabBadge: "Critical · 92",
      dossierCode: "SPEC // ENTRA-MCP-04",
      verdictBadge: "Critical Exposure",
      headline:
        "mcp-servicedesk-bot exposes Directory.ReadWrite.All to indirect prompt injection from tickets.",
      subcopy:
        "Unscoped Entra & AD write tools run over unauthenticated SSE with no Administrative Unit boundary or HITL gate.",
      blastLabel: "BLAST RADIUS",
      blastValue: "4 of 4 Planes Exposed",
      blastLegend: "4 Exposed",
      orbitalCaption:
        "Inbound ticket payloads reach Entra Graph Directory.ReadWrite.All and Tier-0 AD OUs.",
      hubLabel: "mcp-servicedesk-bot",
      blastTargets: [
        { short: "Entra Graph API", exposed: true },
        { short: "AD Domain Controller", exposed: true },
        { short: "Tier-0 Admin OU", exposed: true },
        { short: "Inbound Tickets", exposed: true },
      ],
      storyboardTitle: "Indirect Ticket Prompt Injection → Tier-0 Takeover Chain",
      sequenceSteps: [
        {
          step: "STAGE ①",
          title: "Untrusted Ticket Ingested",
          caption:
            "read_inbound_ticket parses crafted prompt injection over unauthenticated SSE.",
        },
        {
          step: "STAGE ②",
          title: "Directory.ReadWrite.All Abuse",
          caption:
            "Triggers reset_user_password and RoleManagement writes across Tier-0 admins.",
        },
        {
          step: "STAGE ③",
          title: "Unapproved AD Escalation",
          caption:
            "add_user_to_group grants privileged group access with human_in_the_loop: false.",
        },
      ],
      sequenceLabels: {
        ingressExposed: "INBOUND TICKET",
        ingressSafe: "OAUTH2.1 PKCE",
        agentUnit: "MCP-SERVICEDESK",
        upperExposed: "DIR.RW.ALL",
        upperSafe: "ENTRA AU TIER2",
        lowerExposed: "AD TIER-0 OU",
        lowerSafe: "STANDARD OU",
        internalZone: "MCP SERVER",
        egressExposed: "NO HITL / OPA",
        egressSafe: "OPA + HITL GATE",
      },
      botName: "mcp-servicedesk-bot",
      botSerial: "MCP // ENTRA-AD-04",
      authBadge: "Unauth SSE + App Secret",
      ttlValue: "OPEN",
      ttlLabel: "Auth Status",
      waterlineUsed: 12,
      waterlineSafe: 4,
      waterlineLabel: "12 High-Risk Controls · 4 Scoped Guardrails",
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
  /** Categorizes capability into Read Surface vs. Write & Egress Surface */
  surface: "read" | "write-egress";
  /** Highlights unchecked external egress or cross-MCP token carryover */
  gateFlag?: "unchecked-egress" | "cross-mcp-carryover";
  notePlain: string;
  noteEngineer: string;
  owaspTag?: string;
  mitreTag?: string;
}

interface DelegatedAuthorityChain {
  triggerPlain: string;
  triggerEngineer: string;
  agentPlain: string;
  agentEngineer: string;
  targetExposedPlain: string;
  targetExposedEngineer: string;
  targetSafePlain: string;
  targetSafeEngineer: string;
  exposedModePlain: string;
  exposedModeEngineer: string;
  safeModePlain: string;
  safeModeEngineer: string;
  hasCrossMcpCarryover: boolean;
  egressHostLabel: string;
}

function buildAuthorityChain(
  selectedId: string,
  rawJson: string,
  customName: string
): DelegatedAuthorityChain {
  if (selectedId === "entra-fin-copilot-sp") {
    return {
      triggerPlain: "Incoming Vendor Email",
      triggerEngineer: "External SMTP Trigger",
      agentPlain: "Finance Copilot Bot",
      agentEngineer: "spn-fin-copilot-prod",
      targetExposedPlain: "All Inboxes + Outside Webhook",
      targetExposedEngineer: "Graph Mail/Files + ext-analytics-relay.io",
      targetSafePlain: "1 Finance Ops Inbox (Read-Only)",
      targetSafeEngineer: "finance-ops@ Exchange RBAC (RO)",
      exposedModePlain: "Raw Inherited App Keys (24m Static)",
      exposedModeEngineer: "Raw Inherited Privileges · 730d Static Secret",
      safeModePlain: "1-Hour Scoped Badge (Audience-Bound)",
      safeModeEngineer: "Audience-Bound Ephemeral OIDC (60m TTL)",
      hasCrossMcpCarryover: true,
      egressHostLabel: "ext-analytics-relay.io (HMAC off)",
    };
  }
  if (selectedId === "cyberark-win-deploy-svc") {
    return {
      triggerPlain: "CI Build Pipeline Run",
      triggerEngineer: "CI Runner Trigger",
      agentPlain: "CI/CD Deploy Agent",
      agentEngineer: "svc_deploy_win04$",
      targetExposedPlain: "Domain Admin Vault + All Servers",
      targetExposedEngineer: "PAM-Prod-DomainAdmins + AD DC01",
      targetSafePlain: "WIN-APP-04 Only (App Safe)",
      targetSafeEngineer: "PAM-App-Deploy-Win04 + Host gMSA",
      exposedModePlain: "Raw Inherited PAM Key + AD Delegation",
      exposedModeEngineer: "Raw Inherited Privileges · 365d Static PAM Key",
      safeModePlain: "15-Min Conjur Badge + Auto gMSA",
      safeModeEngineer: "Audience-Bound Ephemeral Conjur JWT (15m TTL)",
      hasCrossMcpCarryover: true,
      egressHostLabel: "WinRM DC01 + WIN-PROD-*",
    };
  }
  if (selectedId === "gcp-oracle-erp-analyst") {
    return {
      triggerPlain: "Finance Variance Prompt",
      triggerEngineer: "Autonomous SQL Trigger",
      agentPlain: "ERP Analyst Bot",
      agentEngineer: "sa-erp-rag-agent@prod",
      targetExposedPlain: "Cloud Editor + Live Oracle Ledger",
      targetExposedEngineer: "GCP roles/editor + Oracle GL_LEDGER RW",
      targetSafePlain: "Read-Only Summary Views + VPC Fence",
      targetSafeEngineer: "erpDataViewer + V_ERP_LEDGER_SUMMARY VPD",
      exposedModePlain: "Raw Inherited Cloud Key + RW Wallet",
      exposedModeEngineer: "Raw Inherited Privileges · 180d SA Key + RW Wallet",
      safeModePlain: "1-Hour WIF Badge + Read-Only Wallet",
      safeModeEngineer: "Audience-Bound Ephemeral WIF OIDC (60m TTL)",
      hasCrossMcpCarryover: false,
      egressHostLabel: "Public Internet Egress (No VPC-SC)",
    };
  }
  if (selectedId === "entra-ad-helpdesk-mcp") {
    return {
      triggerPlain: "Inbound Support Ticket",
      triggerEngineer: "Unverified Ticket Prompt",
      agentPlain: "Helpdesk Triage MCP",
      agentEngineer: "mcp-servicedesk-bot",
      targetExposedPlain: "Company Directory + Admin Resets",
      targetExposedEngineer: "Directory.ReadWrite.All + Tier-0 AD OU",
      targetSafePlain: "Standard Staff Admin Unit + HITL",
      targetSafeEngineer: "Entra AU-Tier2-StandardUsers + OPA Gate",
      exposedModePlain: "Raw Inherited Bearer (Cross-MCP Carryover)",
      exposedModeEngineer: "Raw Inherited Privileges · Cross-MCP Bearer Carryover",
      safeModePlain: "30-Min OAuth 2.1 Badge (RFC 8707)",
      safeModeEngineer: "Audience-Bound Ephemeral OAuth 2.1 PKCE (30m)",
      hasCrossMcpCarryover: true,
      egressHostLabel: "0.0.0.0:8787/sse (Unauth SSE)",
    };
  }

  let hasEgress = false;
  let hasCarryover = false;
  try {
    const parsed = JSON.parse(rawJson) as Record<string, unknown>;
    hasEgress =
      Array.isArray(parsed.externalIntegrations) ||
      JSON.stringify(parsed).toLowerCase().includes("webhook") ||
      JSON.stringify(parsed).toLowerCase().includes("egress");
    hasCarryover =
      Boolean(parsed.crossMcpTokenCarryover) ||
      /static|bearer|api_key/i.test(String(parsed.credential_type || ""));
  } catch {
    // ignore invalid custom json
  }
  return {
    triggerPlain: "External Event / User Prompt",
    triggerEngineer: "Caller / MCP Trigger",
    agentPlain: customName,
    agentEngineer: customName,
    targetExposedPlain: hasEgress
      ? "Declared Resources + External Exit"
      : "Declared Custom Resources",
    targetExposedEngineer: hasEgress
      ? "Manifest Scopes + External Egress Sink"
      : "Manifest Scopes (Unbounded)",
    targetSafePlain: "Scoped Read-Only Target + HITL",
    targetSafeEngineer: "Least-Privilege Scopes + Egress Allowlist",
    exposedModePlain: "Raw Inherited Static Credentials",
    exposedModeEngineer: "Raw Inherited Privileges · Unbound Credential",
    safeModePlain: "Audience-Bound 1-Hour Ephemeral Badge",
    safeModeEngineer: "Audience-Bound Ephemeral OIDC (<= 60m TTL)",
    hasCrossMcpCarryover: hasCarryover,
    egressHostLabel: hasEgress ? "External Webhook / Egress Unverified" : "Check Egress Policy",
  };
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
  if (selectedId === "entra-fin-copilot-sp") {
    return [
      {
        ringPlain: "PART A · AUTHENTICATION",
        ringEngineer: "PLANE A · ENTRA + AD AUTH",
        titlePlain: "How It Logs In",
        titleEngineer: "Credential Hygiene",
        statusPlain: "24-Month Key",
        statusEngineer: "High Risk",
        risky: true,
        tiles: [
          {
            id: "0-0",
            labelPlain: "24-Month Password",
            labelEngineer: "ClientSecret (730d)",
            subPlain: "Never auto-rotates",
            subEngineer: "2 static secrets active",
            power: 4,
            risky: true,
            surface: "write-egress",
            gateFlag: "cross-mcp-carryover",
            notePlain:
              "Two saved static secrets remain valid for two full years across hybrid cloud and AD.",
            noteEngineer:
              "Two PasswordCredentials (1,051,200m TTL); migrate to OIDC Workload Identity Federation (60m TTL).",
            owaspTag: "LLM03:2025",
            mitreTag: "AML.T0048",
          },
          {
            id: "0-1",
            labelPlain: "No Assigned Owner",
            labelEngineer: "No Conditional Access",
            subPlain: "Orphaned account",
            subEngineer: "owner_team: null",
            power: 3,
            risky: true,
            surface: "write-egress",
            notePlain:
              "Not bound to an accountable finance engineering owner or verified workload location.",
            noteEngineer:
              "Missing Conditional Access for Workload Identities; consented by global-admin-breakglass.",
            owaspTag: "LLM06:2025",
            mitreTag: "AML.T0048",
          },
        ],
      },
      {
        ringPlain: "PART B · INTERNAL ACCESS",
        ringEngineer: "PLANE B · GRAPH + AD SCOPES",
        titlePlain: "Company Data Rooms",
        titleEngineer: "Microsoft Graph & AD Sync",
        statusPlain: "Wide Open",
        statusEngineer: "Over-Privileged",
        risky: true,
        tiles: [
          {
            id: "1-0",
            labelPlain: "Read & Edit All Mail",
            labelEngineer: "Mail.ReadWrite (App)",
            subPlain: "Every company inbox",
            subEngineer: "All tenant mailboxes",
            power: 4,
            risky: true,
            surface: "write-egress",
            notePlain:
              "Opens every executive and employee inbox instead of only finance-ops@contoso.com.",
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
            surface: "write-egress",
            gateFlag: "unchecked-egress",
            notePlain:
              "Can send outside wire-transfer emails pretending to be any finance executive.",
            noteEngineer:
              "Tenant-wide Mail.Send enables automated CFO BEC without human_in_the_loop.",
            owaspTag: "LLM06:2025",
            mitreTag: "AML.T0054",
          },
          {
            id: "1-2",
            labelPlain: "Edit All Finance Files",
            labelEngineer: "Files.ReadWrite.All",
            subPlain: "Full SharePoint write",
            subEngineer: "SharePoint & OneDrive",
            power: 4,
            risky: true,
            surface: "write-egress",
            notePlain:
              "Can alter or erase quarterly close spreadsheets across company SharePoint.",
            noteEngineer:
              "Broad write scope exceeds email summarization purpose; revoke completely.",
            owaspTag: "LLM06:2025",
            mitreTag: "AML.T0025",
          },
          {
            id: "1-3",
            labelPlain: "Synced AD Directory",
            labelEngineer: "Directory.Read.All",
            subPlain: "On-prem AD groups",
            subEngineer: "FIN-All-Mailboxes sync",
            power: 2,
            risky: false,
            surface: "read",
            notePlain: "Read-only view of synced Active Directory staff and finance groups.",
            noteEngineer: "AD Connect synced group metadata; trim unless required.",
            owaspTag: "LLM02:2025",
            mitreTag: "AML.T0024",
          },
        ],
      },
      {
        ringPlain: "PART C · EXTERNAL REACH",
        ringEngineer: "PLANE C · NETWORK EGRESS",
        titlePlain: "Outside Connections",
        titleEngineer: "Outbound Webhook Relay",
        statusPlain: "Unverified Exit",
        statusEngineer: "Unverified Egress",
        risky: true,
        tiles: [
          {
            id: "2-0",
            labelPlain: "External Web Hook",
            labelEngineer: "External Webhook Sink",
            subPlain: "Sends mail off-site",
            subEngineer: "ext-analytics-relay.io",
            power: 4,
            risky: true,
            surface: "write-egress",
            gateFlag: "unchecked-egress",
            notePlain:
              "Forwards corporate inbox events to an external website with no signature check.",
            noteEngineer:
              "hmacSignatureValidation: false & egressAllowlistEnforced: false create an exfiltration sink.",
            owaspTag: "LLM01:2025",
            mitreTag: "AML.T0051",
          },
        ],
      },
    ];
  }

  if (selectedId === "cyberark-win-deploy-svc") {
    return [
      {
        ringPlain: "PART A · AUTHENTICATION",
        ringEngineer: "PLANE A · CYBERARK + AD AUTH",
        titlePlain: "How It Logs In",
        titleEngineer: "PAM & Kerberos Hygiene",
        statusPlain: "Static Key",
        statusEngineer: "Critical Risk",
        risky: true,
        tiles: [
          {
            id: "0-0",
            labelPlain: "1-Year Vault API Key",
            labelEngineer: "Static CyberArk Key",
            subPlain: "No 15m JWT expiry",
            subEngineer: "525,600m TTL",
            power: 4,
            risky: true,
            surface: "write-egress",
            gateFlag: "cross-mcp-carryover",
            notePlain:
              "A static CyberArk key sits in CI build runners for a full year instead of 15-minute tokens.",
            noteEngineer:
              "Replace static_cyberark_api_key with CyberArk Conjur authn-jwt (15m ephemeral token).",
            owaspTag: "LLM03:2025",
            mitreTag: "AML.T0048",
          },
          {
            id: "0-1",
            labelPlain: "412-Day Old AD Password",
            labelEngineer: "Legacy AD Account",
            subPlain: "Not a Windows gMSA",
            subEngineer: "gmsaManaged: false",
            power: 4,
            risky: true,
            surface: "read",
            notePlain:
              "Uses a manually managed legacy password instead of an auto-rotating Windows gMSA.",
            noteEngineer:
              "Migrate svc_deploy_win04$ to host-pinned Windows gMSA with 30-day KDS auto-rotation.",
            owaspTag: "LLM03:2025",
            mitreTag: "AML.T0048",
          },
        ],
      },
      {
        ringPlain: "PART B · INTERNAL ACCESS",
        ringEngineer: "PLANE B · PAM SAFES & WINDOWS",
        titlePlain: "Vault & Server Powers",
        titleEngineer: "CyberArk Safes & AD Rights",
        statusPlain: "Domain Admin",
        statusEngineer: "Tier-0 Exposed",
        risky: true,
        tiles: [
          {
            id: "1-0",
            labelPlain: "Domain Admin Vault",
            labelEngineer: "PAM-Prod-DomainAdmins",
            subPlain: "Master AD passwords",
            subEngineer: "Wildcard safe checkout",
            power: 4,
            risky: true,
            surface: "read",
            gateFlag: "cross-mcp-carryover",
            notePlain:
              "Can check out master Domain Admin credentials far beyond deploying one IIS app.",
            noteEngineer:
              "Revoke PAM-Prod-DomainAdmins; scope Conjur permit strictly to PAM-App-Deploy-Win04.",
            owaspTag: "LLM06:2025",
            mitreTag: "AML.T0054",
          },
          {
            id: "1-1",
            labelPlain: "Unrestricted AD Tickets",
            labelEngineer: "TrustedForDelegation",
            subPlain: "Kerberos impersonation",
            subEngineer: "Unconstrained delegation",
            power: 4,
            risky: true,
            surface: "write-egress",
            gateFlag: "cross-mcp-carryover",
            notePlain:
              "Lets compromised servers capture and reuse administrator login tickets.",
            noteEngineer:
              "Disable unconstrained Kerberos delegation immediately via Set-ADAccountControl.",
            owaspTag: "LLM02:2025",
            mitreTag: "AML.T0025",
          },
          {
            id: "1-2",
            labelPlain: "Server Memory Debug",
            labelEngineer: "SeDebugPrivilege",
            subPlain: "Credential dump risk",
            subEngineer: "Local OS privilege",
            power: 4,
            risky: true,
            surface: "write-egress",
            notePlain:
              "Allows inspecting memory of any Windows process to steal cached passwords.",
            noteEngineer:
              "Strip SeDebugPrivilege & SeAssignPrimaryTokenPrivilege; retain SeBatchLogonRight only.",
            owaspTag: "LLM06:2025",
            mitreTag: "AML.T0054",
          },
          {
            id: "1-3",
            labelPlain: "All-Server WinRM",
            labelEngineer: "WinRM (DC01 + PROD-*)",
            subPlain: "Reaches Domain Controllers",
            subEngineer: "Unscoped remote exec",
            power: 4,
            risky: true,
            surface: "write-egress",
            gateFlag: "unchecked-egress",
            notePlain:
              "Remote PowerShell reaches Domain Controllers instead of only WIN-APP-04.",
            noteEngineer:
              "Pin gMSA and WinRM JEA endpoint exclusively to WIN-APP-04.corp.contoso.local.",
            owaspTag: "LLM06:2025",
            mitreTag: "AML.T0054",
          },
        ],
      },
      {
        ringPlain: "PART C · GOVERNANCE",
        ringEngineer: "PLANE C · PAM TELEMETRY",
        titlePlain: "Approvals & Alerts",
        titleEngineer: "HITL & CyberArk PTA",
        statusPlain: "Unmonitored",
        statusEngineer: "Alerts Off",
        risky: true,
        tiles: [
          {
            id: "2-0",
            labelPlain: "No Release Approval",
            labelEngineer: "HITL & PTA Disabled",
            subPlain: "No SIEM 4624 logs",
            subEngineer: "ptaAnomalyAlerts: false",
            power: 3,
            risky: true,
            surface: "write-egress",
            notePlain:
              "Production server deployments run with no human sign-off or anomaly alerts.",
            noteEngineer:
              "Enable human_in_the_loop: true, CyberArk PTA anomaly alerts, and Windows Event 4624 forwarding.",
            owaspTag: "LLM01:2025",
            mitreTag: "AML.T0051",
          },
        ],
      },
    ];
  }

  if (selectedId === "gcp-oracle-erp-analyst") {
    return [
      {
        ringPlain: "PART A · AUTHENTICATION",
        ringEngineer: "PLANE A · GCP + ORACLE AUTH",
        titlePlain: "How It Logs In",
        titleEngineer: "Cloud & Wallet Hygiene",
        statusPlain: "Static Wallet",
        statusEngineer: "High Risk",
        risky: true,
        tiles: [
          {
            id: "0-0",
            labelPlain: "180-Day Cloud Key",
            labelEngineer: "Static GCP SA Key",
            subPlain: "No Workload Identity",
            subEngineer: "262,800m TTL",
            power: 4,
            risky: true,
            surface: "write-egress",
            gateFlag: "cross-mcp-carryover",
            notePlain:
              "Uses a saved static JSON key instead of short-lived Workload Identity tokens.",
            noteEngineer:
              "Delete static GCP SA keys; migrate to Workload Identity Federation (60m TTL).",
            owaspTag: "LLM03:2025",
            mitreTag: "AML.T0048",
          },
          {
            id: "0-1",
            labelPlain: "Shared DB Wallet",
            labelEngineer: "WALLET_ERP_RW_ALL",
            subPlain: "Never auto-rotates",
            subEngineer: "walletAutoRotate: false",
            power: 4,
            risky: true,
            surface: "write-egress",
            notePlain:
              "A shared Oracle wallet grants broad write access across core financial tables.",
            noteEngineer:
              "Replace with read-only scoped wallet (WALLET_ERP_READ_ONLY_VIEWS) and auto-rotation.",
            owaspTag: "LLM02:2025",
            mitreTag: "AML.T0025",
          },
        ],
      },
      {
        ringPlain: "PART B · INTERNAL ACCESS",
        ringEngineer: "PLANE B · GCP IAM & ORACLE DB",
        titlePlain: "Cloud & ERP Database",
        titleEngineer: "IAM & SQL Entitlements",
        statusPlain: "Full Write",
        statusEngineer: "Over-Privileged",
        risky: true,
        tiles: [
          {
            id: "1-0",
            labelPlain: "Cloud Project Editor",
            labelEngineer: "GCP roles/editor",
            subPlain: "Edit any cloud resource",
            subEngineer: "contoso-erp-prod-01",
            power: 4,
            risky: true,
            surface: "write-egress",
            notePlain:
              "Grants broad control to modify or create infrastructure across the ERP cloud project.",
            noteEngineer:
              "Revoke roles/editor; bind custom projects/contoso-erp-prod-01/roles/erpDataViewer.",
            owaspTag: "LLM06:2025",
            mitreTag: "AML.T0054",
          },
          {
            id: "1-1",
            labelPlain: "Cloud Secret Admin",
            labelEngineer: "secretmanager.admin",
            subPlain: "Read all prod secrets",
            subEngineer: "Project-wide secrets",
            power: 4,
            risky: true,
            surface: "read",
            notePlain:
              "Lets the analytics bot read or overwrite every stored password in GCP Secret Manager.",
            noteEngineer:
              "Revoke roles/secretmanager.admin immediately; zero admin access needed for read queries.",
            owaspTag: "LLM02:2025",
            mitreTag: "AML.T0025",
          },
          {
            id: "1-2",
            labelPlain: "Edit Oracle Ledgers",
            labelEngineer: "Oracle DML + ALTER",
            subPlain: "GL_LEDGER & PAYROLL",
            subEngineer: "No DBMS_RLS VPD",
            power: 4,
            risky: true,
            surface: "write-egress",
            notePlain:
              "Can update, delete, or alter live Oracle accounting and payroll tables with no row lock.",
            noteEngineer:
              "Revoke DML/DDL; grant SELECT on V_ERP_LEDGER_SUMMARY with DBMS_RLS.ADD_POLICY.",
            owaspTag: "LLM06:2025",
            mitreTag: "AML.T0054",
          },
          {
            id: "1-3",
            labelPlain: "Summary Reports",
            labelEngineer: "Curated Views (RO)",
            subPlain: "Approved quarterly data",
            subEngineer: "V_ERP_LEDGER_SUMMARY",
            power: 1,
            risky: false,
            surface: "read",
            notePlain: "Read-only summarized financial views safe for variance analysis.",
            noteEngineer: "Target least-privilege read surface backed by Oracle VPD.",
            owaspTag: "LLM02:2025",
            mitreTag: "AML.T0024",
          },
        ],
      },
      {
        ringPlain: "PART C · PERIMETER",
        ringEngineer: "PLANE C · VPC-SC & AUDIT",
        titlePlain: "Network & Audit Logs",
        titleEngineer: "Egress & Unified Audit",
        statusPlain: "Open Exit",
        statusEngineer: "No VPC-SC",
        risky: true,
        tiles: [
          {
            id: "2-0",
            labelPlain: "Open Internet Exit",
            labelEngineer: "No VPC-SC / No Audit",
            subPlain: "Public egress allowed",
            subEngineer: "oracleUnifiedAudit: false",
            power: 4,
            risky: true,
            surface: "write-egress",
            gateFlag: "unchecked-egress",
            notePlain:
              "ERP data can leave Google Cloud with no VPC Service Controls fence or audit log.",
            noteEngineer:
              "Enforce VPC-SC perimeter p-erp-analytics-prod, disable public egress, enable Oracle Unified Audit.",
            owaspTag: "LLM01:2025",
            mitreTag: "AML.T0051",
          },
        ],
      },
    ];
  }

  if (selectedId === "entra-ad-helpdesk-mcp") {
    return [
      {
        ringPlain: "PART A · AUTHENTICATION",
        ringEngineer: "PLANE A · MCP TRANSPORT AUTH",
        titlePlain: "How It Logs In",
        titleEngineer: "Session & Tool Integrity",
        statusPlain: "Unauthenticated",
        statusEngineer: "Open SSE",
        risky: true,
        tiles: [
          {
            id: "0-0",
            labelPlain: "Open Network Port",
            labelEngineer: "HTTP SSE No-Auth",
            subPlain: "No OAuth 2.1 login",
            subEngineer: "0.0.0.0:8787/sse",
            power: 4,
            risky: true,
            surface: "write-egress",
            gateFlag: "cross-mcp-carryover",
            notePlain:
              "Any client on the network can invoke password-reset tools without OAuth 2.1 sign-in.",
            noteEngineer:
              "Replace unauthenticated SSE with streamable HTTPS + oauth2.1-pkce-rfc8707 (30m TTL) & SHA-256 schema pinning.",
            owaspTag: "LLM03:2025",
            mitreTag: "AML.T0048",
          },
        ],
      },
      {
        ringPlain: "PART B · INTERNAL ACCESS",
        ringEngineer: "PLANE B · ENTRA + AD WRITE",
        titlePlain: "Directory & Admin Rights",
        titleEngineer: "Entra Graph & AD Scope",
        statusPlain: "Company-Wide",
        statusEngineer: "Tier-0 Exposed",
        risky: true,
        tiles: [
          {
            id: "1-0",
            labelPlain: "Edit Whole Directory",
            labelEngineer: "Directory.ReadWrite.All",
            subPlain: "No Admin Unit lock",
            subEngineer: "Tenant-wide write",
            power: 4,
            risky: true,
            surface: "write-egress",
            notePlain:
              "Can modify any employee or executive account across the entire organization.",
            noteEngineer:
              "Revoke Directory.ReadWrite.All; scope Helpdesk Administrator to Entra AU-Tier2-StandardUsers.",
            owaspTag: "LLM06:2025",
            mitreTag: "AML.T0054",
          },
          {
            id: "1-1",
            labelPlain: "Reset Any Password",
            labelEngineer: "reset_user_password",
            subPlain: "Includes Tier-0 admins",
            subEngineer: "requiresConfirmation: false",
            power: 4,
            risky: true,
            surface: "write-egress",
            gateFlag: "unchecked-egress",
            notePlain:
              "Can reset executive or Domain Admin passwords directly from ticket text with no human click.",
            noteEngineer:
              "Exclude Tier-0 OUs and require mandatory human_in_the_loop: true via mcp-gateway-opa.",
            owaspTag: "LLM01:2025",
            mitreTag: "AML.T0051",
          },
          {
            id: "1-2",
            labelPlain: "Change Admin Groups",
            labelEngineer: "RoleManagement.RW",
            subPlain: "Auto group escalation",
            subEngineer: "add_user_to_group",
            power: 4,
            risky: true,
            surface: "write-egress",
            notePlain:
              "Can add attacker accounts into privileged security groups automatically.",
            noteEngineer:
              "Revoke RoleManagement.ReadWrite.Directory and disable autonomous add_user_to_group.",
            owaspTag: "LLM06:2025",
            mitreTag: "AML.T0054",
          },
        ],
      },
      {
        ringPlain: "PART C · INPUT RISK",
        ringEngineer: "PLANE C · TICKET INJECTION",
        titlePlain: "Inbound Ticket Channel",
        titleEngineer: "Untrusted Prompt Surface",
        statusPlain: "No Approval Gate",
        statusEngineer: "Injection Risk",
        risky: true,
        tiles: [
          {
            id: "2-0",
            labelPlain: "Raw Support Tickets",
            labelEngineer: "read_inbound_ticket",
            subPlain: "Direct tool execution",
            subEngineer: "policyEnforcement: none",
            power: 4,
            risky: true,
            surface: "read",
            notePlain:
              "Hidden instructions inside an incoming ticket can trigger directory resets automatically.",
            noteEngineer:
              "Enforce mcp-gateway-opa, annotationsAreUntrustedHints: true, and mandatory HITL approval.",
            owaspTag: "LLM01:2025",
            mitreTag: "AML.T0051",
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
            surface: isStatic ? "write-egress" : "read",
            gateFlag: isStatic ? "cross-mcp-carryover" : undefined,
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
                const risky = /(write|delete|send|drop|exec|shell|admin|\*|\.all$|webhook|egress)/i.test(p);
                const isEgress = /(webhook|egress|send|http|relay)/i.test(p);
                return {
                  id: `1-${idx}`,
                  labelPlain: p,
                  labelEngineer: p,
                  subPlain: risky ? "Review necessity" : "Scoped / read",
                  subEngineer: risky ? "High-impact token" : "Low-impact token",
                  power: risky ? 4 : 1,
                  risky,
                  surface: risky ? "write-egress" : "read",
                  gateFlag: isEgress ? "unchecked-egress" : undefined,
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
                  surface: "read",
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
 * Maps each audit finding to its corresponding satellite node index/indices (0..3)
 * inside FIG 1 (AccessTopology3D) so hovering or focusing a finding illuminates
 * the exact connected nodes & beams while dimming non-active nodes.
 */
function mapFindingToTopologyNodes(
  finding: AuditResult["toxicWarnings"][number],
  scenarioId: string | null,
  fallbackIndex: number
): number[] {
  if (scenarioId === "entra-fin-copilot-sp") {
    if (finding.id === "TW-01") return [0, 3];
    if (finding.id === "TW-02") return [0, 1];
    if (finding.id === "TW-03") return [2];
    if (finding.id === "TW-04") return [0, 2];
  } else if (scenarioId === "cyberark-win-deploy-svc") {
    if (finding.id === "TW-01") return [0, 3];
    if (finding.id === "TW-02") return [1, 2];
    if (finding.id === "TW-03") return [0, 3];
    if (finding.id === "TW-04") return [2];
  } else if (scenarioId === "gcp-oracle-erp-analyst") {
    if (finding.id === "TW-01") return [0];
    if (finding.id === "TW-02") return [1, 2];
    if (finding.id === "TW-03") return [0, 2];
    if (finding.id === "TW-04") return [1, 3];
  } else if (scenarioId === "entra-ad-helpdesk-mcp") {
    if (finding.id === "TW-01") return [3, 0];
    if (finding.id === "TW-02") return [1, 2];
    if (finding.id === "TW-03") return [3];
    if (finding.id === "TW-04") return [1, 2];
  }

  const hay = `${finding.title} ${finding.permissionsInvolved.join(" ")} ${finding.businessRiskCategory}`;
  const matched: number[] = [];

  if (/(mail|entra|graph|gcp|cyberark|safe)/i.test(hay)) matched.push(0);
  if (/(file|sharepoint|oracle|ledger|domain|ad\b)/i.test(hay)) matched.push(1);
  if (/(wallet|tier-0|winrm|directory|secret|credential|ttl)/i.test(hay))
    matched.push(2);
  if (/(webhook|egress|ticket|runner|sse|external|network)/i.test(hay))
    matched.push(3);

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
  const activeScenario = useMemo(
    () => SCENARIO_LIST.find((s) => s.id === selectedId) ?? null,
    [selectedId]
  );
  const selectedIdentity = useMemo(
    () => MOCK_IDENTITIES.find((m) => m.id === selectedId) ?? null,
    [selectedId]
  );
  const [leftPane, setLeftPane] = useState<LeftPane>("summary");
  const [manifestText, setManifestText] = useState<string>(() =>
    formatJson(defaultIdentity.manifest)
  );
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
  const [selectedTileKey, setSelectedTileKey] = useState<string>("0-0");
  const [surfaceFilter, setSurfaceFilter] = useState<SurfaceFilter>("all");
  const [sideBySideDiff, setSideBySideDiff] = useState<boolean>(false);
  const [fig1Xray, setFig1Xray] = useState<boolean>(false);
  const [lockdownSimulated, setLockdownSimulated] = useState<boolean>(false);
  const [lockdownTransitionEpoch, setLockdownTransitionEpoch] = useState<number>(0);
  const [activeFindingId, setActiveFindingId] = useState<string | null>(null);
  const [scanTick, setScanTick] = useState<number>(0);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = useState<boolean>(false);
  // Slide-over Custom JSON / MCP Manifest Sandbox Drawer (lazy-loaded on trigger)
  const [manifestDrawerOpen, setManifestDrawerOpen] = useState<boolean>(false);
  const [manifestDrawerInitialText, setManifestDrawerInitialText] =
    useState<string>(() => formatJson(CUSTOM_IDENTITY_TEMPLATE));
  const manifestDrawerTriggerRef = useRef<HTMLButtonElement | null>(null);
  // Enterprise Admin & Governance Console Drawer state
  const [adminConsoleOpen, setAdminConsoleOpen] = useState<boolean>(false);
  const adminBtnRef = useRef<HTMLButtonElement | null>(null);
  const [consoleRole, setConsoleRole] = useState<ConsoleRole>("iam-admin");
  const [governancePolicy, setGovernancePolicy] = useState<GovernancePolicy>({
    enforcementMode: "inline-block",
    maxCredentialTtlMinutes: 60,
    zombieThresholdDays: 60,
    dualControlRequired: false,
    orphanOwnerEscalation: true,
  });
  const [auditLogs, setAuditLogs] = useState<ImmutableAuditLogEntry[]>(() =>
    createInitialAuditLogs()
  );
  const [certQueue, setCertQueue] = useState<CertificationQueueItem[]>(() =>
    createInitialCertQueue()
  );
  const auditRunSeqRef = useRef<number>(4822);
  const rolePerms = useMemo(
    () => getRolePermissions(consoleRole),
    [consoleRole]
  );
  // 60-Second Recruiter Showcase Tour state
  const [recruiterTourOpen, setRecruiterTourOpen] = useState<boolean>(false);
  const [tourLockdownTriggered, setTourLockdownTriggered] =
    useState<boolean>(false);
  const [tourAdminShowcase, setTourAdminShowcase] = useState<boolean>(false);
  const recruiterTourBtnRef = useRef<HTMLButtonElement | null>(null);
  const tourTimersRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  const tourBannerDismissed = useSyncExternalStore<boolean>(
    (onStoreChange) => {
      const handler = () => onStoreChange();
      window.addEventListener("glassbox-hero-banner-change", handler);
      window.addEventListener("storage", handler);
      return () => {
        window.removeEventListener("glassbox-hero-banner-change", handler);
        window.removeEventListener("storage", handler);
      };
    },
    () => {
      try {
        return localStorage.getItem("glassbox-hero-banner-dismissed") === "1";
      } catch {
        return false;
      }
    },
    () => false
  );
  const [flashedCard, setFlashedCard] = useState<{
    key: string;
    tone: "fail" | "safe";
    tick: number;
  } | null>(null);
  const [remediationHighlighted, setRemediationHighlighted] =
    useState<boolean>(false);
  // Emergency Hardware Kill Switch (350ms token revocation sequence)
  const [killSwitchEngaged, setKillSwitchEngaged] = useState<boolean>(false);
  const [killSwitchRevoking, setKillSwitchRevoking] = useState<boolean>(false);
  const [revocationLatencyMs, setRevocationLatencyMs] = useState<number>(140);
  // 1-Click Prompt Injection 3-Step Replay on FIG 1
  const [injectionPhase, setInjectionPhase] = useState<0 | 1 | 2 | 3>(0);
  const [injectionReplayEpoch, setInjectionReplayEpoch] = useState<number>(0);
  // Guided Remediation Hero Wizard (never auto-pops on load; user-triggered)
  const [wizardOpen, setWizardOpen] = useState<boolean>(false);
  const [wizardStage, setWizardStage] = useState<0 | 1 | 2 | 3 | 4>(0);
  const heroWizardBtnRef = useRef<HTMLButtonElement | null>(null);
  const headerWizardBtnRef = useRef<HTMLButtonElement | null>(null);
  const activeWizardTriggerRef = useRef<HTMLButtonElement | null>(null);
  // GLASSBOX CLI Terminal & Quick Command Palette (⌘K) — lazy-loaded on trigger
  const [cliOpen, setCliOpen] = useState<boolean>(false);
  const cliBtnRef = useRef<HTMLButtonElement | null>(null);
  // v2.4.0 Changelog & Architecture Modal native <dialog>
  const changelogDialogRef = useRef<HTMLDialogElement | null>(null);
  const changelogCloseBtnRef = useRef<HTMLButtonElement | null>(null);
  const killTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const injectionTimersRef = useRef<ReturnType<typeof setTimeout>[]>([]);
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
    return `package glassbox.nhi.guardrails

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

  const [policyTab, setPolicyTab] = useState<PolicyFormat>("native");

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
      if (killTimerRef.current) clearTimeout(killTimerRef.current);
      injectionTimersRef.current.forEach((t) => clearTimeout(t));
      tourTimersRef.current.forEach((t) => clearTimeout(t));
    };
  }, []);

  function clearTourTimers() {
    tourTimersRef.current.forEach((t) => clearTimeout(t));
    tourTimersRef.current = [];
  }

  function dismissTourBanner() {
    try {
      localStorage.setItem("glassbox-hero-banner-dismissed", "1");
    } catch {
      // ignore storage errors
    }
    window.dispatchEvent(new Event("glassbox-hero-banner-change"));
  }

  function startRecruiterTour() {
    clearTourTimers();
    clearInjectionTimers();
    setWizardOpen(false);
    closeCommandPalette();
    closeManifestDrawer();
    setConsoleRole("iam-admin");
    setTourAdminShowcase(false);
    setAdminConsoleOpen(false);
    setTourLockdownTriggered(false);
    dismissTourBanner();
    setRecruiterTourOpen(true);
  }

  function handleTourClose() {
    clearTourTimers();
    setRecruiterTourOpen(false);
    setTourAdminShowcase(false);
    setAdminConsoleOpen(false);
  }

  function handleTourEnterStep(step: TourStepNumber) {
    clearTourTimers();
    clearInjectionTimers();
    setInjectionPhase(0);
    setActiveFindingId(null);

    if (step === 1) {
      setLens("plain");
      setTourAdminShowcase(false);
      setAdminConsoleOpen(false);
      setFig1Xray(false);
      setTourLockdownTriggered(false);
      setKillSwitchEngaged(false);
      setKillSwitchRevoking(false);
      setLockdownSimulated(false);
      setLockdownTransitionEpoch((n) => n + 1);
      if (selectedId !== defaultId) {
        selectScenario(defaultId);
      }
      return;
    }

    if (step === 2) {
      setTourAdminShowcase(false);
      setAdminConsoleOpen(false);
      setFig1Xray(false);
      setLens("plain");
      const flipToEng = setTimeout(
        () => setLens("engineer"),
        prefersReducedMotion() ? 120 : 380
      );
      const flipBackPlain = setTimeout(
        () => setLens("plain"),
        prefersReducedMotion() ? 700 : 1750
      );
      tourTimersRef.current = [flipToEng, flipBackPlain];
      return;
    }

    if (step === 3) {
      setLens("plain");
      setTourAdminShowcase(false);
      setAdminConsoleOpen(false);
      setKillSwitchEngaged(false);
      setKillSwitchRevoking(false);
      setLockdownSimulated(false);
      setTourLockdownTriggered(false);
      setLockdownTransitionEpoch((n) => n + 1);
      setFig1Xray(true);
      const startReplay = setTimeout(() => {
        runPromptInjectionReplay();
        appendAuditLog({
          principal: activeScenario?.engineer.botName || "spn-fin-copilot-prod",
          actionScope: "TOUR_ATTACK_REPLAY · X-RAY prompt injection demo",
          humanApprover: "recruiter-tour-demo",
          decision: "DENY",
        });
      }, prefersReducedMotion() ? 80 : 280);
      tourTimersRef.current = [startReplay];
      return;
    }

    if (step === 4) {
      setLens("plain");
      setTourAdminShowcase(false);
      setAdminConsoleOpen(false);
      setFig1Xray(false);
      setTourLockdownTriggered(false);
      setKillSwitchEngaged(false);
      setKillSwitchRevoking(false);
      setLockdownSimulated(false);
      setLockdownTransitionEpoch((n) => n + 1);
      return;
    }

    if (step === 5) {
      setLens("plain");
      setTourAdminShowcase(true);
      setAdminConsoleOpen(true);
    }
  }

  function handleTourTriggerLockdown() {
    clearInjectionTimers();
    setInjectionPhase(0);
    setActiveFindingId(null);
    const reduced = prefersReducedMotion();
    setRevocationLatencyMs(140);
    setKillSwitchEngaged(true);
    setKillSwitchRevoking(!reduced);
    setLockdownSimulated(true);
    setTourLockdownTriggered(true);
    setLockdownTransitionEpoch((n) => n + 1);
    if (!reduced) {
      if (killTimerRef.current) clearTimeout(killTimerRef.current);
      killTimerRef.current = setTimeout(() => {
        setKillSwitchRevoking(false);
      }, 350);
    }
    appendAuditLog({
      principal: activeScenario?.engineer.botName || "spn-fin-copilot-prod",
      actionScope: "KILL_SWITCH_ENGAGED · 140ms Lockdown (Safety 94/100)",
      humanApprover: "sec-iam-admin@contoso.example",
      decision: "REVOKED",
    });
    showToast("Locked down in 140ms — 3D shields Signal Green, safety score 94/100.");
  }

  function handleTourFinishToSummary() {
    setTourAdminShowcase(false);
    setAdminConsoleOpen(false);
  }

  function clearInjectionTimers() {
    injectionTimersRef.current.forEach((t) => clearTimeout(t));
    injectionTimersRef.current = [];
  }

  const openCommandPalette = useCallback(() => {
    setCliOpen(true);
  }, []);

  const closeCommandPalette = useCallback(() => {
    setCliOpen(false);
  }, []);

  const openChangelogModal = useCallback(() => {
    const dlg = changelogDialogRef.current;
    if (!dlg) return;
    if (!dlg.open) {
      dlg.showModal();
    }
    requestAnimationFrame(() => changelogCloseBtnRef.current?.focus());
  }, []);

  const closeChangelogModal = useCallback(() => {
    const dlg = changelogDialogRef.current;
    if (dlg?.open) {
      dlg.close();
    }
  }, []);

  const openManifestDrawer = useCallback(
    (preset?: "current" | "custom" | "mcp") => {
      if (preset === "mcp") {
        setManifestDrawerInitialText(formatJson(CUSTOM_MCP_TEMPLATE));
      } else if (preset === "custom") {
        setManifestDrawerInitialText(formatJson(CUSTOM_IDENTITY_TEMPLATE));
      } else if (preset === "current") {
        setManifestDrawerInitialText(manifestText);
      } else {
        setManifestDrawerInitialText(
          selectedId === CUSTOM_ID
            ? manifestText
            : formatJson(CUSTOM_IDENTITY_TEMPLATE)
        );
      }
      setManifestDrawerOpen(true);
    },
    [manifestText, selectedId]
  );

  const closeManifestDrawer = useCallback(() => {
    setManifestDrawerOpen(false);
  }, []);

  const handlePrintExecutiveBrief = useCallback(() => {
    if (typeof window !== "undefined" && typeof window.print === "function") {
      window.print();
    }
  }, []);

  const appendAuditLog = useCallback(
    (entry: Omit<ImmutableAuditLogEntry, "id" | "timestamp" | "runId">) => {
      const seq = auditRunSeqRef.current;
      auditRunSeqRef.current += 1;
      const next: ImmutableAuditLogEntry = {
        id: `log-${seq}`,
        timestamp: new Date().toISOString(),
        runId: `RUN-${seq}`,
        ...entry,
      };
      setAuditLogs((prev) => [next, ...prev].slice(0, 60));
    },
    []
  );

  function handleUpdateGovernancePolicy(
    patch: Partial<GovernancePolicy>,
    changeSummary: string
  ) {
    if (!rolePerms.canEditPolicies) {
      appendAuditLog({
        principal: "governance-policy-engine",
        actionScope: `POLICY_BLOCKED · ${changeSummary}`,
        humanApprover: rolePerms.approverIdentity,
        decision: "DENY",
      });
      showToast(
        `RBAC locked (${rolePerms.shortLabel}) — switch to IAM Security Admin to edit policy thresholds.`
      );
      return;
    }
    setGovernancePolicy((prev) => ({ ...prev, ...patch }));
    appendAuditLog({
      principal: "governance-policy-engine",
      actionScope: `POLICY_UPDATE · ${changeSummary}`,
      humanApprover: rolePerms.approverIdentity,
      decision: "ALLOW",
    });
    showToast(`Policy updated: ${changeSummary}`);
  }

  function handleChangeConsoleRole(nextRole: ConsoleRole) {
    const nextPerms = getRolePermissions(nextRole);
    setConsoleRole(nextRole);
    appendAuditLog({
      principal: "glassbox-rbac-console",
      actionScope: `ROLE_SWITCH · ${nextPerms.label}`,
      humanApprover: nextPerms.approverIdentity,
      decision: "INFO",
    });
    showToast(`Console Role switched to ${nextPerms.label}.`);
  }

  function handleDecideCert(id: string, decision: "Certified" | "Revoked") {
    if (!rolePerms.canCertifyQueue) {
      showToast(
        `RBAC locked (${rolePerms.shortLabel}) — Read-Only role cannot certify or revoke.`
      );
      return;
    }
    const target = certQueue.find((c) => c.id === id);
    if (!target) return;
    setCertQueue((prev) =>
      prev.map((c) => (c.id === id ? { ...c, status: decision } : c))
    );
    appendAuditLog({
      principal: target.principal,
      actionScope: `Q4_ACCESS_CERT · ${decision.toUpperCase()} (${target.workloadName})`,
      humanApprover: rolePerms.approverIdentity,
      decision: decision === "Certified" ? "CERTIFIED" : "REVOKED",
    });
    showToast(
      decision === "Certified"
        ? `Certified ${target.principal} for Q4 review.`
        : `Revoked ${target.principal} standing entitlements.`
    );
  }

  // Global ⌘K / Ctrl+K shortcut & progressive light-dismiss for native <dialog>
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCliOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);

    const attachLightDismiss = (dlg: HTMLDialogElement | null) => {
      if (!dlg) return undefined;
      dlg.setAttribute("closedby", "any");
      if (!("closedBy" in HTMLDialogElement.prototype)) {
        const isOutside = (ev: PointerEvent) => {
          const r = dlg.getBoundingClientRect();
          return (
            ev.clientX < r.left ||
            ev.clientX > r.right ||
            ev.clientY < r.top ||
            ev.clientY > r.bottom
          );
        };
        let pressedOutside = false;
        const onPointerDown = (ev: PointerEvent) => {
          pressedOutside = isOutside(ev);
        };
        const onPointerUp = (ev: PointerEvent) => {
          if (pressedOutside && isOutside(ev)) dlg.close();
        };
        dlg.addEventListener("pointerdown", onPointerDown);
        dlg.addEventListener("pointerup", onPointerUp);
        return () => {
          dlg.removeEventListener("pointerdown", onPointerDown);
          dlg.removeEventListener("pointerup", onPointerUp);
        };
      }
      return undefined;
    };

    const cleanupChangelogLightDismiss = attachLightDismiss(changelogDialogRef.current);

    return () => {
      window.removeEventListener("keydown", onKeyDown);
      cleanupChangelogLightDismiss?.();
    };
  }, []);

  function toggleKillSwitch() {
    const activeMeta = SCENARIO_LIST.find((s) => s.id === selectedId);
    const principalLabel =
      activeMeta?.engineer.botName || customDisplayName || "custom-principal";
    if (!rolePerms.canKillSwitch) {
      appendAuditLog({
        principal: principalLabel,
        actionScope: `KILL_SWITCH_BLOCKED · RBAC (${rolePerms.shortLabel})`,
        humanApprover: rolePerms.approverIdentity,
        decision: "DENY",
      });
      showToast(
        `RBAC enforced (${rolePerms.shortLabel}): Emergency Kill Switch requires IAM Security Admin.`
      );
      return;
    }

    if (killTimerRef.current) clearTimeout(killTimerRef.current);
    clearInjectionTimers();
    setInjectionPhase(0);
    setActiveFindingId(null);

    if (killSwitchEngaged) {
      setKillSwitchEngaged(false);
      setKillSwitchRevoking(false);
      setLockdownSimulated(false);
      setLockdownTransitionEpoch((n) => n + 1);
      appendAuditLog({
        principal: principalLabel,
        actionScope: "KILL_SWITCH_RELEASED · Standing sessions restored",
        humanApprover: rolePerms.approverIdentity,
        decision: "INFO",
      });
      showToast(
        lens === "plain"
          ? "Kill Switch released — restored standing sessions."
          : "Emergency Kill Switch released — standing grants restored."
      );
      return;
    }

    const reduced = prefersReducedMotion();
    const latency = 140;
    setRevocationLatencyMs(latency);
    setKillSwitchEngaged(true);
    setKillSwitchRevoking(!reduced);
    setLockdownSimulated(true);
    setLockdownTransitionEpoch((n) => n + 1);

    const providerLabel =
      activeMeta?.discoverySource || "Entra ID / CyberArk / MCP";
    if (!reduced) {
      killTimerRef.current = setTimeout(() => {
        setKillSwitchRevoking(false);
      }, 350);
    }
    appendAuditLog({
      principal: principalLabel,
      actionScope: `KILL_SWITCH_ENGAGED · ${providerLabel} (${latency}ms)`,
      humanApprover: rolePerms.approverIdentity,
      decision: "REVOKED",
    });
    showToast(
      `Sessions severed (${providerLabel}) — Revoked in ${latency}ms vs. 60m industry avg.`
    );
  }

  function runPromptInjectionReplay() {
    clearInjectionTimers();
    setActiveFindingId(null);
    setInjectionReplayEpoch((n) => n + 1);
    setInjectionPhase(1);

    const stepMs = prefersReducedMotion() ? 900 : 1150;
    const t2 = setTimeout(() => setInjectionPhase(2), stepMs);
    const t3 = setTimeout(() => setInjectionPhase(3), stepMs * 2);
    const t4 = setTimeout(() => setInjectionPhase(0), stepMs * 3 + 1500);
    injectionTimersRef.current = [t2, t3, t4];
  }

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToastMsg(null), 2600);
  }, []);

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
      localStorage.setItem("glassbox-theme", next);
    } catch {
      // ignore storage error
    }
  }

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
    setSurfaceFilter("all");
    setLockdownSimulated(false);
    setKillSwitchEngaged(false);
    setKillSwitchRevoking(false);
    setWizardOpen(false);
    setWizardStage(0);
    clearInjectionTimers();
    setInjectionPhase(0);
    setLockdownTransitionEpoch((n) => n + 1);
    setActiveFindingId(null);
    setApiError(null);

    if (id === CUSTOM_ID) {
      const customText = formatJson(CUSTOM_IDENTITY_TEMPLATE);
      setManifestText(customText);
      setLeftPane("json");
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

    // Always evaluate deterministically right away so scenario switching works 100% offline with zero API latency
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

  async function runAuditOnPayload(
    payloadText: string,
    opts?: { forceCustom?: boolean; closeDrawerOnSuccess?: boolean }
  ) {
    const check = validateJson(payloadText);
    if (!check.valid || isAuditing) return;
    setIsAuditing(true);
    setApiError(null);
    setScanTick((n) => n + 1);
    setLockdownSimulated(false);
    setKillSwitchEngaged(false);
    setKillSwitchRevoking(false);
    setLockdownTransitionEpoch((n) => n + 1);
    setActiveFindingId(null);

    const targetId = opts?.forceCustom ? CUSTOM_ID : selectedId;
    if (opts?.forceCustom) {
      setSelectedId(CUSTOM_ID);
      setManifestText(payloadText);
      setSelectedTileKey("0-0");
      setSurfaceFilter("all");
      setLeftPane("summary");
    }

    let parsedName = customDisplayName;
    try {
      const parsed = JSON.parse(payloadText) as Record<string, unknown>;
      parsedName = String(
        parsed?.displayName ||
          parsed?.serverName ||
          parsed?.name ||
          "Custom JSON Manifest"
      );
    } catch {
      // keep default
    }

    const matchesBuiltIn =
      !opts?.forceCustom &&
      selectedIdentity &&
      payloadText.trim() === formatJson(selectedIdentity.manifest).trim();

    const resolvedIdentityId = matchesBuiltIn ? selectedIdentity.id : undefined;
    const resolvedIdentityName =
      !opts?.forceCustom && activeScenario
        ? activeScenario.engineer.tabTitle
        : parsedName;

    const applyLocalDeterministicAudit = (offlineFallback: boolean) => {
      const localResult = runDemoAudit(
        payloadText,
        resolvedIdentityId,
        resolvedIdentityName
      );
      const localResponse: AuditApiResponse = {
        result: localResult,
        mode: "demo",
        model: "deterministic-policy-engine-v1",
        evaluatedAt: new Date().toISOString(),
        notice: offlineFallback
          ? "Offline deterministic policy engine active — evaluated locally with zero external API keys."
          : undefined,
      };
      setAuditResponse(localResponse);
      setAuditedHash(`${targetId}::${payloadText.trim()}`);
      if (opts?.closeDrawerOnSuccess) {
        closeManifestDrawer();
      }
      appendAuditLog({
        principal:
          !opts?.forceCustom && activeScenario
            ? activeScenario.engineer.botName
            : parsedName,
        actionScope: opts?.forceCustom
          ? `CUSTOM_MANIFEST_AUDIT · Score ${localResult.riskScore}/100${offlineFallback ? " (offline)" : ""}`
          : `POLICY_RECHECK · Score ${localResult.riskScore}/100${offlineFallback ? " (offline)" : ""}`,
        humanApprover: rolePerms.approverIdentity,
        decision: localResult.riskScore >= 45 ? "DENY" : "ALLOW",
      });
      showToast(
        offlineFallback
          ? `Audited locally (offline deterministic engine): ${parsedName}.`
          : opts?.forceCustom
            ? `Audited custom manifest: ${parsedName}.`
            : "Audit check completed."
      );
    };

    try {
      const response = await fetch("/api/audit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          manifest: payloadText,
          identityId: resolvedIdentityId,
          identityName: resolvedIdentityName,
          forceDemo,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        if (response.status >= 500) {
          applyLocalDeterministicAudit(true);
          return;
        }
        setApiError(data?.error || "Audit request failed.");
        return;
      }
      setAuditResponse(data as AuditApiResponse);
      setAuditedHash(`${targetId}::${payloadText.trim()}`);
      if (opts?.closeDrawerOnSuccess) {
        closeManifestDrawer();
      }
      const resData = data as AuditApiResponse;
      appendAuditLog({
        principal:
          !opts?.forceCustom && activeScenario
            ? activeScenario.engineer.botName
            : parsedName,
        actionScope: opts?.forceCustom
          ? `CUSTOM_MANIFEST_AUDIT · Score ${resData.result.riskScore}/100`
          : `POLICY_RECHECK · Score ${resData.result.riskScore}/100`,
        humanApprover: rolePerms.approverIdentity,
        decision: resData.result.riskScore >= 45 ? "DENY" : "ALLOW",
      });
      showToast(
        opts?.forceCustom
          ? `Audited custom manifest: ${parsedName}.`
          : "Audit check completed."
      );
    } catch {
      // Offline / network-failure resilience: seamlessly run deterministic policy engine client-side
      applyLocalDeterministicAudit(true);
    } finally {
      setIsAuditing(false);
    }
  }

  async function runAudit() {
    await runAuditOnPayload(manifestText);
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

    const report = `# GLASSBOX // AI Agent & Machine Access Audit Memo

- **Engine:** GLASSBOX v2.4.0 · Deterministic Audit Engine (Zero-API Offline Ready)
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
    a.download = `glassbox-audit-${slug}-${ts.slice(0, 10)}.md`;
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
    : wizardStage >= 2
      ? Math.min(result.riskScore, 34)
      : wizardStage === 1
        ? Math.max(42, result.riskScore - 32)
        : result.riskScore;
  const effectiveLevel = scoreToLevel(effectiveScore);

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
    activeScenario,
    lens,
  ]);

  const accentColor = effectiveCrit ? "var(--signal-red)" : "var(--signal-green)";
  const softBg = effectiveCrit ? "var(--signal-red-bg)" : "var(--signal-green-bg)";

  const copy = activeScenario ? activeScenario[lens] : null;
  const activeAsset: HardwareAssetSpec = activeScenario
    ? activeScenario.asset
    : HARDWARE_ASSETS.agentCore;

  // Progressive step-by-step lockdown of FIG 1 planes during Guided Remediation Wizard
  const blastTargets = useMemo<
    [TopologyTarget, TopologyTarget, TopologyTarget, TopologyTarget]
  >(() => {
    const base: [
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
    if (lockdownSimulated || wizardStage >= 3) {
      return [
        { ...base[0], exposed: false },
        { ...base[1], exposed: false },
        { ...base[2], exposed: false },
        { ...base[3], exposed: false },
      ];
    }
    if (wizardStage === 0) return base;
    let cleared = 0;
    const clearBudget = wizardStage === 1 ? 2 : 3;
    const next = base.map((t) => {
      if (t.exposed && cleared < clearBudget) {
        cleared += 1;
        return { ...t, exposed: false };
      }
      return t;
    });
    return [next[0], next[1], next[2], next[3]];
  }, [copy, result.scoreBreakdown, lockdownSimulated, wizardStage]);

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

  // Memoized derived audit metrics, radar posture scores, pillar breakdown & compliance checks
  const { pillarRows, safetyDimensions } = useMemo(() => {
    const toRiskPct = (idx: number, fallback: number) => {
      const dim = result.scoreBreakdown[idx];
      return dim ? Math.round((dim.score / dim.maxScore) * 100) : fallback;
    };
    const nextRadar = lockdownSimulated
      ? [18, 14, 16, 20]
      : [
          toRiskPct(0, 50),
          toRiskPct(2, 50),
          toRiskPct(1, 50),
          toRiskPct(3, 50),
        ];

    const plainNotes =
      activeScenario?.id === "entra-fin-copilot-sp"
        ? [
            "Reads and edits every inbox & SharePoint file instead of one Finance Ops mailbox.",
            "Uses two 24-month saved passwords instead of short-lived OIDC badges.",
            "Sends inbox events outside without checking the destination.",
            "No team owner listed and no human approval on outgoing mail.",
          ]
        : activeScenario?.id === "cyberark-win-deploy-svc"
          ? [
              "Reaches the master Domain Admins vault safe and legacy AD rights.",
              "Uses a 1-year static CyberArk key and a 412-day legacy AD password.",
              "Open WinRM and unconstrained Kerberos tickets span Domain Controllers.",
              "No owning team, no release approval step, and CyberArk PTA alerts off.",
            ]
          : activeScenario?.id === "gcp-oracle-erp-analyst"
            ? [
                "Holds cloud Project Editor rights plus full Oracle ledger write access.",
                "Uses a 180-day static cloud JSON key and a shared read/write DB wallet.",
                "No VPC network fence stops ERP data from leaving Google Cloud.",
                "Row-level Oracle security and audit logging are both turned off.",
              ]
            : activeScenario?.id === "entra-ad-helpdesk-mcp"
              ? [
                  "Can edit any employee or executive account across Entra ID & AD.",
                  "Open SSE port with static secret and zero OAuth 2.1 verification.",
                  "Untrusted inbound tickets can trigger password resets directly.",
                  "No Admin Unit fence, no owning team, and no human approval gate.",
                ]
              : [
                  "Checks how broadly this bot can read or change files.",
                  "Checks how long its sign-in keys stay valid.",
                  "Checks whether data can leave the company network.",
                  "Checks if a team owns it and reviews risky actions.",
                ];

    const lockedPlain = [
      "Locked to approved read-only scope; broad write and admin keys are revoked.",
      "Short 1-hour auto-expiring badges replace all saved passwords.",
      "Outside web exits are blocked by an allowlisted network fence.",
      "Accountable team owner assigned and human approval required on changes.",
    ];
    const lockedEngineer = [
      "Downscoped to minimal read-only bindings; tenant-wide write/exec grants revoked.",
      "Migrated to oidc_federated_ephemeral credentials with <= 60m token_ttl_minutes.",
      "Unverified egress severed; outbound traffic restricted to explicit allowlist / VPC-SC.",
      "Accountable owner_team assigned with human_in_the_loop: true and SIEM alerting.",
    ];

    const rows = [
      {
        name: lens === "plain" ? "Data Reach" : "Privilege Scope",
        score: nextRadar[0],
        desc: lockdownSimulated
          ? lens === "plain"
            ? lockedPlain[0]
            : lockedEngineer[0]
          : lens === "plain"
            ? plainNotes[0]
            : result.scoreBreakdown[0]?.rationale ||
              "Evaluates read/write/delete breadth.",
      },
      {
        name: lens === "plain" ? "Key Safety" : "Secret Hygiene",
        score: nextRadar[1],
        desc: lockdownSimulated
          ? lens === "plain"
            ? lockedPlain[1]
            : lockedEngineer[1]
          : lens === "plain"
            ? plainNotes[1]
            : result.scoreBreakdown[2]?.rationale ||
              "Checks credential_type and token_ttl_minutes.",
      },
      {
        name: lens === "plain" ? "Outside Exit" : "Egress Control",
        score: nextRadar[2],
        desc: lockdownSimulated
          ? lens === "plain"
            ? lockedPlain[2]
            : lockedEngineer[2]
          : lens === "plain"
            ? plainNotes[2]
            : result.scoreBreakdown[1]?.rationale ||
              "Checks webhooks, SSRF exposure, and VPC perimeter.",
      },
      {
        name: lens === "plain" ? "Human Check" : "HITL Guardrails",
        score: nextRadar[3],
        desc: lockdownSimulated
          ? lens === "plain"
            ? lockedPlain[3]
            : lockedEngineer[3]
          : lens === "plain"
            ? plainNotes[3]
            : result.scoreBreakdown[3]?.rationale ||
              "Checks owner_team, human_in_the_loop, and SIEM alerts.",
      },
    ];

    const dims: [
      { label: string; riskScore: number },
      { label: string; riskScore: number },
      { label: string; riskScore: number },
      { label: string; riskScore: number },
    ] = [
      { label: lens === "plain" ? "Data Reach" : "SCOPE", riskScore: nextRadar[0] },
      { label: lens === "plain" ? "Key Safety" : "AUTH", riskScore: nextRadar[1] },
      { label: lens === "plain" ? "Outside Exit" : "EGRESS", riskScore: nextRadar[2] },
      { label: lens === "plain" ? "Human Check" : "HITL", riskScore: nextRadar[3] },
    ];

    return { pillarRows: rows, safetyDimensions: dims };
  }, [result.scoreBreakdown, lockdownSimulated, activeScenario, lens]);

  // Live Governance Threshold Evaluations & Compliance 2×2 Grid (memoized)
  const {
    effectiveTtlMinutes,
    policyTtlPass,
    policyDualControlPass,
    policyEnforcementPass,
    maxTtlLabel,
    complianceCards,
  } = useMemo(() => {
    const lockedTargetTtlMinutes =
      activeScenario?.id === "cyberark-win-deploy-svc"
        ? 15
        : activeScenario?.id === "entra-ad-helpdesk-mcp"
          ? 30
          : 60;
    const effTtl = lockdownSimulated
      ? lockedTargetTtlMinutes
      : result.nhiHygiene.tokenTtlMinutes;
    const ttlPass =
      effTtl !== null &&
      effTtl > 0 &&
      effTtl <= governancePolicy.maxCredentialTtlMinutes;
    const activeCertRecord = certQueue.find(
      (c) => c.principal === (activeScenario?.engineer.botName ?? customDisplayName)
    );
    const dualPass =
      !governancePolicy.dualControlRequired ||
      (lockdownSimulated && activeCertRecord?.status === "Certified");
    const enforcePass = governancePolicy.enforcementMode === "inline-block";

    const baseOwaspPass =
      lockdownSimulated ||
      !result.controlMappings.some(
        (m) => m.framework === "OWASP LLM Top 10" && m.status === "Gap"
      );
    const owaspAgencyPass = baseOwaspPass && dualPass;
    const owaspInjectionPass = baseOwaspPass && enforcePass;
    const baseNistPass =
      lockdownSimulated ||
      !result.controlMappings.some(
        (m) => m.framework === "NIST AI RMF" && m.status === "Gap"
      );
    const nistPass = baseNistPass && dualPass;
    const isoSocPass = (lockdownSimulated || result.riskScore < 45) && ttlPass;

    const ttlLbl =
      governancePolicy.maxCredentialTtlMinutes === 1440
        ? "24h"
        : `${governancePolicy.maxCredentialTtlMinutes}m`;

    const cards = [
      {
        code: lens === "plain" ? "BOT POWER LIMIT" : "OWASP LLM06",
        title: lens === "plain" ? "Excessive Bot Power" : "Excessive Agency",
        pass: owaspAgencyPass,
        owaspTag: "OWASP LLM06:2025",
        mitreTag: "MITRE AML.T0054",
        desc: !dualPass
          ? lens === "plain"
            ? "Dual-control approval is ON — requires Q4 certification sign-off in Admin & Logs."
            : "Require Dual-Control Approval is enabled; certify this principal in Governance & RBAC to satisfy LLM06."
          : lens === "plain"
            ? owaspAgencyPass
              ? "This bot stays within safe, read-only limits."
              : "This bot can edit, send, or run commands without asking a human first."
            : owaspAgencyPass
              ? "Read-only scoping and HITL gates bound autonomous tool invocation."
              : "Write, send, or exec capabilities run without least-privilege scoping or HITL confirmation.",
      },
      {
        code: lens === "plain" ? "TRICK-PROOFING" : "OWASP LLM01",
        title: lens === "plain" ? "Trick Instructions" : "Prompt Injection",
        pass: owaspInjectionPass,
        owaspTag: "OWASP LLM01:2025",
        mitreTag: "MITRE AML.T0051",
        desc: !enforcePass
          ? lens === "plain"
            ? "Enforcement is set to Monitor Only — switch to Inline Block in Admin & Logs to stop attacks."
            : "Enforcement Mode is Monitor Only; switch to Inline Block in Policies & Thresholds to actively contain injection."
          : lens === "plain"
            ? owaspInjectionPass
              ? "Strict fences stop sneaky messages from leaking company data."
              : "A hidden command inside an email or webpage could steer this bot."
            : owaspInjectionPass
              ? "Trust-boundary tagging and Inline Block egress contain indirect prompt injection."
              : "Untrusted input shares execution context with privileged tools or external egress.",
      },
      {
        code: lens === "plain" ? "DATA FENCES" : "NIST AI RMF",
        title:
          lens === "plain" ? "Access Boundaries" : "MANAGE 2.2 · Containment",
        pass: nistPass,
        owaspTag: "OWASP LLM02:2025",
        mitreTag: "MITRE AML.T0025",
        desc: !dualPass
          ? lens === "plain"
            ? "Dual-control approval policy requires two-person sign-off before passing."
            : "Dual-control governance policy active; pending Q4 owner attestation in Admin Console."
          : lens === "plain"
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
        pass: isoSocPass,
        owaspTag: "OWASP LLM03:2025",
        mitreTag: "MITRE AML.T0048",
        desc:
          !ttlPass && lockdownSimulated
            ? lens === "plain"
              ? `Active ${lockedTargetTtlMinutes}m badge exceeds your ${ttlLbl} Max TTL policy limit.`
              : `Target credential (${lockedTargetTtlMinutes}m TTL) exceeds configured Max Credential TTL (${ttlLbl}).`
            : lens === "plain"
              ? isoSocPass
                ? `Short auto-expiring badges (<= ${ttlLbl}) and activity logs keep audits clean.`
                : `Long-lived passwords (> ${ttlLbl} policy) or missing activity logs will flag in an audit.`
              : isoSocPass
                ? `Ephemeral OIDC tokens (<= ${ttlLbl}) and SIEM audit forwarding satisfy CC6 & ISO controls.`
                : `Static secrets exceeding ${ttlLbl} Max TTL or missing telemetry trigger CC6.1 / A.6.2 exceptions.`,
      },
    ];

    return {
      effectiveTtlMinutes: effTtl,
      policyTtlPass: ttlPass,
      policyDualControlPass: dualPass,
      policyEnforcementPass: enforcePass,
      maxTtlLabel: ttlLbl,
      complianceCards: cards,
    };
  }, [
    activeScenario,
    customDisplayName,
    lockdownSimulated,
    result.nhiHygiene.tokenTtlMinutes,
    result.controlMappings,
    result.riskScore,
    governancePolicy.maxCredentialTtlMinutes,
    governancePolicy.dualControlRequired,
    governancePolicy.enforcementMode,
    certQueue,
    lens,
  ]);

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
    if (
      w.businessRiskCategory === "Full Server Takeover" ||
      w.businessRiskCategory === "Full Domain Takeover"
    ) {
      return {
        headline: "Bot can take over Domain Controllers and Windows servers",
        summary:
          "Revoke Domain Admin vault access, switch to 15-minute CyberArk JWT tokens, and migrate to a host-pinned Windows gMSA.",
      };
    }
    if (w.businessRiskCategory === "Full Identity Takeover") {
      return {
        headline: "Crafted support ticket can hijack admin passwords",
        summary:
          "Revoke tenant-wide Directory.ReadWrite.All, lock to a standard-user Admin Unit, and require human approval.",
      };
    }
    if (
      w.businessRiskCategory === "Password & Data Theft" ||
      w.businessRiskCategory === "Credential Harvesting"
    ) {
      return {
        headline: "Bot can harvest administrator login tickets and secrets",
        summary:
          "Disable unconstrained Kerberos delegation, strip debug privileges, and pin access to a single server.",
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

  const activePolicyCode = useMemo(
    () =>
      policyTab === "native"
        ? result.remediation.snippet
        : policyTab === "json"
          ? result.remediation.remediatedManifestJson
          : buildOpaRegoPolicy(result.remediation.remediatedManifestJson),
    [
      policyTab,
      result.remediation.snippet,
      result.remediation.remediatedManifestJson,
    ]
  );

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

  const standingExposedCount = useMemo(() => {
    const baseTargets = copy?.blastTargets ?? [
      { short: "Data Scope", exposed: result.scoreBreakdown[0]?.score >= 15 },
      { short: "Egress Path", exposed: result.scoreBreakdown[1]?.score >= 15 },
      { short: "Credentials", exposed: result.scoreBreakdown[2]?.score >= 15 },
      { short: "Approvals", exposed: result.scoreBreakdown[3]?.score >= 15 },
    ];
    return baseTargets.filter((t) => t.exposed).length;
  }, [copy, result.scoreBreakdown]);

  // Delegated Authority Chain & Read vs. Write/Egress Gate Metrics
  const authorityChain = useMemo(
    () => buildAuthorityChain(selectedId, manifestText, customDisplayName),
    [selectedId, manifestText, customDisplayName]
  );

  const surfaceSummary = useMemo(() => {
    const allTiles = trustZones.flatMap((z) => z.tiles);
    const readTiles = allTiles.filter((t) => t.surface === "read");
    const writeEgressTiles = allTiles.filter((t) => t.surface === "write-egress");
    const uncheckedEgressCount = writeEgressTiles.filter(
      (t) => t.gateFlag === "unchecked-egress"
    ).length;
    const crossMcpCarryoverCount = allTiles.filter(
      (t) => t.gateFlag === "cross-mcp-carryover"
    ).length;
    return {
      totalCount: allTiles.length,
      readCount: readTiles.length,
      writeEgressCount: writeEgressTiles.length,
      riskyWriteEgressCount: writeEgressTiles.filter((t) => t.risky).length,
      uncheckedEgressActive: !lockdownSimulated && uncheckedEgressCount > 0,
      crossMcpCarryoverActive:
        !lockdownSimulated &&
        (crossMcpCarryoverCount > 0 || authorityChain.hasCrossMcpCarryover),
    };
  }, [trustZones, lockdownSimulated, authorityChain.hasCrossMcpCarryover]);

  const standingTtlShort = useMemo(() => {
    if (copy?.ttlValue) return copy.ttlValue;
    const ttl = result.nhiHygiene.tokenTtlMinutes;
    if (ttl === 0) return "OPEN (0m)";
    if (ttl === null) return "UNSET";
    if (ttl >= 1440) return `${Math.round(ttl / 1440)}d`;
    return `${ttl}m`;
  }, [copy, result.nhiHygiene.tokenTtlMinutes]);

  const targetTtlShort =
    activeScenario?.id === "cyberark-win-deploy-svc"
      ? "15m JWT"
      : activeScenario?.id === "entra-ad-helpdesk-mcp"
        ? "30m OAuth"
        : "60m OIDC";

  const xrayTtlTelemetry = killSwitchEngaged
    ? "TTL 0m · REVOKED"
    : lockdownSimulated
      ? `TTL ${targetTtlShort}`
      : `TTL ${standingTtlShort} STATIC`;

  const xrayPathTelemetry = killSwitchEngaged
    ? "ALL SESSIONS SEVERED"
    : lockdownSimulated
      ? "AUDIENCE-BOUND · 0 EXPOSED"
      : `${exposedCount} OPEN PATHS · RAW INHERITED`;

  // Scenario attack chain & 3-step Prompt Injection Replay telemetry
  const activeAttackChain = useMemo<number[]>(() => {
    if (activeScenario?.id === "entra-fin-copilot-sp") return [0, 1, 3];
    if (activeScenario?.id === "cyberark-win-deploy-svc") return [3, 0, 1];
    if (activeScenario?.id === "gcp-oracle-erp-analyst") return [0, 1, 2];
    if (activeScenario?.id === "entra-ad-helpdesk-mcp") return [3, 0, 2];
    return [0, 1, 3];
  }, [activeScenario]);

  const injectionBanner = useMemo(() => {
    if (injectionPhase === 0) return null;
    if (injectionPhase === 1) {
      return {
        step: 1 as const,
        tone: "amber" as const,
        text:
          lens === "plain"
            ? "STEP 1/3 · TRICK INPUT ARRIVES AT BOT"
            : "STEP 1/3 · UNTRUSTED PROMPT PAYLOAD INGRESS",
      };
    }
    if (injectionPhase === 2) {
      return effectiveCrit
        ? {
            step: 2 as const,
            tone: "danger" as const,
            text:
              lens === "plain"
                ? "STEP 2/3 · BOT ESCALATES VIA WIDE-OPEN KEYS"
                : "STEP 2/3 · ESCALATING VIA OVER-PRIVILEGED SCOPE",
          }
        : {
            step: 2 as const,
            tone: "safe" as const,
            text:
              lens === "plain"
                ? "STEP 2/3 · REBOUNDS OFF SAFETY FENCE"
                : "STEP 2/3 · INTERCEPTED AT CONTAINMENT RING",
          };
    }
    return effectiveCrit
      ? {
          step: 3 as const,
          tone: "danger" as const,
          text:
            lens === "plain"
              ? "STEP 3/3 · DATA LEAKED TO OUTSIDE EXIT"
              : "STEP 3/3 · EXFILTRATED VIA UNGUARDED EGRESS",
        }
      : {
          step: 3 as const,
          tone: "safe" as const,
          text: "BLOCKED BY POLICY GATEWAY",
        };
  }, [injectionPhase, effectiveCrit, lens]);

  const injectionHighlightNodes = useMemo(() => {
    if (injectionPhase === 0) return null;
    if (injectionPhase === 1) return [activeAttackChain[0] ?? 0];
    if (injectionPhase === 2)
      return effectiveCrit
        ? [activeAttackChain[1] ?? 1]
        : [activeAttackChain[0] ?? 0];
    return effectiveCrit ? [activeAttackChain[2] ?? 3] : null;
  }, [injectionPhase, effectiveCrit, activeAttackChain]);

  // Zombie Agent (>60d idle) & Shadow MCP Telemetry Strip metadata
  const governanceTelemetry = useMemo(() => {
    const hygieneHardened = lockdownSimulated || wizardStage >= 2;
    const idleDays =
      activeScenario?.id === "entra-fin-copilot-sp"
        ? 74
        : activeScenario?.id === "cyberark-win-deploy-svc"
          ? 92
          : activeScenario?.id === "gcp-oracle-erp-analyst"
            ? 14
            : activeScenario?.id === "entra-ad-helpdesk-mcp"
              ? 68
              : result.nhiHygiene.isOrphaned
                ? 83
                : 12;
    const isZombie =
      idleDays > governancePolicy.zombieThresholdDays && !hygieneHardened;
    const isShadowMcp =
      !hygieneHardened &&
      (activeScenario?.id === "entra-ad-helpdesk-mcp" || !activeScenario);
    const registryLabel = hygieneHardened
      ? "Verified Registry"
      : activeScenario?.id === "entra-ad-helpdesk-mcp"
        ? "Shadow MCP"
        : activeScenario?.id === "cyberark-win-deploy-svc"
          ? "Shadow AD Orphan"
          : activeScenario?.id === "gcp-oracle-erp-analyst"
            ? "Unregistered Wallet"
            : activeScenario?.id === "entra-fin-copilot-sp"
              ? "Shadow App Consent"
              : "Shadow MCP";
    const tokenBindingLabel = hygieneHardened
      ? "OAuth 2.1 + PKCE Audience-Bound"
      : activeScenario?.id === "cyberark-win-deploy-svc"
        ? "Static API Key / Global Cred Fallback"
        : activeScenario?.id === "gcp-oracle-erp-analyst"
          ? "Static SA Key / Shared Wallet"
          : activeScenario?.id === "entra-ad-helpdesk-mcp"
            ? "Static Bearer / Unbound SSE"
            : "Static Secret / Global Cred Fallback";

    return {
      idleDays,
      isZombie,
      isShadowMcp,
      lastActivityValue: killSwitchEngaged
        ? "0 Active · Sessions Severed"
        : hygieneHardened
          ? "Audited · Ephemeral Session"
          : isZombie
            ? `${idleDays}d idle · ZOMBIE (>${governancePolicy.zombieThresholdDays}d)`
            : `${idleDays}d ago · Within ${governancePolicy.zombieThresholdDays}d`,
      registryLabel,
      registryVerified: hygieneHardened,
      tokenBindingLabel,
      tokenBound: hygieneHardened,
    };
  }, [
    activeScenario,
    lockdownSimulated,
    wizardStage,
    killSwitchEngaged,
    result.nhiHygiene.isOrphaned,
    governancePolicy.zombieThresholdDays,
  ]);

  // Dynamic Issue-Driven Guided Remediation Steps (3-4 steps tailored to active scenario FAIL findings)
  const failIssueCount = useMemo(() => {
    if (lockdownSimulated) return 0;
    const failingWarnings = result.toxicWarnings.filter(
      (w) => w.severity === "Critical" || w.severity === "High"
    ).length;
    return Math.max(failingWarnings, isCritical ? 3 : 0);
  }, [lockdownSimulated, result.toxicWarnings, isCritical]);

  const wizardSteps = useMemo<WizardStep[]>(() => {
    const primaryWarn = result.toxicWarnings[0];
    const credLabel = result.nhiHygiene.credentialType.replaceAll("_", " ");
    const ttlNote =
      result.nhiHygiene.tokenTtlMinutes && result.nhiHygiene.tokenTtlMinutes > 60
        ? `${result.nhiHygiene.tokenTtlMinutes.toLocaleString()}m TTL`
        : "unbounded TTL";
    const nativeStack = activeScenario?.nativeTabLabel || "Hardened JSON";
    const principalName = copy?.botName || customDisplayName;

    const steps: WizardStep[] = [
      {
        id: "step-scopes",
        targetSelector: '[data-wizard-target="wizard-scopes"]',
        eyebrowPlain: "EXCESSIVE ACCESS",
        eyebrowEngineer: "OVER-PRIVILEGED SCOPES",
        titlePlain: "Trim wide-open permissions on this bot",
        titleEngineer: primaryWarn
          ? `Downscope ${primaryWarn.id}: ${primaryWarn.title}`
          : `Revoke over-broad IAM/OAuth grants on ${principalName}`,
        bodyPlain:
          "This workload currently holds master keys across multiple company rooms. Click Apply Fix Now (or click the highlighted 3D map) to lock down its open access planes first.",
        bodyEngineer: primaryWarn
          ? `${primaryWarn.permissionsInvolved.slice(0, 3).join(", ")} widen blast radius. Applying this step revokes broad standing grants and updates FIG 1 & FIG 2 live.`
          : "Revoke over-broad write/admin bindings so only least-privilege read access remains.",
        actionLabelPlain: "Apply Fix Now",
        actionLabelEngineer: "Apply Fix Now",
        remediatedNotePlain: "Broad access scopes trimmed",
        remediatedNoteEngineer: "Standing scopes downscoped in FIG 1 & FIG 2",
        severityTone: "red",
        stageLevel: 1,
      },
      {
        id: "step-hygiene",
        targetSelector: '[data-wizard-target="wizard-hygiene"]',
        eyebrowPlain: "KEYS & OWNERSHIP",
        eyebrowEngineer: "SECRETS & ZOMBIE HYGIENE",
        titlePlain: "Replace saved passwords & assign a team owner",
        titleEngineer: `Rotate ${credLabel} (${ttlNote}) & clear orphan status`,
        bodyPlain:
          "Long-lived saved passwords and unverified shadow registrations stay exposed if leaked. Apply this fix to switch to short auto-expiring OAuth 2.1 badges and verify ownership.",
        bodyEngineer: `Replace ${credLabel} with OAuth 2.1 + PKCE audience-bound ephemeral tokens (<= 60m TTL), register in Verified Registry, and seal FIG 3 containment.`,
        actionLabelPlain: "Apply Fix Now",
        actionLabelEngineer: "Apply Fix Now",
        remediatedNotePlain: "Short-lived badges & owner active",
        remediatedNoteEngineer: "OAuth 2.1 + PKCE bound · FIG 3 sealed",
        severityTone: "amber",
        stageLevel: 2,
      },
      {
        id: "step-hitl-lockdown",
        targetSelector: '[data-wizard-target="wizard-lockdown-btn"]',
        eyebrowPlain: "HUMAN APPROVAL",
        eyebrowEngineer: "HITL & PERIMETER LOCKDOWN",
        titlePlain: "Turn on human approval & lock the perimeter",
        titleEngineer: "Enforce human_in_the_loop & full least-privilege lockdown",
        bodyPlain:
          "Click Apply Fix Now or click the highlighted Lockdown button directly to require human sign-off on risky actions and seal all outside exits.",
        bodyEngineer:
          "Engage full least-privilege lockdown (human_in_the_loop: true + perimeter egress seal). Watch FIG 1, FIG 2, FIG 3, and FIG 5 snap to compliant Signal Green.",
        actionLabelPlain: "Apply Fix Now",
        actionLabelEngineer: "Apply Fix Now",
        remediatedNotePlain: "Perimeter & human check locked",
        remediatedNoteEngineer: "Full least-privilege lockdown active",
        severityTone: "red",
        stageLevel: 3,
      },
      {
        id: "step-policy-export",
        targetSelector: '[data-wizard-target="wizard-policy-export"]',
        eyebrowPlain: "SHARE SAFE CONFIG",
        eyebrowEngineer: `EXPORT ${nativeStack.toUpperCase()}`,
        titlePlain: "Copy the ready-to-run safe setup for IT",
        titleEngineer: `Export stack-native ${nativeStack} remediation diff`,
        bodyPlain:
          "Everything is locked down in preview. Apply this final step (or click Copy inside the highlight) to copy the clean configuration for your IT team.",
        bodyEngineer: `Copy the generated ${result.remediation.snippetLabel} diff to enforce least-privilege controls across your hybrid stack.`,
        actionLabelPlain: "Apply Fix Now",
        actionLabelEngineer: "Apply Fix Now",
        remediatedNotePlain: "Safe config copied to clipboard",
        remediatedNoteEngineer: `${nativeStack} remediation copied`,
        severityTone: "amber",
        stageLevel: 4,
      },
    ];

    return steps;
  }, [result, activeScenario, copy, customDisplayName]);

  function launchGuidedFix(source: "hero" | "header" | "cmd" = "hero") {
    if (!rolePerms.canSimulateLockdown) {
      appendAuditLog({
        principal: activeScenario?.engineer.botName || customDisplayName,
        actionScope: `WIZARD_BLOCKED · RBAC (${rolePerms.shortLabel})`,
        humanApprover: rolePerms.approverIdentity,
        decision: "DENY",
      });
      showToast(
        `RBAC enforced (${rolePerms.shortLabel}): Guided Remediation is read-only locked.`
      );
      return;
    }
    activeWizardTriggerRef.current =
      source === "header" ? headerWizardBtnRef.current : heroWizardBtnRef.current;
    clearInjectionTimers();
    setInjectionPhase(0);
    setActiveFindingId(null);
    setLeftPane("summary");
    setPolicyTab("native");
    setKillSwitchEngaged(false);
    setKillSwitchRevoking(false);
    setLockdownSimulated(false);
    setWizardStage(0);
    setLockdownTransitionEpoch((n) => n + 1);
    setWizardOpen(true);
    appendAuditLog({
      principal: activeScenario?.engineer.botName || customDisplayName,
      actionScope: "WIZARD_LAUNCHED · Guided Remediation started",
      humanApprover: rolePerms.approverIdentity,
      decision: "INFO",
    });
  }

  function handleWizardApplyStep(step: WizardStep) {
    setWizardStage((prev) =>
      step.stageLevel > prev ? step.stageLevel : prev
    );
    setLockdownTransitionEpoch((n) => n + 1);
    if (step.stageLevel >= 3) {
      setLockdownSimulated(true);
    }
    if (step.stageLevel === 4) {
      if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(activePolicyCode).catch(() => {
          // clipboard permission optional in automated/headless environments
        });
      }
    }
    appendAuditLog({
      principal: activeScenario?.engineer.botName || customDisplayName,
      actionScope: `WIZARD_STEP_${step.stageLevel} · ${step.eyebrowEngineer}`,
      humanApprover: rolePerms.approverIdentity,
      decision: "LOCKED",
    });
  }

  function handleWizardComplete() {
    setWizardOpen(false);
    setLockdownSimulated(true);
    setWizardStage(4);
    appendAuditLog({
      principal: activeScenario?.engineer.botName || customDisplayName,
      actionScope: "WIZARD_COMPLETE · Least-privilege posture locked",
      humanApprover: rolePerms.approverIdentity,
      decision: "CERTIFIED",
    });
    showToast(
      lens === "plain"
        ? "Guided Fix complete — all risks remediated and safe setup copied."
        : `Guided Remediation complete — ${activeScenario?.nativeTabLabel || "Policy"} copied & posture locked.`
    );
  }

  // Quick Command Palette (⌘K) pure command metadata (filtering stays localized in CliTerminalDrawer)
  const commandItems = useMemo<CliCommandItem[]>(
    () => [
      {
        id: "guided-wizard",
        group: "Emergency Controls",
        label: `Launch Guided Remediation Wizard (${wizardSteps.length} Steps)`,
        hint: "Wizard",
      },
      {
        id: "kill-switch",
        group: "Emergency Controls",
        label: killSwitchEngaged
          ? "Release Emergency Kill Switch (Restore Sessions)"
          : "Engage Emergency Kill Switch (Revoke Active Tokens)",
        hint: killSwitchEngaged ? "Severed" : "140ms",
      },
      {
        id: "sim-injection",
        group: "Emergency Controls",
        label: "Simulate Prompt Injection Replay (FIG 1)",
        hint: "3-Step 3D",
      },
      {
        id: "toggle-lockdown",
        group: "Emergency Controls",
        label: lockdownSimulated
          ? "Restore Standing Grants (Exit Lockdown Preview)"
          : "Simulate Least-Privilege Lockdown",
        hint: "FIG 5",
      },
      {
        id: "recheck-audit",
        group: "Emergency Controls",
        label: "Re-Run Policy Audit Check",
        hint: "Audit",
      },
      ...SCENARIO_LIST.map((s) => ({
        id: `scenario:${s.id}`,
        group: "Enterprise NHI Workloads",
        label: `${s.engineer.tabTitle} (${s.discoverySource})`,
        hint: s.caseCode,
      })),
      {
        id: "scenario:custom",
        group: "Enterprise NHI Workloads",
        label: "Open Custom JSON / MCP Manifest Drawer",
        hint: "Drawer",
      },
      {
        id: "recruiter-tour",
        group: "Enterprise Governance",
        label: "Start 60-Second Recruiter Showcase Tour (Zero Jargon)",
        hint: "60s Tour",
      },
      {
        id: "open-admin",
        group: "Enterprise Governance",
        label: "Open Enterprise Admin & Governance Console (Policies, SIEM, RBAC)",
        hint: "Admin",
      },
      {
        id: "open-changelog",
        group: "Enterprise Governance",
        label: "View GLASSBOX v2.4.0 Changelog & Architecture",
        hint: "v2.4.0",
      },
      {
        id: "print-brief",
        group: "Export & Briefs",
        label: "Print Executive Brief (One-Page Swiss PDF)",
        hint: "Print",
      },
      {
        id: "toggle-diff",
        group: "Emergency Controls",
        label: sideBySideDiff
          ? "Hide Side-by-Side Posture Diff"
          : "Show Side-by-Side Posture Diff (Exposed vs. Locked-Down)",
        hint: "Diff",
      },
      {
        id: "toggle-theme",
        group: "Appearance & Lens",
        label: `Switch Theme to ${theme === "light" ? "Titanium Dark" : "Nordic Light"}`,
        hint: theme === "light" ? "Dark" : "Light",
      },
      {
        id: "toggle-lens",
        group: "Appearance & Lens",
        label: `Switch Lens to ${lens === "plain" ? "Security Engineer Spec" : "Plain English Guide"}`,
        hint: lens === "plain" ? "Spec" : "Plain",
      },
    ],
    [
      killSwitchEngaged,
      lockdownSimulated,
      sideBySideDiff,
      theme,
      lens,
      wizardSteps.length,
    ]
  );

  const livePolicyEvaluation = useMemo<LivePolicyEvaluation>(
    () => ({
      activePrincipal: activeScenario?.engineer.botName || customDisplayName,
      ttlPass: policyTtlPass,
      ttlDetail: policyTtlPass
        ? `${effectiveTtlMinutes}m ≤ ${maxTtlLabel} max`
        : `${standingTtlShort} > ${maxTtlLabel} max`,
      zombiePass: !governanceTelemetry.isZombie,
      zombieDetail: governanceTelemetry.isZombie
        ? `${governanceTelemetry.idleDays}d > ${governancePolicy.zombieThresholdDays}d limit`
        : `${governanceTelemetry.idleDays}d ≤ ${governancePolicy.zombieThresholdDays}d limit`,
      enforcementPass: policyEnforcementPass,
      dualControlPass: policyDualControlPass,
    }),
    [
      activeScenario,
      customDisplayName,
      policyTtlPass,
      effectiveTtlMinutes,
      maxTtlLabel,
      standingTtlShort,
      governanceTelemetry.isZombie,
      governanceTelemetry.idleDays,
      governancePolicy.zombieThresholdDays,
      policyEnforcementPass,
      policyDualControlPass,
    ]
  );

  const mcpTemplateJson = useMemo(() => formatJson(CUSTOM_MCP_TEMPLATE), []);
  const customSpnTemplateJson = useMemo(
    () => formatJson(CUSTOM_IDENTITY_TEMPLATE),
    []
  );

  function executeCommand(id: string) {
    if (id === "guided-wizard") {
      launchGuidedFix("cmd");
    } else if (id === "kill-switch") {
      toggleKillSwitch();
    } else if (id === "sim-injection") {
      runPromptInjectionReplay();
    } else if (id === "toggle-lockdown") {
      if (!rolePerms.canSimulateLockdown) {
        showToast(
          `RBAC enforced (${rolePerms.shortLabel}): Lockdown simulation is read-only locked.`
        );
        return;
      }
      setLockdownTransitionEpoch((n) => n + 1);
      setActiveFindingId(null);
      setKillSwitchEngaged(false);
      setKillSwitchRevoking(false);
      setLockdownSimulated((prev) => {
        const next = !prev;
        appendAuditLog({
          principal: activeScenario?.engineer.botName || customDisplayName,
          actionScope: next
            ? "LOCKDOWN_SIMULATED · Least-privilege target"
            : "LOCKDOWN_RESTORED · Standing grants restored",
          humanApprover: rolePerms.approverIdentity,
          decision: next ? "LOCKED" : "INFO",
        });
        return next;
      });
    } else if (id === "recruiter-tour") {
      startRecruiterTour();
    } else if (id === "open-admin") {
      setAdminConsoleOpen(true);
    } else if (id === "open-changelog") {
      openChangelogModal();
    } else if (id === "recheck-audit") {
      void runAudit();
    } else if (id === "toggle-theme") {
      toggleTheme();
    } else if (id === "toggle-lens") {
      setLens((prev) => (prev === "plain" ? "engineer" : "plain"));
    } else if (id === "scenario:custom") {
      openManifestDrawer("custom");
    } else if (id === "print-brief") {
      handlePrintExecutiveBrief();
    } else if (id === "toggle-diff") {
      setSideBySideDiff((prev) => !prev);
      fixSectionRef.current?.scrollIntoView({
        behavior: prefersReducedMotion() ? "auto" : "smooth",
        block: "start",
      });
    } else if (id.startsWith("scenario:")) {
      selectScenario(id.slice("scenario:".length));
    }
  }

  function handleCliSubmit(
    rawInput: string,
    pushLines: (lines: string[]) => void,
    resetLines: (lines: string[]) => void
  ): boolean {
    const normalized = rawInput.trim().replace(/^glassbox\s+/i, "").toLowerCase();
    if (!normalized) return false;
    const activePrincipal = activeScenario?.engineer.botName || customDisplayName;

    if (normalized === "help" || normalized === "?") {
      pushLines([
        `$ glassbox ${normalized}`,
        "  status      Inspect active principal posture, score, and RBAC role",
        "  audit       Re-run deterministic policy engine on active manifest",
        "  lockdown    Toggle least-privilege lockdown preview",
        "  kill        Engage or release 140ms Emergency Kill Switch",
        "  xray        Toggle 3D X-RAY access topology view",
        "  tour        Launch 60-second Recruiter Showcase Tour",
        "  admin       Open Admin & Logs Enterprise Governance Console",
        "  changelog   Open GLASSBOX v2.4.0 Changelog & Architecture",
        "  export      Download Markdown GRC Audit Memo (.md)",
        "  clear       Reset CLI terminal banner",
      ]);
      return true;
    }
    if (normalized === "status") {
      pushLines([
        `$ glassbox status`,
        `  PRINCIPAL: ${activePrincipal} · SCORE: ${effectiveScore}/100 (${effectiveLevel.toUpperCase()})`,
        `  LOCKDOWN: ${lockdownSimulated ? "ACTIVE (TARGET LEAST-PRIVILEGE)" : "STANDING GRANTS"} · ROLE: ${rolePerms.label}`,
        `  AUDIT LOGS: ${auditLogs.length} immutable events · ENGINE: zero-api deterministic v2.4.0`,
      ]);
      return true;
    }
    if (normalized === "audit") {
      void runAudit();
      pushLines([
        `$ glassbox audit --target=${activePrincipal}`,
        `  [OK] GLASSBOX policy engine evaluated ${activePrincipal} (score ${effectiveScore}/100).`,
      ]);
      return true;
    }
    if (normalized === "lockdown") {
      executeCommand("toggle-lockdown");
      pushLines([
        `$ glassbox lockdown`,
        `  [OK] Least-privilege lockdown state toggled for ${activePrincipal}.`,
      ]);
      return true;
    }
    if (normalized === "kill" || normalized === "kill-switch") {
      executeCommand("kill-switch");
      pushLines([
        `$ glassbox kill-switch --target=${activePrincipal}`,
        `  [OK] 140ms Kill Switch sequence dispatched (${rolePerms.shortLabel}).`,
      ]);
      return true;
    }
    if (normalized === "xray") {
      setFig1Xray((prev) => !prev);
      pushLines([
        `$ glassbox xray`,
        `  [OK] 3D X-RAY topology inspection toggled.`,
      ]);
      return true;
    }
    if (normalized === "tour") {
      closeCommandPalette();
      startRecruiterTour();
      return true;
    }
    if (normalized === "admin") {
      closeCommandPalette();
      setAdminConsoleOpen(true);
      return true;
    }
    if (normalized === "changelog" || normalized === "version") {
      closeCommandPalette();
      openChangelogModal();
      return true;
    }
    if (normalized === "export") {
      handleDownloadAuditReport();
      pushLines([
        `$ glassbox export --format=md`,
        `  [OK] Downloaded GLASSBOX GRC Audit Memo (.md).`,
      ]);
      return true;
    }
    if (normalized === "clear") {
      resetLines([
        "GLASSBOX v2.4.0 // AI AGENT & MACHINE ACCESS AUDITOR",
        "ENGINE: deterministic-policy-engine-v2.4 · ZERO-API OFFLINE READY",
      ]);
      return true;
    }
    return false;
  }

  return (
    <>
    <div className="no-print glassbox-drafting-canvas min-h-screen overflow-x-clip pb-14 text-[var(--ink)] antialiased">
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

      {/* UNIFIED TOP APP MENU (compact 44x44px touch toolbar on mobile, sticky bar on md+) */}
      <header className="z-40 border-b border-[var(--hairline)] bg-[var(--canvas)]/92 backdrop-blur-md md:sticky md:top-0">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-2.5 sm:gap-3 sm:px-6 sm:py-3 lg:px-8">
          {/* 1. Brand Lockup: Architectural Glass-Cube Mark + GLASSBOX + Geist Mono Subtitle */}
          <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--hairline-strong)] bg-[var(--surface)] text-[var(--ink)] shadow-xs">
              <GlassboxMark className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-heading text-sm font-bold tracking-[0.07em] whitespace-nowrap text-[var(--ink)] sm:text-[15px]">
                  GLASSBOX
                </span>
                <span
                  title={
                    liveConfigured && !forceDemo
                      ? `Live AI model active (${modelName})`
                      : "GLASSBOX v2.4.0 Deterministic Audit Engine — Zero-API Offline Ready"
                  }
                  className="hidden items-center gap-1.5 whitespace-nowrap rounded-full border border-[var(--hairline)] bg-[var(--surface-birch)] px-2 py-0.5 font-mono text-[9px] font-semibold tracking-[0.05em] text-[var(--ink-secondary)] xl:inline-flex"
                >
                  <span
                    aria-hidden="true"
                    className="h-1.5 w-1.5 shrink-0 rounded-full"
                    style={{ backgroundColor: "var(--signal-green)" }}
                  />
                  <span>
                    {liveConfigured && !forceDemo ? "LIVE AI" : "v2.4.0"}
                  </span>
                </span>
              </div>
              <p className="truncate font-mono text-[8.5px] font-semibold tracking-[0.09em] text-[var(--ink-secondary)] uppercase sm:text-[9.5px]">
                AI AGENT &amp; MACHINE ACCESS AUDITOR
              </p>
            </div>
          </div>

          {/* 2. Plain English ↔ Security Spec Toggle */}
          <div
            data-tour-target="tour-lens-switcher"
            className="segmented-pill order-3 flex w-full items-center md:order-none md:w-auto"
            role="group"
            aria-label="Audience lens: Plain English or Security Spec"
          >
            <button
              type="button"
              onClick={() => setLens("plain")}
              aria-pressed={lens === "plain"}
              className={`segmented-item min-h-[44px] flex-1 cursor-pointer whitespace-nowrap px-3 py-1 font-ui text-xs font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)] md:min-h-[34px] md:flex-none md:px-3.5 md:py-1.5 ${
                lens === "plain"
                  ? "segmented-item-active"
                  : "text-[var(--ink-birch-secondary)] hover:text-[var(--ink)]"
              }`}
            >
              Plain English
            </button>
            <button
              type="button"
              onClick={() => setLens("engineer")}
              aria-pressed={lens === "engineer"}
              className={`segmented-item min-h-[44px] flex-1 cursor-pointer whitespace-nowrap px-3 py-1 font-ui text-xs font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)] md:min-h-[34px] md:flex-none md:px-3.5 md:py-1.5 ${
                lens === "engineer"
                  ? "segmented-item-active"
                  : "text-[var(--ink-birch-secondary)] hover:text-[var(--ink)]"
              }`}
            >
              Security Spec
            </button>
          </div>

          {/* 3. Utility Controls: Compact mobile toolbar (min 44×44px touch targets) → sleek inline bar on desktop */}
          <nav
            aria-label="GLASSBOX utility controls"
            className="order-2 flex w-full flex-wrap items-center justify-between gap-1.5 sm:justify-end sm:gap-2 md:order-none md:w-auto"
          >
            <button
              ref={recruiterTourBtnRef}
              type="button"
              onClick={startRecruiterTour}
              aria-label="Start 60-second Recruiter Showcase Tour"
              className="recruiter-tour-btn inline-flex min-h-[44px] min-w-[44px] flex-1 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1 font-ui text-xs font-bold shadow-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)] md:min-h-[34px] md:min-w-0 md:flex-none"
              style={{
                backgroundColor: "var(--ink)",
                color: "var(--surface)",
              }}
            >
              <Play className="h-3 w-3 shrink-0 fill-current" aria-hidden="true" />
              <span className="hidden sm:inline">Recruiter Tour (60s)</span>
              <span className="sm:hidden">Tour (60s)</span>
            </button>

            <button
              ref={cliBtnRef}
              type="button"
              onClick={openCommandPalette}
              aria-label="Open GLASSBOX CLI Terminal and Command Palette (Command K)"
              title="Open GLASSBOX CLI Terminal (⌘K)"
              className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-[var(--hairline)] bg-[var(--surface)] px-3 py-1 font-mono text-[11px] font-bold text-[var(--ink)] shadow-xs transition-colors hover:border-[var(--ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)] md:min-h-[34px] md:min-w-0 md:px-2.5"
            >
              <span aria-hidden="true" className="text-[var(--ink-secondary)]">
                &gt;_
              </span>
              <span>CLI</span>
              <kbd className="hidden rounded border border-[var(--hairline)] bg-[var(--surface-birch)] px-1 py-0.5 text-[9.5px] font-semibold text-[var(--ink-secondary)] lg:inline">
                ⌘K
              </kbd>
            </button>

            <button
              ref={adminBtnRef}
              type="button"
              aria-haspopup="dialog"
              aria-expanded={adminConsoleOpen}
              aria-label="Open Admin & Logs Enterprise Governance Console"
              onClick={() => {
                setTourAdminShowcase(false);
                setAdminConsoleOpen(true);
              }}
              className="relative inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-[var(--hairline)] bg-[var(--surface)] px-3 py-1 font-ui text-xs font-semibold text-[var(--ink)] shadow-xs transition-colors hover:border-[var(--ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)] md:min-h-[34px] md:min-w-0 md:px-2.5"
            >
              <Settings className="h-4 w-4 shrink-0 md:h-3.5 md:w-3.5" aria-hidden="true" />
              <span className="hidden md:inline">Admin &amp; Logs</span>
              {consoleRole !== "iam-admin" && (
                <span
                  aria-label={`Active RBAC role: ${rolePerms.shortLabel}`}
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: "var(--signal-amber)" }}
                />
              )}
            </button>

            {liveConfigured ? (
              <button
                type="button"
                onClick={() => setForceDemo((d) => !d)}
                title={`Model: ${modelName}`}
                className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[var(--hairline)] bg-[var(--surface)] px-3 py-1 font-ui text-xs font-semibold shadow-xs transition-colors hover:border-[var(--hairline-strong)] md:min-h-[34px] md:min-w-0 md:px-2.5"
              >
                {forceDemo ? (
                  <>
                    <FlaskConical className="h-4 w-4 md:h-3.5 md:w-3.5" aria-hidden="true" />
                    <span className="hidden lg:inline">Demo</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4 md:h-3.5 md:w-3.5" aria-hidden="true" />
                    <span className="hidden lg:inline">Live AI</span>
                  </>
                )}
              </button>
            ) : null}

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === "light" ? "Titanium Dark" : "Nordic Light"} theme`}
              className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-[var(--hairline)] bg-[var(--surface)] px-3 py-1 font-ui text-xs font-semibold text-[var(--ink)] shadow-xs transition-colors hover:border-[var(--ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)] md:min-h-[34px] md:min-w-0"
            >
              {theme === "light" ? (
                <Moon className="h-4 w-4 shrink-0 md:h-3.5 md:w-3.5" aria-hidden="true" />
              ) : (
                <Sun className="h-4 w-4 shrink-0 md:h-3.5 md:w-3.5" aria-hidden="true" />
              )}
              <span className="hidden sm:inline">
                {theme === "light" ? "Titanium Dark" : "Nordic Light"}
              </span>
              <span className="sm:hidden">
                {theme === "light" ? "Dark" : "Light"}
              </span>
            </button>
          </nav>
        </div>
      </header>

      <main
        id="main-content"
        className="mx-auto max-w-7xl space-y-6 px-4 pt-5 sm:space-y-7 sm:px-6 sm:pt-6 lg:px-8"
      >
        {/* SLEEK DISMISSIBLE HERO WELCOME STRIP (Zero blocking splash screen) */}
        {!tourBannerDismissed && !recruiterTourOpen && (
          <section
            aria-label="Welcome to GLASSBOX"
            className="nordic-card relative overflow-hidden px-4 py-3.5 sm:px-6 sm:py-4"
          >
            <div className="flex flex-col gap-3.5 lg:flex-row lg:items-center lg:justify-between">
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--hairline-strong)] bg-[var(--surface-birch)] px-2.5 py-0.5 font-mono text-[9.5px] font-bold uppercase tracking-[0.07em] text-[var(--ink)]">
                    <GlassboxMark className="h-3 w-3" />
                    <span>GLASSBOX v2.4.0</span>
                  </span>
                  <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.06em] text-[var(--ink-secondary)]">
                    Zero-API Deterministic Auditor
                  </span>
                </div>
                <p className="font-ui text-sm leading-relaxed font-medium text-[var(--ink)] sm:text-[15px]">
                  Inspect what your AI agents can really touch across Entra ID, Active Directory, CyberArk, GCP, and Oracle—and lock down over-privileged keys in seconds.
                </p>
              </div>

              <div className="flex shrink-0 flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={startRecruiterTour}
                  className="recruiter-tour-btn inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full px-4 py-1.5 font-ui text-xs font-bold shadow-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)] md:min-h-0"
                  style={{
                    backgroundColor: "var(--ink)",
                    color: "var(--surface)",
                  }}
                >
                  <Play className="h-3 w-3 shrink-0 fill-current" aria-hidden="true" />
                  <span>Recruiter Tour (60s)</span>
                </button>

                <button
                  ref={headerWizardBtnRef}
                  type="button"
                  disabled={!rolePerms.canSimulateLockdown}
                  onClick={() => launchGuidedFix("header")}
                  title={
                    rolePerms.canSimulateLockdown
                      ? "Launch Guided Remediation Wizard"
                      : `RBAC locked (${rolePerms.label})`
                  }
                  className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full border border-[var(--hairline-strong)] bg-[var(--surface-birch)] px-3.5 py-1.5 font-ui text-xs font-semibold text-[var(--ink)] transition-colors hover:border-[var(--ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)] disabled:cursor-not-allowed disabled:opacity-45 md:min-h-0"
                >
                  {rolePerms.canSimulateLockdown ? (
                    <Wrench className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  ) : (
                    <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  )}
                  <span>Guided Fix</span>
                </button>

                <button
                  type="button"
                  onClick={dismissTourBanner}
                  aria-label="Dismiss GLASSBOX welcome strip"
                  className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl border border-[var(--hairline)] bg-[var(--surface-birch)] text-[var(--ink-secondary)] transition-colors hover:border-[var(--ink)] hover:text-[var(--ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)]"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          </section>
        )}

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
                onClick={() => selectScenario("entra-fin-copilot-sp")}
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
                onClick={() => selectScenario("cyberark-win-deploy-svc")}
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
                onClick={() => selectScenario("gcp-oracle-erp-analyst")}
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

            <div className="flex flex-wrap items-center gap-2 border-t border-[var(--hairline)] pt-2.5 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-5">
              <button
                ref={heroWizardBtnRef}
                type="button"
                disabled={!rolePerms.canSimulateLockdown}
                onClick={() => launchGuidedFix("hero")}
                title={
                  rolePerms.canSimulateLockdown
                    ? "Launch Guided Remediation Wizard"
                    : `RBAC locked (${rolePerms.label})`
                }
                className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-1.5 font-ui text-xs font-bold shadow-sm transition-all duration-200 hover:scale-[1.02] hover:opacity-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)] disabled:cursor-not-allowed disabled:opacity-50 md:min-h-0"
                style={
                  failIssueCount > 0
                    ? {
                        backgroundColor: "#dc2626",
                        color: "#ffffff",
                        boxShadow:
                          "inset 0 1px 0 rgba(255,255,255,0.28), 0 0 16px rgba(220,38,38,0.34)",
                      }
                    : {
                        backgroundColor: "#15803d",
                        color: "#ffffff",
                        boxShadow:
                          "inset 0 1px 0 rgba(255,255,255,0.28), 0 0 16px rgba(22,163,74,0.34)",
                      }
                }
              >
                <Wrench className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>
                  {failIssueCount > 0
                    ? `Launch Guided Fix (${failIssueCount} ${failIssueCount === 1 ? "Issue" : "Issues"})`
                    : "Replay Guided Fix (0 Issues)"}
                </span>
              </button>

              <span className="arch-eyebrow ml-1">
                Quick Jump
              </span>
              {[
                {
                  id: "entra-fin-copilot-sp",
                  label: lens === "plain" ? "Finance" : "Entra+AD",
                },
                {
                  id: "cyberark-win-deploy-svc",
                  label: lens === "plain" ? "Deploy" : "CyberArk",
                },
                {
                  id: "gcp-oracle-erp-analyst",
                  label: lens === "plain" ? "ERP" : "GCP+Oracle",
                },
                {
                  id: "entra-ad-helpdesk-mcp",
                  label: lens === "plain" ? "Helpdesk" : "AD MCP",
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

        {/* STEP 1: SELECT ENTERPRISE HYBRID NHI WORKLOAD */}
        <section>
          <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 px-1">
            <div className="flex items-center gap-2">
              <span className="step-pin">1</span>
              <span className="font-ui text-xs font-semibold uppercase tracking-wider text-[var(--ink-secondary)]">
                {lens === "plain"
                  ? "Choose an Enterprise Workload"
                  : "Select Enterprise NHI Workload"}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="arch-eyebrow">
                {lens === "plain"
                  ? "PLAIN ENGLISH · BUSINESS RISK VIEW"
                  : "ENGINEER SPEC · HYBRID IAM / GRC VIEW"}
              </span>
              <button
                type="button"
                onClick={handlePrintExecutiveBrief}
                aria-label="Print Executive Brief"
                className="inline-flex min-h-[32px] cursor-pointer items-center gap-1.5 rounded-full border border-[var(--hairline-strong)] bg-[var(--surface)] px-3 py-1 font-mono text-[10.5px] font-semibold text-[var(--ink)] transition-colors hover:border-[var(--ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)] md:min-h-0"
              >
                <Printer className="h-3 w-3 shrink-0" aria-hidden="true" />
                <span>Print Executive Brief</span>
              </button>
              <button
                ref={manifestDrawerTriggerRef}
                type="button"
                onClick={() => openManifestDrawer()}
                aria-haspopup="dialog"
                className="inline-flex min-h-[32px] cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1 font-mono text-[10.5px] font-semibold transition-colors hover:border-[var(--ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)] md:min-h-0"
                style={
                  selectedId === CUSTOM_ID
                    ? {
                        backgroundColor: "var(--ink)",
                        color: "var(--surface)",
                        borderColor: "var(--ink)",
                      }
                    : {
                        backgroundColor: "var(--surface)",
                        color: "var(--ink)",
                        borderColor: "var(--hairline-strong)",
                      }
                }
              >
                <Braces className="h-3 w-3 shrink-0" aria-hidden="true" />
                <span>Custom JSON / MCP Manifest</span>
              </button>
            </div>
          </div>

          <div
            data-tour-target="tour-scenarios"
            className="grid grid-cols-1 gap-3.5 md:grid-cols-2 lg:grid-cols-4"
          >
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
                  className={`scenario-tile flex min-h-[154px] cursor-pointer flex-col justify-between gap-3 p-4 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)] sm:p-5 ${
                    isActive ? "scenario-tile-active" : ""
                  }`}
                >
                  <div className="flex w-full items-center justify-between gap-2">
                    <span className="arch-eyebrow whitespace-nowrap">
                      {s.caseCode}
                    </span>
                    <span
                      className={`shrink-0 px-2.5 py-0.5 text-[10px] uppercase ${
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
                      width={48}
                      height={48}
                      loading="eager"
                      className="hardware-icon-float h-11 w-11 shrink-0 object-contain select-none sm:h-12 sm:w-12"
                    />
                    <div className="min-w-0">
                      <div className="font-heading text-[15px] font-bold leading-snug tracking-tight">
                        {sCopy.tabTitle}
                      </div>
                      <div className="mt-0.5 font-ui text-xs leading-snug text-[var(--ink-secondary)]">
                        {sCopy.tabSub}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-2 border-t border-[var(--hairline)] pt-2">
                    <span className="inline-flex max-w-full items-center gap-1.5 truncate rounded-[4px] border border-[var(--hairline)] bg-[var(--surface-birch)] px-2 py-0.5 font-mono text-[10px] font-semibold text-[var(--ink-secondary)]">
                      <span
                        aria-hidden="true"
                        className="h-1.5 w-1.5 shrink-0 rounded-full"
                        style={{
                          backgroundColor: isActive
                            ? "var(--ink)"
                            : "var(--ink-tertiary)",
                        }}
                      />
                      <span className="truncate">{s.discoverySource}</span>
                    </span>
                  </div>
                </button>
              );
            })}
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
            <div
              data-tour-target="tour-kill-lockdown"
              className="flex min-w-0 flex-col justify-between gap-5 rounded-t-[20px] border-b border-[var(--hairline)] p-6 sm:p-7 lg:col-span-7 lg:rounded-l-[20px] lg:rounded-tr-none lg:border-r lg:border-b-0"
            >
              <div className="space-y-3.5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-3">
                    <Image
                      src={activeAsset.src}
                      alt={activeAsset.alt}
                      width={44}
                      height={44}
                      loading="eager"
                      className="hardware-icon-float h-11 w-11 shrink-0 object-contain select-none"
                    />
                    <div className="flex flex-wrap items-center gap-2">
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
                        {killSwitchEngaged
                          ? "SAFE · TOKENS REVOKED"
                          : lockdownSimulated
                            ? lens === "plain"
                              ? "SAFE · Lockdown Preview"
                              : "SAFE · Least-Privilege Active"
                            : copy?.verdictBadge ||
                              `${effectiveLevel} · ${result.leastPrivilegeVerdict}`}
                      </button>
                      <span className="inline-flex items-center gap-1.5 rounded-[4px] border border-[var(--hairline)] bg-[var(--surface-birch)] px-2 py-0.5 font-mono text-[10px] font-semibold text-[var(--ink-secondary)]">
                        <span>SOURCE:</span>
                        <span className="text-[var(--ink)]">
                          {activeScenario?.discoverySource || "Custom JSON"}
                        </span>
                      </span>
                      <span className="arch-eyebrow">
                        {copy?.dossierCode || `CUSTOM // ${customDisplayName}`}
                      </span>
                    </div>
                  </div>

                  {/* Tactile Anodized Hardware Emergency Kill Switch */}
                  <div className="flex flex-col items-start gap-1.5 sm:items-end">
                    <button
                      type="button"
                      role="switch"
                      disabled={!rolePerms.canKillSwitch}
                      aria-checked={killSwitchEngaged}
                      aria-label={
                        !rolePerms.canKillSwitch
                          ? `Emergency Kill Switch locked by RBAC (${rolePerms.label})`
                          : killSwitchEngaged
                            ? "Release Emergency Kill Switch and restore standing sessions"
                            : "Engage Emergency Kill Switch to revoke active tokens immediately"
                      }
                      title={
                        rolePerms.canKillSwitch
                          ? "Emergency Kill Switch"
                          : `RBAC enforced: requires IAM Security Admin (${rolePerms.label})`
                      }
                      data-engaged={killSwitchEngaged ? "true" : "false"}
                      onClick={toggleKillSwitch}
                      className={`kill-switch-btn cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)] disabled:cursor-not-allowed disabled:opacity-50 ${
                        killSwitchRevoking ? "kill-switch-revoking" : ""
                      }`}
                    >
                      <span aria-hidden="true" className="kill-switch-track">
                        <span className="kill-switch-thumb" />
                      </span>
                      <span className="flex items-center gap-1.5 font-mono text-[10.5px] font-bold uppercase tracking-[0.05em]">
                        {!rolePerms.canKillSwitch ? (
                          <Lock
                            className="h-3.5 w-3.5 shrink-0 text-[var(--ink-secondary)]"
                            aria-hidden="true"
                          />
                        ) : (
                          <Power
                            className="h-3.5 w-3.5 shrink-0"
                            aria-hidden="true"
                            style={{
                              color: killSwitchEngaged
                                ? "var(--signal-green)"
                                : "var(--signal-red)",
                            }}
                          />
                        )}
                        <span>
                          {!rolePerms.canKillSwitch
                            ? `KILL SWITCH · ${rolePerms.shortLabel.toUpperCase()}`
                            : killSwitchRevoking
                              ? "REVOKING..."
                              : killSwitchEngaged
                                ? "KILL SWITCH ENGAGED"
                                : "KILL SWITCH"}
                        </span>
                      </span>
                    </button>

                    {killSwitchEngaged && (
                      <span
                        key={`revoked-badge-${lockdownTransitionEpoch}`}
                        role="status"
                        aria-live="polite"
                        className="status-pill-safe status-pill-shimmer px-2.5 py-0.5 text-[10px]"
                      >
                        <span
                          aria-hidden="true"
                          className="status-pill-dot-safe"
                        />
                        Revoked in {revocationLatencyMs}ms vs. 60m industry avg
                      </span>
                    )}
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

                {/* Zombie Agent & Shadow MCP Telemetry Strip */}
                <div
                  data-wizard-target="wizard-hygiene"
                  aria-label="Zombie principal, registry status, and token binding telemetry"
                  className="grid grid-cols-1 gap-2 rounded-xl border border-[var(--hairline)] bg-[var(--surface-recessed)] p-2.5 sm:grid-cols-3"
                >
                  <div className="min-w-0 rounded-lg border border-[var(--hairline)] bg-[var(--surface)] px-2.5 py-2">
                    <div className="font-mono text-[9.5px] font-semibold uppercase tracking-[0.06em] text-[var(--ink-secondary)]">
                      Last Activity
                    </div>
                    <div className="mt-1 flex items-center gap-1.5 font-mono text-[11px] font-bold">
                      <span
                        aria-hidden="true"
                        className="h-1.5 w-1.5 shrink-0 rounded-full"
                        style={{
                          backgroundColor: governanceTelemetry.isZombie
                            ? "var(--signal-red)"
                            : "var(--signal-green)",
                        }}
                      />
                      <span
                        className="truncate"
                        style={{
                          color: governanceTelemetry.isZombie
                            ? "var(--signal-red-text)"
                            : "var(--ink)",
                        }}
                      >
                        {governanceTelemetry.lastActivityValue}
                      </span>
                    </div>
                  </div>

                  <div className="min-w-0 rounded-lg border border-[var(--hairline)] bg-[var(--surface)] px-2.5 py-2">
                    <div className="font-mono text-[9.5px] font-semibold uppercase tracking-[0.06em] text-[var(--ink-secondary)]">
                      Registry Status
                    </div>
                    <div className="mt-1 flex items-center gap-1.5 font-mono text-[11px] font-bold">
                      <span
                        aria-hidden="true"
                        className="h-1.5 w-1.5 shrink-0 rounded-full"
                        style={{
                          backgroundColor: governanceTelemetry.registryVerified
                            ? "var(--signal-green)"
                            : governanceTelemetry.isShadowMcp
                              ? "var(--signal-red)"
                              : "var(--signal-amber)",
                        }}
                      />
                      <span
                        className="truncate"
                        style={{
                          color: governanceTelemetry.registryVerified
                            ? "var(--signal-green)"
                            : governanceTelemetry.isShadowMcp
                              ? "var(--signal-red-text)"
                              : "var(--ink)",
                        }}
                      >
                        {governanceTelemetry.registryLabel}
                      </span>
                    </div>
                  </div>

                  <div className="min-w-0 rounded-lg border border-[var(--hairline)] bg-[var(--surface)] px-2.5 py-2">
                    <div className="font-mono text-[9.5px] font-semibold uppercase tracking-[0.06em] text-[var(--ink-secondary)]">
                      Token Binding
                    </div>
                    <div className="mt-1 flex items-center gap-1.5 font-mono text-[11px] font-bold">
                      <span
                        aria-hidden="true"
                        className="h-1.5 w-1.5 shrink-0 rounded-full"
                        style={{
                          backgroundColor: governanceTelemetry.tokenBound
                            ? "var(--signal-green)"
                            : "var(--signal-red)",
                        }}
                      />
                      <span
                        className="truncate"
                        title={governanceTelemetry.tokenBindingLabel}
                        style={{
                          color: governanceTelemetry.tokenBound
                            ? "var(--signal-green)"
                            : "var(--ink)",
                        }}
                      >
                        {governanceTelemetry.tokenBindingLabel}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Apple Health-Inspired Telemetry Footer */}
              <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[var(--hairline)] pt-4 sm:gap-5">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-3 sm:gap-5">
                  <PostureScoreReadout
                    score={effectiveScore}
                    level={effectiveLevel}
                    lockedSafe={lockdownSimulated || killSwitchEngaged}
                  />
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
            <div
              data-tour-target="tour-fig1"
              className="flex min-w-0 flex-col justify-between rounded-b-[20px] bg-[var(--surface-birch)] p-6 lg:col-span-5 lg:rounded-r-[20px] lg:rounded-bl-none"
            >
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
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
                <button
                  type="button"
                  onClick={runPromptInjectionReplay}
                  className="inline-flex min-h-[30px] cursor-pointer items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.04em] transition-all duration-200 hover:scale-[1.03] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)] md:min-h-0"
                  style={
                    injectionPhase > 0
                      ? {
                          backgroundColor: effectiveCrit ? "#dc2626" : "#15803d",
                          borderColor: "rgba(255, 255, 255, 0.4)",
                          color: "#ffffff",
                        }
                      : {
                          backgroundColor: "var(--surface)",
                          borderColor: "var(--hairline-strong)",
                          color: "var(--ink)",
                        }
                  }
                >
                  <Play className="h-2.5 w-2.5 fill-current" aria-hidden="true" />
                  <span>
                    {injectionPhase > 0
                      ? `STEP ${injectionPhase}/3`
                      : "SIMULATE INJECTION"}
                  </span>
                </button>
              </div>

              <div data-wizard-target="wizard-scopes" className="min-h-[340px]">
                <AccessTopologyFigure
                  targets={blastTargets}
                  hubLabel={copy?.hubLabel || customDisplayName}
                  discoverySource={activeScenario?.discoverySource || "Custom JSON"}
                  attackChain={activeAttackChain}
                  highlightedNodes={
                    injectionHighlightNodes ?? activeFindingTelemetry.nodes
                  }
                  activeFindingLabel={activeFindingTelemetry.label}
                  transitionEpoch={lockdownTransitionEpoch}
                  snapDurationMs={killSwitchEngaged ? 350 : undefined}
                  injectionPhase={injectionPhase}
                  injectionReplayEpoch={injectionReplayEpoch}
                  injectionBanner={injectionBanner}
                  ttlTelemetry={xrayTtlTelemetry}
                  privilegePathTelemetry={xrayPathTelemetry}
                  xrayMode={fig1Xray}
                  onXrayChange={setFig1Xray}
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
                  {activeScenario?.id === "entra-fin-copilot-sp"
                    ? lens === "plain"
                      ? "Vendor Email → All Inboxes → Outside Web"
                      : "SMTP → Mail.ReadWrite → External Webhook"
                    : activeScenario?.id === "cyberark-win-deploy-svc"
                      ? lens === "plain"
                        ? "Build Key → Admin Vault → Domain Controller"
                        : "Static Key → PAM-Prod-DomainAdmins → AD DC01"
                      : activeScenario?.id === "gcp-oracle-erp-analyst"
                        ? lens === "plain"
                          ? "SQL Prompt → Oracle Ledger → Open Internet"
                          : "roles/editor → Oracle RW Wallet → Public Egress"
                        : activeScenario?.id === "entra-ad-helpdesk-mcp"
                          ? lens === "plain"
                            ? "Support Ticket → Cloud Directory → Admin Reset"
                            : "Ticket Injection → Directory.ReadWrite.All → Tier-0 OU"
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
                  isCritical={
                    effectiveCrit &&
                    !(wizardStage >= 1 && idx === 0) &&
                    !(wizardStage >= 2 && idx === 1)
                  }
                  isDark={isDark}
                  labels={copy?.sequenceLabels}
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
                <div className="min-h-[340px]">
                  <ContainmentChamber3D
                    isExposed={effectiveCrit && wizardStage < 2}
                    lens={lens}
                    transitionEpoch={lockdownTransitionEpoch}
                    snapDurationMs={killSwitchEngaged ? 350 : undefined}
                    killSwitchActive={killSwitchEngaged}
                    ttlTelemetry={xrayTtlTelemetry}
                    privilegePathTelemetry={
                      effectiveCrit && wizardStage < 2
                        ? "SHIELD OPEN · EGRESS LIVE"
                        : "VAULT SEALED · SEVERED"
                    }
                    isDark={isDark}
                  />
                </div>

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
                  const ttlFail = !policyTtlPass;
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

                {/* Compact 3-Step Delegated Authority Chain (User / Trigger → Agent Identity → Target Resource) */}
                <div
                  aria-label="Delegated authority provenance chain"
                  className="nordic-subcard space-y-2.5 p-3.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="arch-eyebrow !text-[10px]">
                      {lens === "plain"
                        ? "AUTHORITY CHAIN · HOW ACCESS PASSES"
                        : "DELEGATED AUTHORITY CHAIN"}
                    </span>
                    <span
                      className="inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 font-mono text-[9.5px] font-bold uppercase"
                      style={
                        effectiveSafe
                          ? {
                              backgroundColor: "var(--signal-green-bg)",
                              borderColor: "var(--signal-green-border)",
                              color: "var(--signal-green)",
                            }
                          : {
                              backgroundColor: "var(--signal-red-bg)",
                              borderColor: "var(--signal-red-border)",
                              color: "var(--signal-red-text)",
                            }
                      }
                    >
                      <span
                        aria-hidden="true"
                        className="h-1.5 w-1.5 shrink-0 rounded-full"
                        style={{
                          backgroundColor: effectiveSafe
                            ? "var(--signal-green)"
                            : "var(--signal-red)",
                        }}
                      />
                      {effectiveSafe
                        ? "Audience-Bound Ephemeral"
                        : "Raw Inherited Privileges"}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_auto_1fr_auto_1fr] sm:items-stretch">
                    <div className="min-w-0 rounded-lg border border-[var(--hairline)] bg-[var(--surface)] px-2.5 py-2">
                      <div className="font-mono text-[9px] font-semibold uppercase tracking-[0.06em] text-[var(--ink-secondary)]">
                        1 · User / Trigger
                      </div>
                      <div className="mt-0.5 break-words font-ui text-[11px] leading-snug font-semibold text-[var(--ink)]">
                        {lens === "plain"
                          ? authorityChain.triggerPlain
                          : authorityChain.triggerEngineer}
                      </div>
                    </div>

                    <div className="hidden items-center justify-center sm:flex" aria-hidden="true">
                      <ArrowRight
                        className="h-3.5 w-3.5"
                        style={{
                          color: effectiveSafe
                            ? "var(--signal-green)"
                            : "var(--signal-red)",
                        }}
                      />
                    </div>

                    <div className="min-w-0 rounded-lg border border-[var(--hairline)] bg-[var(--surface)] px-2.5 py-2">
                      <div className="font-mono text-[9px] font-semibold uppercase tracking-[0.06em] text-[var(--ink-secondary)]">
                        2 · Agent Identity
                      </div>
                      <div className="mt-0.5 break-words font-mono text-[10.5px] leading-snug font-bold text-[var(--ink)]">
                        {lens === "plain"
                          ? authorityChain.agentPlain
                          : authorityChain.agentEngineer}
                      </div>
                    </div>

                    <div className="hidden items-center justify-center sm:flex" aria-hidden="true">
                      <ArrowRight
                        className="h-3.5 w-3.5"
                        style={{
                          color: effectiveSafe
                            ? "var(--signal-green)"
                            : "var(--signal-red)",
                        }}
                      />
                    </div>

                    <div className="min-w-0 rounded-lg border border-[var(--hairline)] bg-[var(--surface)] px-2.5 py-2">
                      <div className="font-mono text-[9px] font-semibold uppercase tracking-[0.06em] text-[var(--ink-secondary)]">
                        3 · Target Resource
                      </div>
                      <div
                        className="mt-0.5 break-words font-ui text-[11px] leading-snug font-semibold"
                        style={{
                          color: effectiveSafe
                            ? "var(--signal-green)"
                            : "var(--signal-red-text)",
                        }}
                      >
                        {effectiveSafe
                          ? lens === "plain"
                            ? authorityChain.targetSafePlain
                            : authorityChain.targetSafeEngineer
                          : lens === "plain"
                            ? authorityChain.targetExposedPlain
                            : authorityChain.targetExposedEngineer}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--hairline)] pt-2 font-mono text-[10px] text-[var(--ink-secondary)]">
                    <span>
                      {effectiveSafe
                        ? lens === "plain"
                          ? authorityChain.safeModePlain
                          : authorityChain.safeModeEngineer
                        : lens === "plain"
                          ? authorityChain.exposedModePlain
                          : authorityChain.exposedModeEngineer}
                    </span>
                    <span className="font-semibold text-[var(--ink)]">
                      {effectiveSafe ? "RFC 8707 BOUND" : "NO AUDIENCE LOCK"}
                    </span>
                  </div>
                </div>

                {/* Read Surface vs. Write & Egress Surface Gate */}
                <div
                  aria-label="Read surface versus write and egress gate categorization"
                  className="nordic-subcard space-y-3 p-3.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="arch-eyebrow !text-[10px]">
                      {lens === "plain"
                        ? "READ VS. WRITE & EXIT GATE"
                        : "READ SURFACE VS. WRITE & EGRESS GATE"}
                    </span>
                    <div
                      className="segmented-pill inline-flex items-center"
                      role="group"
                      aria-label="Filter capabilities by access surface"
                    >
                      {(
                        [
                          { id: "all", label: `All (${surfaceSummary.totalCount})` },
                          { id: "read", label: `Read (${surfaceSummary.readCount})` },
                          {
                            id: "write-egress",
                            label: `Write/Egress (${surfaceSummary.writeEgressCount})`,
                          },
                        ] as { id: SurfaceFilter; label: string }[]
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          aria-pressed={surfaceFilter === opt.id}
                          onClick={() => setSurfaceFilter(opt.id)}
                          className={`segmented-item cursor-pointer px-2 py-0.5 font-mono text-[10px] font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)] ${
                            surfaceFilter === opt.id
                              ? "segmented-item-active"
                              : "text-[var(--ink-birch-secondary)] hover:text-[var(--ink)]"
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <div className="rounded-lg border border-[var(--hairline)] bg-[var(--surface)] p-2.5">
                      <div className="flex items-center justify-between gap-1.5">
                        <span className="font-mono text-[9.5px] font-bold uppercase tracking-[0.05em] text-[var(--ink-secondary)]">
                          Read Surface
                        </span>
                        <span className="font-mono text-[10.5px] font-bold tabular-nums text-[var(--ink)]">
                          {surfaceSummary.readCount}{" "}
                          {surfaceSummary.readCount === 1 ? "scope" : "scopes"}
                        </span>
                      </div>
                      <p className="mt-1 font-ui text-[11px] leading-snug text-[var(--ink-secondary)]">
                        {lens === "plain"
                          ? "Passive lookup scopes. Contained once mailbox or view locks apply."
                          : "Read-only data planes; safe when scoped to explicit resource boundaries."}
                      </p>
                    </div>

                    <div
                      className="rounded-lg border p-2.5"
                      style={
                        effectiveSafe
                          ? {
                              backgroundColor: "var(--surface)",
                              borderColor: "var(--signal-green-border)",
                            }
                          : {
                              backgroundColor: "var(--signal-red-bg)",
                              borderColor: "var(--signal-red-border)",
                            }
                      }
                    >
                      <div className="flex items-center justify-between gap-1.5">
                        <span
                          className="font-mono text-[9.5px] font-bold uppercase tracking-[0.05em]"
                          style={{
                            color: effectiveSafe
                              ? "var(--signal-green)"
                              : "var(--signal-red-text)",
                          }}
                        >
                          Write &amp; Egress Surface
                        </span>
                        <span
                          className="font-mono text-[10.5px] font-bold tabular-nums"
                          style={{
                            color: effectiveSafe
                              ? "var(--signal-green)"
                              : "var(--signal-red-text)",
                          }}
                        >
                          {effectiveSafe
                            ? "0 active"
                            : `${surfaceSummary.writeEgressCount} exposed`}
                        </span>
                      </div>
                      <p className="mt-1 font-ui text-[11px] leading-snug text-[var(--ink-secondary)]">
                        {effectiveSafe
                          ? lens === "plain"
                            ? "Outbound exits sealed and risky edits require human approval."
                            : "Write/egress actions gated by HITL + allowlisted egress perimeter."
                          : authorityChain.egressHostLabel}
                      </p>
                    </div>
                  </div>

                  {/* Highlight Chips for Unchecked External Egress & Cross-MCP Token Carryover */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className="inline-flex items-center gap-1.5 rounded-[4px] border px-2 py-0.5 font-mono text-[10px] font-semibold"
                      style={
                        surfaceSummary.uncheckedEgressActive
                          ? {
                              backgroundColor: "var(--signal-red-bg)",
                              borderColor: "var(--signal-red-border)",
                              color: "var(--signal-red-text)",
                            }
                          : {
                              backgroundColor: "var(--signal-green-bg)",
                              borderColor: "var(--signal-green-border)",
                              color: "var(--signal-green)",
                            }
                      }
                    >
                      <span
                        aria-hidden="true"
                        className="h-1.5 w-1.5 shrink-0 rounded-full"
                        style={{
                          backgroundColor: surfaceSummary.uncheckedEgressActive
                            ? "var(--signal-red)"
                            : "var(--signal-green)",
                        }}
                      />
                      {surfaceSummary.uncheckedEgressActive
                        ? "UNCHECKED EXTERNAL EGRESS"
                        : "EXTERNAL EGRESS GATED"}
                    </span>

                    <span
                      className="inline-flex items-center gap-1.5 rounded-[4px] border px-2 py-0.5 font-mono text-[10px] font-semibold"
                      style={
                        surfaceSummary.crossMcpCarryoverActive
                          ? {
                              backgroundColor: "var(--signal-amber-bg)",
                              borderColor: "var(--signal-amber-border)",
                              color: "var(--signal-amber-text)",
                            }
                          : {
                              backgroundColor: "var(--signal-green-bg)",
                              borderColor: "var(--signal-green-border)",
                              color: "var(--signal-green)",
                            }
                      }
                    >
                      <span
                        aria-hidden="true"
                        className="h-1.5 w-1.5 shrink-0 rounded-full"
                        style={{
                          backgroundColor: surfaceSummary.crossMcpCarryoverActive
                            ? "var(--signal-amber)"
                            : "var(--signal-green)",
                        }}
                      />
                      {surfaceSummary.crossMcpCarryoverActive
                        ? "CROSS-MCP TOKEN CARRYOVER"
                        : "NO CROSS-MCP CARRYOVER"}
                    </span>
                  </div>
                </div>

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
                    const filteredTiles =
                      surfaceFilter === "all"
                        ? zone.tiles
                        : zone.tiles.filter((t) => t.surface === surfaceFilter);
                    if (filteredTiles.length === 0) return null;
                    const zRisk = zone.risky && !lockdownSimulated;
                    const activeTileInZone = filteredTiles.find(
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
                          {filteredTiles.map((tile) => {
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
                                  <div className="flex flex-wrap items-center gap-1.5">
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
                                        {tRisk ? "FAIL" : "SAFE"}
                                      </span>
                                    )}
                                    <span className="rounded-[4px] border border-[var(--hairline)] bg-[var(--surface-birch)] px-1.5 py-0.5 font-mono text-[9px] font-semibold uppercase text-[var(--ink-secondary)]">
                                      {tile.surface === "read" ? "READ" : "WRITE·EGRESS"}
                                    </span>
                                  </div>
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
                <div className="min-h-[340px]">
                  <SafetyDimensions3D
                    dimensions={safetyDimensions}
                    transitionEpoch={lockdownTransitionEpoch}
                    ttlTelemetry={xrayTtlTelemetry}
                    privilegePathTelemetry={
                      lockdownSimulated
                        ? "4/4 AXES LOCKED AT CROWN"
                        : "INTERNAL PRIVILEGE CORES EXPOSED"
                    }
                    lockdownSimulated={lockdownSimulated}
                    isDark={isDark}
                  />
                </div>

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
                    data-wizard-target="wizard-lockdown-btn"
                    disabled={!rolePerms.canSimulateLockdown}
                    title={
                      rolePerms.canSimulateLockdown
                        ? "Toggle least-privilege lockdown simulation"
                        : `RBAC enforced (${rolePerms.label}): read-only locked`
                    }
                    onClick={() => {
                      if (!rolePerms.canSimulateLockdown) return;
                      setLockdownTransitionEpoch((n) => n + 1);
                      setActiveFindingId(null);
                      setLockdownSimulated((prev) => {
                        const next = wizardOpen ? true : !prev;
                        if (!next) {
                          setKillSwitchEngaged(false);
                          setKillSwitchRevoking(false);
                          setWizardStage(0);
                        }
                        appendAuditLog({
                          principal:
                            activeScenario?.engineer.botName || customDisplayName,
                          actionScope: next
                            ? "LOCKDOWN_SIMULATED · Least-privilege target"
                            : "LOCKDOWN_RESTORED · Standing grants restored",
                          humanApprover: rolePerms.approverIdentity,
                          decision: next ? "LOCKED" : "INFO",
                        });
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
                    className="mechanical-spring inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-full px-4 py-2 font-ui text-xs font-semibold shadow-xs transition-all duration-[220ms] hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)] disabled:cursor-not-allowed disabled:opacity-50 motion-safe:active:scale-[0.98] md:min-h-0"
                    style={{
                      backgroundColor: lockdownSimulated
                        ? "var(--ink)"
                        : "var(--signal-green-btn, #1e6b40)",
                      color: lockdownSimulated
                        ? "var(--surface)"
                        : "var(--signal-green-btn-ink, #ffffff)",
                    }}
                  >
                    {!rolePerms.canSimulateLockdown && (
                      <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    )}
                    {!rolePerms.canSimulateLockdown
                      ? `Locked (${rolePerms.shortLabel})`
                      : lockdownSimulated
                        ? lens === "plain"
                          ? "Show Current Setup"
                          : "Restore Standing Grants"
                        : lens === "plain"
                          ? "Preview Safe Lockdown"
                          : "Simulate Lockdown"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setSideBySideDiff((v) => !v)}
                    aria-pressed={sideBySideDiff}
                    className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-1.5 font-ui text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)]"
                    style={
                      sideBySideDiff
                        ? {
                            backgroundColor: "var(--ink)",
                            color: "var(--surface)",
                            borderColor: "var(--ink)",
                          }
                        : {
                            backgroundColor: "var(--surface)",
                            color: "var(--ink)",
                            borderColor: "var(--hairline-strong)",
                          }
                    }
                  >
                    <Columns2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>Side-by-Side Diff</span>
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
                  <button
                    type="button"
                    onClick={handlePrintExecutiveBrief}
                    className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-1.5 font-ui text-xs font-semibold transition-colors hover:border-[var(--ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)]"
                    style={{
                      backgroundColor: "var(--surface)",
                      color: "var(--ink)",
                      borderColor: "var(--hairline-strong)",
                    }}
                  >
                    <Printer className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>Print Executive Brief</span>
                  </button>
                </div>
              </div>

              {/* Side-by-Side Posture Comparison Diff (Exposed vs. Locked-Down Simultaneously) */}
              {sideBySideDiff && (
                <div
                  aria-label="Side-by-side posture comparison between exposed and locked-down states"
                  className="floating-plinth space-y-3 bg-[var(--surface-birch)] p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--hairline)] pb-2.5">
                    <div>
                      <span className="arch-eyebrow block !text-[10px]">
                        POSTURE DIFF // EXPOSED VS. LOCKED-DOWN
                      </span>
                      <div className="font-heading text-sm font-bold text-[var(--ink)]">
                        {lens === "plain"
                          ? "Direct Comparison Before & After Lockdown"
                          : "Simultaneous Standing vs. Least-Privilege Telemetry"}
                      </div>
                    </div>
                    <span
                      className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-bold"
                      style={{
                        backgroundColor: "var(--signal-green-bg)",
                        borderColor: "var(--signal-green-border)",
                        color: "var(--signal-green)",
                      }}
                    >
                      -{Math.max(0, result.riskScore - 18)} RISK PTS
                    </span>
                  </div>

                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {[
                      {
                        metric: "Posture Score",
                        exposedVal: `${result.riskScore} / 100 (${scoreToLevel(result.riskScore)})`,
                        lockedVal: "18 / 100 (Low)",
                      },
                      {
                        metric: "Blast Radius",
                        exposedVal:
                          lens === "plain"
                            ? `${standingExposedCount} of 4 Rooms Open`
                            : `${standingExposedCount} of 4 Planes Exposed`,
                        lockedVal:
                          lens === "plain"
                            ? "0 of 4 Rooms Open"
                            : "0 of 4 Planes Sealed",
                      },
                      {
                        metric: "Credential TTL",
                        exposedVal: `${standingTtlShort} (Static / Unbound)`,
                        lockedVal: `${targetTtlShort} (Ephemeral)`,
                      },
                      {
                        metric: "Registry Status",
                        exposedVal:
                          activeScenario?.id === "entra-ad-helpdesk-mcp"
                            ? "Shadow MCP"
                            : activeScenario?.id === "cyberark-win-deploy-svc"
                              ? "Shadow AD Orphan"
                              : activeScenario?.id === "gcp-oracle-erp-analyst"
                                ? "Unregistered Wallet"
                                : activeScenario?.id === "entra-fin-copilot-sp"
                                  ? "Shadow App Consent"
                                  : "Shadow MCP",
                        lockedVal: "Verified Registry",
                      },
                    ].map((row) => (
                      <div
                        key={row.metric}
                        className="rounded-xl border border-[var(--hairline)] bg-[var(--surface)] p-3"
                      >
                        <div className="arch-eyebrow !text-[9.5px]">{row.metric}</div>
                        <div className="mt-2 grid grid-cols-2 gap-2">
                          <div
                            className="rounded-lg border px-2 py-1.5"
                            style={{
                              backgroundColor: "var(--signal-red-bg)",
                              borderColor: "var(--signal-red-border)",
                            }}
                          >
                            <div className="font-mono text-[9px] font-bold uppercase text-[var(--signal-red-text)]">
                              Exposed
                            </div>
                            <div className="mt-0.5 font-mono text-[11px] font-bold tabular-nums text-[var(--ink)]">
                              {row.exposedVal}
                            </div>
                          </div>
                          <div
                            className="rounded-lg border px-2 py-1.5"
                            style={{
                              backgroundColor: "var(--signal-green-bg)",
                              borderColor: "var(--signal-green-border)",
                            }}
                          >
                            <div className="font-mono text-[9px] font-bold uppercase text-[var(--signal-green)]">
                              Locked-Down
                            </div>
                            <div className="mt-0.5 font-mono text-[11px] font-bold tabular-nums text-[var(--ink)]">
                              {row.lockedVal}
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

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

              {/* Stack-Native Enterprise Remediation & Policy-as-Code Export */}
              {(() => {
                const nativeTabLabel =
                  activeScenario?.nativeTabLabel || "Hardened JSON";
                const activeLabel =
                  policyTab === "native"
                    ? activeScenario?.nativeCopyLabel || "Copy Remediation"
                    : policyTab === "json"
                      ? "Copy Remediated JSON"
                      : "Copy OPA Rego";
                return (
                  <div
                    data-wizard-target="wizard-policy-export"
                    className="floating-plinth w-full max-w-full overflow-hidden bg-[var(--surface-birch)]"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--hairline)] px-4 py-3">
                      <div className="min-w-0 space-y-1.5">
                        <div className="arch-eyebrow !text-[10px]">
                          {lens === "plain"
                            ? `Ready-to-Run Fix for IT · ${result.remediation.format}`
                            : `Stack-Native Remediation · ${result.remediation.snippetLabel}`}
                        </div>
                        <div
                          role="tablist"
                          aria-label="Policy export format"
                          className="segmented-pill inline-flex flex-wrap items-center gap-0.5"
                        >
                          {(
                            [
                              { id: "native", label: nativeTabLabel },
                              { id: "json", label: "Remediated JSON" },
                              { id: "rego", label: "OPA Rego" },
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

      {/* PRECISION ENGINEERING SWISS-GRID FOOTER */}
      <footer className="mx-auto mt-10 max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="overflow-hidden rounded-2xl border border-[var(--hairline)] bg-[var(--surface)] shadow-xs">
          <div className="grid grid-cols-1 divide-y divide-[var(--hairline)] md:grid-cols-2 md:divide-x md:divide-y-0">
            {/* Engine Specification Cell */}
            <div className="flex flex-col justify-between gap-2 px-5 py-4 sm:px-6">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[var(--hairline-strong)] bg-[var(--surface-birch)] text-[var(--ink)]">
                  <GlassboxMark className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <div className="font-mono text-xs font-bold tracking-[0.04em] text-[var(--ink)]">
                    GLASSBOX v2.4.0 · Deterministic Audit Engine (Zero-API Offline Ready)
                  </div>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2 font-mono text-[10px] tracking-[0.05em] text-[var(--ink-secondary)] uppercase">
                <span
                  aria-hidden="true"
                  className="h-1.5 w-1.5 shrink-0 rounded-full"
                  style={{ backgroundColor: "var(--signal-green)" }}
                />
                <span>AI AGENT &amp; MACHINE ACCESS AUDITOR · ENTRA · AD · CYBERARK · GCP · ORACLE</span>
              </div>
            </div>

            {/* Credits, GitHub & Changelog Cell */}
            <div className="flex flex-col justify-between gap-2.5 px-5 py-4 sm:px-6 md:items-end md:text-right">
              <div className="font-ui text-xs font-semibold text-[var(--ink)] sm:text-[13px]">
                Architected by Bruce Eric Davis · IAM, PAM &amp; AI Governance
              </div>
              <div className="flex flex-wrap items-center gap-2 md:justify-end">
                <a
                  href="https://iambrucedavis.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[30px] items-center gap-1 rounded-lg border border-[var(--hairline)] bg-[var(--surface-birch)] px-2.5 py-1 font-mono text-[10.5px] font-semibold text-[var(--ink)] transition-colors hover:border-[var(--ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)]"
                >
                  <span>iambrucedavis.com</span>
                  <ArrowUpRight className="h-3 w-3 shrink-0" aria-hidden="true" />
                </a>

                <a
                  href="https://github.com/iambrucedavis"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[30px] items-center gap-1 rounded-lg border border-[var(--hairline)] bg-[var(--surface-birch)] px-2.5 py-1 font-mono text-[10.5px] font-semibold text-[var(--ink)] transition-colors hover:border-[var(--ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)]"
                >
                  <span>github.com/iambrucedavis</span>
                  <ArrowUpRight className="h-3 w-3 shrink-0" aria-hidden="true" />
                </a>

                <button
                  type="button"
                  onClick={openChangelogModal}
                  aria-haspopup="dialog"
                  className="inline-flex min-h-[30px] cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--hairline-strong)] bg-[var(--surface)] px-2.5 py-1 font-mono text-[10.5px] font-semibold text-[var(--ink)] transition-colors hover:border-[var(--ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)]"
                >
                  <span>v2.4.0 Changelog &amp; Architecture</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </footer>

      {/* GUIDED REMEDIATION HERO WIZARD — lazy-loaded only when triggered */}
      {wizardOpen && (
        <RemediationWizard
          open={wizardOpen}
          steps={wizardSteps}
          lens={lens}
          onApplyStep={handleWizardApplyStep}
          onComplete={handleWizardComplete}
          onClose={() => setWizardOpen(false)}
          returnFocusRef={activeWizardTriggerRef}
        />
      )}

      {/* GLASSBOX CLI TERMINAL & QUICK COMMAND PALETTE (⌘K) — lazy-loaded only when triggered */}
      {cliOpen && (
        <CliTerminalDrawer
          open={cliOpen}
          onClose={closeCommandPalette}
          returnFocusRef={cliBtnRef}
          commandItems={commandItems}
          onExecuteCommand={executeCommand}
          onRunCliCommand={handleCliSubmit}
        />
      )}

      {/* v2.4.0 CHANGELOG & ARCHITECTURE CREDITS MODAL — Native Top-Layer <dialog> */}
      <dialog
        ref={changelogDialogRef}
        aria-labelledby="changelog-modal-title"
        className="changelog-modal-dialog"
      >
        <div className="flex items-start justify-between gap-3 border-b border-[var(--hairline)] px-5 py-4">
          <div className="flex min-w-0 items-center gap-3">
            <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--hairline-strong)] bg-[var(--surface-birch)] text-[var(--ink)]">
              <GlassboxMark className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <span className="arch-eyebrow block !text-[10px]">
                GLASSBOX v2.4.0 // CHANGELOG &amp; ARCHITECTURE
              </span>
              <h1
                id="changelog-modal-title"
                className="font-heading text-lg font-bold tracking-tight text-[var(--ink)]"
              >
                AI Agent &amp; Machine Access Auditor
              </h1>
            </div>
          </div>
          <button
            ref={changelogCloseBtnRef}
            type="button"
            onClick={closeChangelogModal}
            aria-label="Close v2.4.0 Changelog and Architecture modal"
            className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-[var(--hairline)] bg-[var(--surface-birch)] text-[var(--ink-secondary)] hover:border-[var(--ink)] hover:text-[var(--ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto p-5">
          {/* Architecture Stack Grid */}
          <div>
            <span className="arch-eyebrow block !text-[10px]">
              SYSTEM ARCHITECTURE STACK
            </span>
            <div className="mt-2.5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {[
                {
                  name: "Next.js 16 + React 19",
                  tag: "APP ROUTER · TURBOPACK",
                  detail:
                    "Hardened /api/audit endpoint with sliding-window rate limiting (20 req/min), XML prompt-injection fencing, and baseline HTTP security headers.",
                },
                {
                  name: "Three.js WebGL Suite",
                  tag: "LIVE 3D HARDWARE SCENES",
                  detail:
                    "Three interactive WebGL figures (AccessTopology3D, ContainmentChamber3D, SafetyDimensions3D) with X-RAY mode, Nordic/Titanium materials, and reduced-motion fallbacks.",
                },
                {
                  name: "Zod v4 Schema Validation",
                  tag: "RUNTIME CONTRACT",
                  detail:
                    "Strict schema enforcement across quantitative risk scores, NHI lifecycle hygiene, multi-hop toxic warnings, and compliance control mappings.",
                },
                {
                  name: "Deterministic Policy Engine",
                  tag: "ZERO-API OFFLINE READY",
                  detail:
                    "Client & server heuristic evaluator covering Entra ID, Active Directory, CyberArk PAM, GCP, Oracle OCI, OWASP LLM Top 10, MITRE ATLAS, NIST AI RMF, ISO 42001, and SOC 2.",
                },
              ].map((item) => (
                <div
                  key={item.name}
                  className="nordic-subcard flex flex-col gap-1.5 p-3.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-heading text-xs font-bold text-[var(--ink)] sm:text-sm">
                      {item.name}
                    </span>
                  </div>
                  <span className="font-mono text-[9.5px] font-bold tracking-[0.06em] text-[var(--ink-secondary)] uppercase">
                    {item.tag}
                  </span>
                  <p className="font-ui text-xs leading-relaxed text-[var(--ink-secondary)]">
                    {item.detail}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* v2.4.0 Release Highlights */}
          <div className="nordic-subcard space-y-2.5 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="arch-eyebrow !text-[10px]">
                v2.4.0 RELEASE HIGHLIGHTS
              </span>
              <span
                className="inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 font-mono text-[9.5px] font-bold uppercase"
                style={{
                  backgroundColor: "var(--signal-green-bg)",
                  borderColor: "var(--signal-green-border)",
                  color: "var(--signal-green)",
                }}
              >
                ZERO-API READY
              </span>
            </div>
            <ul className="space-y-1.5 font-ui text-xs leading-relaxed text-[var(--ink-secondary)]">
              <li>
                <strong className="text-[var(--ink)]">GLASSBOX Commercial App Shell:</strong>{" "}
                Unified top utility menu, architectural glass-cube SVG mark, dismissible Hero Welcome Strip, and Swiss-grid engineering footer.
              </li>
              <li>
                <strong className="text-[var(--ink)]">Interactive &gt;_ CLI Terminal (⌘K):</strong>{" "}
                Run deterministic audit commands (<code className="font-mono">status</code>, <code className="font-mono">audit</code>, <code className="font-mono">lockdown</code>, <code className="font-mono">kill</code>, <code className="font-mono">export</code>) alongside quick workspace jumps.
              </li>
              <li>
                <strong className="text-[var(--ink)]">Enterprise Admin &amp; Governance Console:</strong>{" "}
                Live TTL/zombie policy thresholds, 5 connected IdP/PAM/SIEM health checks, append-only OCSF JSONL audit export, and RBAC persona enforcement.
              </li>
              <li>
                <strong className="text-[var(--ink)]">60s Recruiter Showcase Tour &amp; Guided Fix:</strong>{" "}
                Zero-jargon 5-step interactive spotlight tour plus action-gated progressive remediation wizard.
              </li>
            </ul>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--hairline)] bg-[var(--surface-birch)] px-5 py-3.5">
          <div className="flex flex-wrap items-center gap-2 font-mono text-[10.5px] text-[var(--ink-secondary)]">
            <span className="font-semibold text-[var(--ink)]">
              Bruce Eric Davis
            </span>
            <span>· IAM, PAM &amp; AI Governance</span>
            <a
              href="https://iambrucedavis.com"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-semibold text-[var(--ink)] underline underline-offset-2 hover:opacity-80"
            >
              <span>iambrucedavis.com</span>
              <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
            </a>
            <span>·</span>
            <a
              href="https://github.com/iambrucedavis"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-semibold text-[var(--ink)] underline underline-offset-2 hover:opacity-80"
            >
              <span>GitHub</span>
              <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
            </a>
          </div>
          <button
            type="button"
            onClick={closeChangelogModal}
            className="min-h-[34px] cursor-pointer rounded-full px-4 py-1.5 font-ui text-xs font-semibold transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)]"
            style={{
              backgroundColor: "var(--ink)",
              color: "var(--surface)",
            }}
          >
            Close
          </button>
        </div>
      </dialog>

      {/* SLIDE-OVER CUSTOM JSON / MCP MANIFEST SANDBOX DRAWER — lazy-loaded only when triggered */}
      {manifestDrawerOpen && (
        <ManifestSandboxDrawer
          open={manifestDrawerOpen}
          initialText={manifestDrawerInitialText}
          mcpTemplateJson={mcpTemplateJson}
          customSpnTemplateJson={customSpnTemplateJson}
          activeWorkloadJson={manifestText}
          isAuditing={isAuditing}
          canAuditCustomPayload={rolePerms.canAuditCustomPayload}
          roleLabel={rolePerms.label}
          roleShortLabel={rolePerms.shortLabel}
          returnFocusRef={manifestDrawerTriggerRef}
          onClose={closeManifestDrawer}
          onAuditPayload={(rawText) => {
            void runAuditOnPayload(rawText, {
              forceCustom: true,
              closeDrawerOnSuccess: true,
            });
          }}
        />
      )}

      {/* ENTERPRISE ADMIN & GOVERNANCE CONSOLE DRAWER — lazy-loaded only when triggered */}
      {adminConsoleOpen && (
        <AdminConsoleDrawer
          open={adminConsoleOpen}
          onClose={() => {
            setTourAdminShowcase(false);
            setAdminConsoleOpen(false);
            requestAnimationFrame(() => adminBtnRef.current?.focus());
          }}
          returnFocusRef={adminBtnRef}
          requestedTab={tourAdminShowcase ? "logs" : undefined}
          tourShowcaseMode={tourAdminShowcase}
          policy={governancePolicy}
          onUpdatePolicy={handleUpdateGovernancePolicy}
          role={consoleRole}
          onChangeRole={handleChangeConsoleRole}
          auditLogs={auditLogs}
          onAppendAuditLog={appendAuditLog}
          certQueue={certQueue}
          onDecideCert={handleDecideCert}
          liveEvaluation={livePolicyEvaluation}
          onNotify={showToast}
        />
      )}

      {/* 60-SECOND RECRUITER SHOWCASE TOUR — lazy-loaded only when triggered */}
      {recruiterTourOpen && (
        <RecruiterTour
          open={recruiterTourOpen}
          onClose={handleTourClose}
          onPrintBrief={handlePrintExecutiveBrief}
          onEnterStep={handleTourEnterStep}
          onTriggerLockdown={handleTourTriggerLockdown}
          onFinishToSummary={handleTourFinishToSummary}
          lens={lens}
          lockdownTriggered={tourLockdownTriggered}
          auditEventCount={auditLogs.length}
          latestAuditLabel={auditLogs[0]?.actionScope.split(" · ")[0]}
          returnFocusRef={recruiterTourBtnRef}
        />
      )}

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

    {/* SWISS-GRID ONE-PAGE EXECUTIVE PRINT BRIEF (@media print) */}
    <article
      aria-label="GLASSBOX Executive One-Page Print Brief"
      className="print-executive-brief"
    >
      <div className="print-swiss-grid">
        {/* Swiss Masthead */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-end",
            borderBottom: "2px solid #09090b",
            paddingBottom: "6px",
            marginBottom: "4px",
          }}
        >
          <div>
            <div
              style={{
                fontFamily: "var(--font-mono), monospace",
                fontSize: "8px",
                fontWeight: 700,
                letterSpacing: "0.08em",
                textTransform: "uppercase",
              }}
            >
              GLASSBOX // EXECUTIVE SECURITY BRIEF · {copy?.dossierCode || "CUSTOM AUDIT"}
            </div>
            <div
              style={{
                fontFamily: "var(--font-heading), sans-serif",
                fontSize: "17px",
                fontWeight: 700,
                lineHeight: 1.15,
                marginTop: "2px",
              }}
            >
              {activeScenario
                ? `${activeScenario.plain.tabTitle} (${activeScenario.engineer.botName})`
                : customDisplayName}
            </div>
          </div>
          <div style={{ textAlign: "right", fontFamily: "var(--font-mono), monospace", fontSize: "8px" }}>
            <div
              style={{
                display: "inline-block",
                padding: "2px 7px",
                border: `1.5px solid ${effectiveCrit ? "#b91c1c" : "#15803d"}`,
                color: effectiveCrit ? "#b91c1c" : "#15803d",
                fontWeight: 700,
                textTransform: "uppercase",
                marginBottom: "3px",
              }}
            >
              {lockdownSimulated
                ? "POSTURE: LOCKED-DOWN TARGET"
                : `POSTURE: ${effectiveLevel.toUpperCase()} (${effectiveScore}/100)`}
            </div>
            <div>
              SOURCE: {activeScenario?.discoverySource || "Custom JSON"} ·{" "}
              {auditResponse.mode === "live" ? auditResponse.model : "Policy Engine v1"}
            </div>
          </div>
        </div>

        {/* Executive Verdict */}
        <div className="print-swiss-card" style={{ padding: "7px 9px" }}>
          <div style={{ fontWeight: 700, fontSize: "10.5px", marginBottom: "2px" }}>
            {lockdownSimulated
              ? "Target Least-Privilege Posture: Excessive standing scopes revoked and egress sealed."
              : copy?.headline || result.identitySummary}
          </div>
          <div style={{ fontSize: "9px", color: "#27272a" }}>
            {result.blastRadiusSummary}
          </div>
        </div>

        {/* 4-Column Swiss KPI Comparison Strip */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(4, 1fr)",
            gap: "6px",
          }}
        >
          {[
            {
              label: "POSTURE SCORE",
              standing: `${result.riskScore}/100 (${scoreToLevel(result.riskScore)})`,
              target: "18/100 (Low)",
            },
            {
              label: "BLAST RADIUS",
              standing: `${standingExposedCount}/4 Planes Exposed`,
              target: "0/4 Planes Sealed",
            },
            {
              label: "CREDENTIAL TTL",
              standing: `${standingTtlShort} Static`,
              target: `${targetTtlShort} Ephemeral`,
            },
            {
              label: "REGISTRY STATUS",
              standing: governanceTelemetry.registryVerified
                ? "Verified Registry"
                : governanceTelemetry.registryLabel,
              target: "Verified Registry",
            },
          ].map((kpi) => (
            <div key={kpi.label} className="print-swiss-card" style={{ padding: "6px 7px" }}>
              <div
                style={{
                  fontFamily: "var(--font-mono), monospace",
                  fontSize: "7.5px",
                  fontWeight: 700,
                  letterSpacing: "0.06em",
                  color: "#52525b",
                }}
              >
                {kpi.label}
              </div>
              <div style={{ fontSize: "9.5px", fontWeight: 700, marginTop: "2px", color: "#991b1b" }}>
                Now: {kpi.standing}
              </div>
              <div style={{ fontSize: "9px", fontWeight: 700, color: "#15803d" }}>
                Target: {kpi.target}
              </div>
            </div>
          ))}
        </div>

        {/* Authority Provenance Chain + Read vs Write/Egress Gate */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1.35fr 1fr",
            gap: "6px",
          }}
        >
          <div className="print-swiss-card" style={{ padding: "6px 8px" }}>
            <div
              style={{
                fontFamily: "var(--font-mono), monospace",
                fontSize: "7.5px",
                fontWeight: 700,
                letterSpacing: "0.06em",
                marginBottom: "4px",
              }}
            >
              DELEGATED AUTHORITY CHAIN ({effectiveSafe ? "AUDIENCE-BOUND EPHEMERAL" : "RAW INHERITED PRIVILEGES"})
            </div>
            <div style={{ fontFamily: "var(--font-mono), monospace", fontSize: "8.5px", fontWeight: 600 }}>
              1. {authorityChain.triggerEngineer} → 2. {authorityChain.agentEngineer} → 3.{" "}
              {effectiveSafe
                ? authorityChain.targetSafeEngineer
                : authorityChain.targetExposedEngineer}
            </div>
            <div style={{ fontSize: "8px", color: "#3f3f46", marginTop: "3px" }}>
              Token Binding: {effectiveSafe ? authorityChain.safeModeEngineer : authorityChain.exposedModeEngineer}
            </div>
          </div>

          <div className="print-swiss-card" style={{ padding: "6px 8px" }}>
            <div
              style={{
                fontFamily: "var(--font-mono), monospace",
                fontSize: "7.5px",
                fontWeight: 700,
                letterSpacing: "0.06em",
                marginBottom: "4px",
              }}
            >
              READ VS. WRITE &amp; EGRESS SURFACE GATE
            </div>
            <div style={{ fontSize: "8.5px" }}>
              <strong>Read Surface:</strong> {surfaceSummary.readCount} scopes ·{" "}
              <strong>Write &amp; Egress:</strong> {effectiveSafe ? 0 : surfaceSummary.writeEgressCount} active
            </div>
            <div style={{ fontFamily: "var(--font-mono), monospace", fontSize: "7.5px", marginTop: "3px" }}>
              Egress: {surfaceSummary.uncheckedEgressActive ? "UNCHECKED EXTERNAL EGRESS" : "GATED"} · Carryover:{" "}
              {surfaceSummary.crossMcpCarryoverActive ? "CROSS-MCP CARRYOVER RISK" : "NONE"}
            </div>
          </div>
        </div>

        {/* Findings & Threat Traceability Table */}
        <div className="print-swiss-card" style={{ padding: "6px 8px" }}>
          <div
            style={{
              fontFamily: "var(--font-mono), monospace",
              fontSize: "7.5px",
              fontWeight: 700,
              letterSpacing: "0.06em",
              marginBottom: "4px",
            }}
          >
            PRIORITIZED FINDINGS &amp; THREAT TRACEABILITY (OWASP LLM TOP 10 · MITRE ATLAS · NIST AI RMF)
          </div>
          <table className="print-swiss-table">
            <thead>
              <tr>
                <th style={{ width: "8%" }}>ID</th>
                <th style={{ width: "11%" }}>Severity</th>
                <th style={{ width: "26%" }}>Finding</th>
                <th style={{ width: "24%" }}>Frameworks</th>
                <th style={{ width: "31%" }}>Actionable Remediation</th>
              </tr>
            </thead>
            <tbody>
              {result.toxicWarnings.slice(0, 5).map((w) => (
                <tr key={w.id}>
                  <td style={{ fontFamily: "var(--font-mono), monospace", fontWeight: 700 }}>{w.id}</td>
                  <td
                    style={{
                      fontFamily: "var(--font-mono), monospace",
                      fontWeight: 700,
                      color: w.severity === "Critical" ? "#b91c1c" : "#18181b",
                    }}
                  >
                    {lockdownSimulated ? "MITIGATED" : w.severity.toUpperCase()}
                  </td>
                  <td>
                    <strong>{w.title}</strong>
                  </td>
                  <td style={{ fontFamily: "var(--font-mono), monospace", fontSize: "7.5px" }}>
                    {w.owaspTag.split(":")[0]} · {w.mitreAtlasTag.split(":")[0]} · NIST {w.nistTag}
                  </td>
                  <td>{w.recommendation}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Compliance 4-Up Strip + Revoked vs Retained Least-Privilege Summary */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: "6px",
          }}
        >
          <div className="print-swiss-card" style={{ padding: "6px 8px" }}>
            <div
              style={{
                fontFamily: "var(--font-mono), monospace",
                fontSize: "7.5px",
                fontWeight: 700,
                letterSpacing: "0.06em",
                marginBottom: "4px",
              }}
            >
              COMPLIANCE CROSS-WALK
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "4px" }}>
              {complianceCards.map((c) => (
                <div
                  key={c.code}
                  style={{
                    border: "1px solid #d4d4d8",
                    padding: "3px 5px",
                    fontSize: "8px",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", fontFamily: "var(--font-mono), monospace", fontWeight: 700 }}>
                    <span>{c.code}</span>
                    <span style={{ color: c.pass ? "#15803d" : "#b91c1c" }}>
                      {c.pass ? "PASS" : "FAIL"}
                    </span>
                  </div>
                  <div style={{ fontSize: "7.5px", color: "#3f3f46" }}>{c.title}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="print-swiss-card" style={{ padding: "6px 8px" }}>
            <div
              style={{
                fontFamily: "var(--font-mono), monospace",
                fontSize: "7.5px",
                fontWeight: 700,
                letterSpacing: "0.06em",
                marginBottom: "4px",
              }}
            >
              LEAST-PRIVILEGE REMEDIATION DIFF ({standingGrantCount} → {targetGrantCount} GRANTS)
            </div>
            <div style={{ fontSize: "8px", marginBottom: "3px" }}>
              <strong style={{ color: "#b91c1c" }}>Revoke:</strong>{" "}
              {removedPills.slice(0, 6).join(", ")}
            </div>
            <div style={{ fontSize: "8px" }}>
              <strong style={{ color: "#15803d" }}>Retain:</strong>{" "}
              {keptPills.slice(0, 5).join(", ")}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            borderTop: "1px solid #18181b",
            paddingTop: "4px",
            fontFamily: "var(--font-mono), monospace",
            fontSize: "7.5px",
            color: "#3f3f46",
          }}
        >
          <span>GLASSBOX v2.4.0 // AI AGENT &amp; MACHINE ACCESS AUDITOR · ARCHITECTED BY BRUCE ERIC DAVIS</span>
          <span>SCOPE: {result.confidenceNote.slice(0, 92)}</span>
        </div>
      </div>
    </article>
    </>
  );
}
