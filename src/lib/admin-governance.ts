export type EnforcementMode = "monitor" | "inline-block";
export type MaxTtlMinutes = 15 | 60 | 1440;
export type ZombieThresholdDays = 30 | 60 | 90;
export type ConsoleRole = "iam-admin" | "external-auditor" | "exec-sponsor";
export type AuditLogDecision =
  | "ALLOW"
  | "DENY"
  | "REVOKED"
  | "LOCKED"
  | "CERTIFIED"
  | "INFO";
export type AdminTab = "policies" | "connectors" | "logs" | "governance";

export interface GovernancePolicy {
  enforcementMode: EnforcementMode;
  maxCredentialTtlMinutes: MaxTtlMinutes;
  zombieThresholdDays: ZombieThresholdDays;
  dualControlRequired: boolean;
  orphanOwnerEscalation: boolean;
}

export interface ImmutableAuditLogEntry {
  id: string;
  timestamp: string;
  runId: string;
  principal: string;
  actionScope: string;
  humanApprover: string;
  decision: AuditLogDecision;
}

export type CertificationStatus = "Pending" | "Certified" | "Revoked";

export interface CertificationQueueItem {
  id: string;
  principal: string;
  workloadName: string;
  owner: string;
  riskScore: number;
  status: CertificationStatus;
}

export interface RolePermissions {
  id: ConsoleRole;
  label: string;
  shortLabel: string;
  approverIdentity: string;
  description: string;
  canEditPolicies: boolean;
  canKillSwitch: boolean;
  canSimulateLockdown: boolean;
  canCertifyQueue: boolean;
  canAuditCustomPayload: boolean;
  isReadOnly: boolean;
}

export interface LivePolicyEvaluation {
  activePrincipal: string;
  ttlPass: boolean;
  ttlDetail: string;
  zombiePass: boolean;
  zombieDetail: string;
  enforcementPass: boolean;
  dualControlPass: boolean;
}

export function getRolePermissions(role: ConsoleRole): RolePermissions {
  if (role === "external-auditor") {
    return {
      id: "external-auditor",
      label: "External Auditor (Read-Only)",
      shortLabel: "Auditor · RO",
      approverIdentity: "auditor.ro@deloitte-ext.example",
      description:
        "Read-only audit evidence & SIEM log export. All policy mutations, Kill Switch, certification actions, and lockdown writes are RBAC-locked.",
      canEditPolicies: false,
      canKillSwitch: false,
      canSimulateLockdown: false,
      canCertifyQueue: false,
      canAuditCustomPayload: false,
      isReadOnly: true,
    };
  }
  if (role === "exec-sponsor") {
    return {
      id: "exec-sponsor",
      label: "Executive Sponsor",
      shortLabel: "Exec Sponsor",
      approverIdentity: "vp.finance-risk@contoso.example",
      description:
        "Can certify or revoke quarterly access reviews and preview least-privilege lockdown. Direct Kill Switch & policy engine edits require IAM Security Admin.",
      canEditPolicies: false,
      canKillSwitch: false,
      canSimulateLockdown: true,
      canCertifyQueue: true,
      canAuditCustomPayload: false,
      isReadOnly: false,
    };
  }
  return {
    id: "iam-admin",
    label: "IAM Security Admin",
    shortLabel: "IAM Admin",
    approverIdentity: "sec-iam-admin@contoso.example",
    description:
      "Full administrative authority across enforcement thresholds, Emergency Kill Switch, Remediation Wizard, and Quarterly Access Certifications.",
    canEditPolicies: true,
    canKillSwitch: true,
    canSimulateLockdown: true,
    canCertifyQueue: true,
    canAuditCustomPayload: true,
    isReadOnly: false,
  };
}

export function createInitialAuditLogs(): ImmutableAuditLogEntry[] {
  return [
    {
      id: "log-seed-3",
      timestamp: "2026-12-30T23:01:14Z",
      runId: "RUN-4821",
      principal: "spn-fin-copilot-prod",
      actionScope: "POSTURE_EVAL · Mail.ReadWrite + Webhook",
      humanApprover: "policy-engine-v1",
      decision: "DENY",
    },
    {
      id: "log-seed-2",
      timestamp: "2026-12-30T22:58:02Z",
      runId: "RUN-4820",
      principal: "svc_deploy_win04$",
      actionScope: "PAM_SAFE_SCAN · PAM-Prod-DomainAdmins",
      humanApprover: "cyberark-pta-sync",
      decision: "DENY",
    },
    {
      id: "log-seed-1",
      timestamp: "2026-12-30T22:54:40Z",
      runId: "RUN-4819",
      principal: "glassbox-siem-relay",
      actionScope: "SIEM_HEARTBEAT · Splunk + MS Sentinel",
      humanApprover: "system-daemon",
      decision: "ALLOW",
    },
  ];
}

export function createInitialCertQueue(): CertificationQueueItem[] {
  return [
    {
      id: "cert-fin",
      principal: "spn-fin-copilot-prod",
      workloadName: "Hybrid Finance Copilot",
      owner: "Unassigned (Orphaned)",
      riskScore: 89,
      status: "Pending",
    },
    {
      id: "cert-win",
      principal: "svc_deploy_win04$",
      workloadName: "CI/CD Deployment Agent",
      owner: "release-eng-unassigned",
      riskScore: 94,
      status: "Pending",
    },
    {
      id: "cert-erp",
      principal: "sa-erp-rag-agent@prod.iam",
      workloadName: "Autonomous ERP Analyst",
      owner: "erp-analytics-unassigned",
      riskScore: 86,
      status: "Pending",
    },
    {
      id: "cert-mcp",
      principal: "mcp-servicedesk-bot",
      workloadName: "IT Helpdesk Triage MCP",
      owner: "Unassigned (Shadow MCP)",
      riskScore: 92,
      status: "Pending",
    },
  ];
}
