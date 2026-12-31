"use client";

import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  X,
  ShieldCheck,
  SlidersHorizontal,
  PlugZap,
  ScrollText,
  Users,
  Download,
  CheckCircle2,
  Lock,
  Loader2,
  RefreshCw,
  AlertTriangle,
} from "lucide-react";
import { prefersReducedMotion } from "@/lib/motion";
import {
  getRolePermissions,
  createInitialAuditLogs,
  createInitialCertQueue,
  type EnforcementMode,
  type MaxTtlMinutes,
  type ZombieThresholdDays,
  type ConsoleRole,
  type AuditLogDecision,
  type GovernancePolicy,
  type ImmutableAuditLogEntry,
  type CertificationStatus,
  type CertificationQueueItem,
  type RolePermissions,
  type AdminTab,
  type LivePolicyEvaluation,
} from "@/lib/admin-governance";

export {
  getRolePermissions,
  createInitialAuditLogs,
  createInitialCertQueue,
  type EnforcementMode,
  type MaxTtlMinutes,
  type ZombieThresholdDays,
  type ConsoleRole,
  type AuditLogDecision,
  type GovernancePolicy,
  type ImmutableAuditLogEntry,
  type CertificationStatus,
  type CertificationQueueItem,
  type RolePermissions,
  type AdminTab,
  type LivePolicyEvaluation,
};

interface ConnectorState {
  id: string;
  name: string;
  endpoint: string;
  scopeNote: string;
  lastSync: string;
  latencyMs: number;
  testing: boolean;
  verifiedTick: number;
}

const INITIAL_CONNECTORS: ConnectorState[] = [
  {
    id: "entra-ad",
    name: "Entra ID + AD Sync",
    endpoint: "graph.microsoft.com/v1.0 · AD Connect",
    scopeNote: "18 hybrid service principals · 4m delta sync",
    lastSync: "2026-12-30 23:01:12 UTC",
    latencyMs: 38,
    testing: false,
    verifiedTick: 0,
  },
  {
    id: "cyberark-pam",
    name: "CyberArk PAM / Vault",
    endpoint: "pvwa-prod-us-east.corp.contoso.local",
    scopeNote: "9 privileged safes · Conjur authn-jwt ready",
    lastSync: "2026-12-30 23:00:44 UTC",
    latencyMs: 54,
    testing: false,
    verifiedTick: 0,
  },
  {
    id: "gcp-oracle",
    name: "GCP + Oracle OCI",
    endpoint: "iam.googleapis.com · ORCL_ERP_PROD_HIGH",
    scopeNote: "11 service accounts · VPD & VPC-SC telemetry",
    lastSync: "2026-12-30 22:59:51 UTC",
    latencyMs: 62,
    testing: false,
    verifiedTick: 0,
  },
  {
    id: "servicenow-cmdb",
    name: "ServiceNow CMDB",
    endpoint: "contoso.service-now.com/api/now/cmdb",
    scopeNote: "42 NHI asset records · Owner escalation hook",
    lastSync: "2026-12-30 22:58:19 UTC",
    latencyMs: 71,
    testing: false,
    verifiedTick: 0,
  },
  {
    id: "splunk-sentinel",
    name: "Splunk / MS Sentinel SIEM",
    endpoint: "hec.splunk.corp · workspace-sentinel-01",
    scopeNote: "OCSF + CEF immutable stream · 140ms revocation",
    lastSync: "2026-12-30 23:01:15 UTC",
    latencyMs: 29,
    testing: false,
    verifiedTick: 0,
  },
];

interface AdminConsoleDrawerProps {
  open: boolean;
  onClose: () => void;
  returnFocusRef: React.RefObject<HTMLButtonElement | null>;
  /** Optional externally requested tab (e.g., Recruiter Tour jumping directly to Immutable Audit Logs) */
  requestedTab?: AdminTab;
  /** Non-top-layer docked mode while Recruiter Tour spotlight HUD is active */
  tourShowcaseMode?: boolean;
  policy: GovernancePolicy;
  onUpdatePolicy: (patch: Partial<GovernancePolicy>, changeSummary: string) => void;
  role: ConsoleRole;
  onChangeRole: (next: ConsoleRole) => void;
  auditLogs: ImmutableAuditLogEntry[];
  onAppendAuditLog: (
    entry: Omit<ImmutableAuditLogEntry, "id" | "timestamp" | "runId">
  ) => void;
  certQueue: CertificationQueueItem[];
  onDecideCert: (id: string, decision: "Certified" | "Revoked") => void;
  liveEvaluation: LivePolicyEvaluation;
  onNotify: (msg: string) => void;
}

function formatUtcStamp(d: Date): string {
  return d.toISOString().replace("T", " ").slice(0, 19) + " UTC";
}

function formatShortTime(iso: string): string {
  const m = iso.match(/T(\d{2}:\d{2}:\d{2})/);
  return m ? `${m[1]}Z` : iso;
}

export const AdminConsoleDrawer = memo(function AdminConsoleDrawer({
  open,
  onClose,
  returnFocusRef,
  requestedTab,
  tourShowcaseMode = false,
  policy,
  onUpdatePolicy,
  role,
  onChangeRole,
  auditLogs,
  onAppendAuditLog,
  certQueue,
  onDecideCert,
  liveEvaluation,
  onNotify,
}: AdminConsoleDrawerProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const connectorTimersRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  const [selectedTab, setSelectedTab] = useState<AdminTab>("policies");
  const activeTab: AdminTab = tourShowcaseMode && requestedTab ? requestedTab : selectedTab;
  const setActiveTab = setSelectedTab;
  const [connectors, setConnectors] = useState<ConnectorState[]>(INITIAL_CONNECTORS);
  const [logSearch, setLogSearch] = useState<string>("");
  const [decisionFilter, setDecisionFilter] = useState<"ALL" | AuditLogDecision>("ALL");

  const perms = useMemo(() => getRolePermissions(role), [role]);

  // Open/close native top-layer <dialog> cleanly (native focus trap + Escape + restore focus)
  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg) return;

    if (open && !tourShowcaseMode) {
      if (!dlg.open) {
        dlg.showModal();
      }
      requestAnimationFrame(() => closeBtnRef.current?.focus());
    } else if (dlg.open) {
      dlg.close();
      if (!tourShowcaseMode) {
        requestAnimationFrame(() => returnFocusRef.current?.focus());
      }
    }
  }, [open, tourShowcaseMode, returnFocusRef]);

  // Backdrop click light-dismiss + unmount timer cleanup
  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg) return;
    dlg.setAttribute("closedby", "any");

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
      if (pressedOutside && isOutside(ev)) {
        onClose();
      }
    };
    const onCancel = (ev: Event) => {
      ev.preventDefault();
      onClose();
    };

    dlg.addEventListener("pointerdown", onPointerDown);
    dlg.addEventListener("pointerup", onPointerUp);
    dlg.addEventListener("cancel", onCancel);

    return () => {
      dlg.removeEventListener("pointerdown", onPointerDown);
      dlg.removeEventListener("pointerup", onPointerUp);
      dlg.removeEventListener("cancel", onCancel);
    };
  }, [onClose]);

  useEffect(() => {
    const timers = connectorTimersRef.current;
    return () => {
      timers.forEach((t) => clearTimeout(t));
    };
  }, []);

  const handleTestConnector = useCallback(
    (connId: string) => {
      const target = connectors.find((c) => c.id === connId);
      if (!target || target.testing) return;

      setConnectors((prev) =>
        prev.map((c) => (c.id === connId ? { ...c, testing: true } : c))
      );

      const delayMs = prefersReducedMotion() ? 120 : 420;
      const timer = setTimeout(() => {
        const nowStamp = formatUtcStamp(new Date());
        const measuredMs = 26 + ((target.latencyMs + 13) % 48);
        setConnectors((prev) =>
          prev.map((c) =>
            c.id === connId
              ? {
                  ...c,
                  testing: false,
                  lastSync: nowStamp,
                  latencyMs: measuredMs,
                  verifiedTick: c.verifiedTick + 1,
                }
              : c
          )
        );
        onAppendAuditLog({
          principal: target.name,
          actionScope: `CONNECTOR_PING · 200 OK (${measuredMs}ms)`,
          humanApprover: perms.approverIdentity,
          decision: "ALLOW",
        });
        onNotify(`${target.name}: 200 OK (${measuredMs}ms) — live sync verified.`);
      }, delayMs);
      connectorTimersRef.current.push(timer);
    },
    [connectors, onAppendAuditLog, perms.approverIdentity, onNotify]
  );

  const filteredLogs = useMemo(() => {
    const q = logSearch.trim().toLowerCase();
    return auditLogs.filter((entry) => {
      if (decisionFilter !== "ALL" && entry.decision !== decisionFilter) {
        return false;
      }
      if (!q) return true;
      return (
        entry.principal.toLowerCase().includes(q) ||
        entry.actionScope.toLowerCase().includes(q) ||
        entry.humanApprover.toLowerCase().includes(q) ||
        entry.runId.toLowerCase().includes(q) ||
        entry.decision.toLowerCase().includes(q)
      );
    });
  }, [auditLogs, logSearch, decisionFilter]);

  const pendingCertCount = useMemo(
    () => certQueue.filter((c) => c.status === "Pending").length,
    [certQueue]
  );

  const handleDownloadSiemJsonl = useCallback(() => {
    const rows = filteredLogs.length > 0 ? filteredLogs : auditLogs;
    const jsonl = rows
      .map((entry) =>
        JSON.stringify({
          schema: "glassbox.siem.ocsf.v1",
          timestamp: entry.timestamp,
          run_id: entry.runId,
          principal: entry.principal,
          action_scope: entry.actionScope,
          human_approver: entry.humanApprover,
          decision: entry.decision,
          enforcement_mode: policy.enforcementMode,
          console_role: role,
        })
      )
      .join("\n");
    const blob = new Blob([`${jsonl}\n`], {
      type: "application/x-ndjson;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `glassbox-siem-audit-logs-${new Date().toISOString().slice(0, 10)}.jsonl`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    onNotify(`Exported ${rows.length} immutable SIEM events (.jsonl).`);
  }, [filteredLogs, auditLogs, policy.enforcementMode, role, onNotify]);

  const tabs = useMemo<
    {
      id: AdminTab;
      label: string;
      shortLabel: string;
      icon: typeof SlidersHorizontal;
      badge?: string;
    }[]
  >(
    () => [
      {
        id: "policies",
        label: "Policies & Thresholds",
        shortLabel: "Policies",
        icon: SlidersHorizontal,
      },
      {
        id: "connectors",
        label: "Connectors & SIEM",
        shortLabel: "Connectors",
        icon: PlugZap,
        badge: "5",
      },
      {
        id: "logs",
        label: "Immutable Audit Logs",
        shortLabel: "Audit Logs",
        icon: ScrollText,
        badge: String(auditLogs.length),
      },
      {
        id: "governance",
        label: "Governance & RBAC",
        shortLabel: "RBAC",
        icon: Users,
        badge: String(pendingCertCount),
      },
    ],
    [auditLogs.length, pendingCertCount]
  );

  const decisionBadgeStyle = (decision: AuditLogDecision): React.CSSProperties => {
    if (decision === "DENY" || decision === "REVOKED") {
      return {
        backgroundColor: "var(--signal-red-bg)",
        borderColor: "var(--signal-red-border)",
        color: "var(--signal-red-text)",
      };
    }
    if (decision === "ALLOW" || decision === "LOCKED" || decision === "CERTIFIED") {
      return {
        backgroundColor: "var(--signal-green-bg)",
        borderColor: "var(--signal-green-border)",
        color: "var(--signal-green)",
      };
    }
    return {
      backgroundColor: "var(--surface-birch)",
      borderColor: "var(--hairline-strong)",
      color: "var(--ink)",
    };
  };

  const drawerBody = (
    <>
      {/* Top Header */}
      <div
        className={`flex items-start justify-between gap-3 border-b border-[var(--hairline)] px-4 sm:px-5 ${
          tourShowcaseMode ? "py-2.5 sm:py-3.5" : "py-4"
        }`}
      >
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="arch-eyebrow !text-[10px]">
              GLASSBOX // ENTERPRISE GOVERNANCE CONSOLE
            </span>
            <span
              className="inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 font-mono text-[9.5px] font-bold uppercase"
              style={
                perms.isReadOnly
                  ? {
                      backgroundColor: "var(--signal-amber-bg)",
                      borderColor: "var(--signal-amber-border)",
                      color: "var(--signal-amber-text)",
                    }
                  : {
                      backgroundColor: "var(--surface-birch)",
                      borderColor: "var(--hairline-strong)",
                      color: "var(--ink)",
                    }
              }
            >
              {perms.isReadOnly && (
                <Lock className="h-2.5 w-2.5 shrink-0" aria-hidden="true" />
              )}
              <span>{perms.shortLabel}</span>
            </span>
          </div>
          <h2
            id="admin-console-title"
            className="mt-0.5 font-heading text-lg font-bold tracking-tight text-[var(--ink)]"
          >
            Policies, SIEM Telemetry &amp; RBAC
          </h2>
        </div>

        <button
          ref={closeBtnRef}
          type="button"
          onClick={onClose}
          aria-label="Close Enterprise Admin and Governance Console"
          className="inline-flex min-h-[44px] min-w-[44px] shrink-0 cursor-pointer items-center justify-center rounded-lg border border-[var(--hairline)] bg-[var(--surface-birch)] text-[var(--ink-secondary)] hover:border-[var(--ink)] hover:text-[var(--ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)] md:min-h-[32px] md:min-w-[32px]"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {/* 4-Tab Navigation Strip (hidden on narrow mobile during Step 5 showcase so live audit rows appear immediately) */}
      <div
        className={`border-b border-[var(--hairline)] bg-[var(--surface-birch)] px-4 py-2 sm:px-5 sm:py-2.5 ${
          tourShowcaseMode ? "hidden sm:block" : ""
        }`}
      >
        <div
          role="tablist"
          aria-label="Enterprise Admin Console sections"
          className="grid grid-cols-2 gap-1.5 sm:grid-cols-4"
        >
          {tabs.map((tab, idx) => {
            const Icon = tab.icon;
            const selected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                id={`admin-tab-${tab.id}`}
                type="button"
                role="tab"
                aria-selected={selected}
                aria-controls={`admin-panel-${tab.id}`}
                onClick={() => setActiveTab(tab.id)}
                onKeyDown={(e) => {
                  if (e.key === "ArrowRight") {
                    e.preventDefault();
                    setActiveTab(tabs[(idx + 1) % tabs.length].id);
                  } else if (e.key === "ArrowLeft") {
                    e.preventDefault();
                    setActiveTab(tabs[(idx - 1 + tabs.length) % tabs.length].id);
                  }
                }}
                className={`flex min-h-[44px] cursor-pointer items-center justify-center gap-1.5 rounded-lg border px-2 py-1.5 font-ui text-[11px] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)] md:min-h-[36px] ${
                  selected
                    ? "border-[var(--ink)] bg-[var(--surface)] text-[var(--ink)] shadow-xs"
                    : "border-transparent bg-transparent text-[var(--ink-birch-secondary)] hover:border-[var(--hairline)] hover:text-[var(--ink)]"
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate">{tab.shortLabel}</span>
                {tab.badge && (
                  <span className="rounded bg-[var(--surface-birch)] px-1.5 py-0.5 font-mono text-[9.5px] font-bold tabular-nums text-[var(--ink-secondary)]">
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* RBAC Read-Only Banner when non-admin role blocks mutations */}
      {!perms.canEditPolicies && (
        <div
          role="status"
          className="flex items-center justify-between gap-2 border-b border-[var(--signal-amber-border)] px-5 py-2 font-mono text-[10.5px] font-semibold"
          style={{
            backgroundColor: "var(--signal-amber-bg)",
            color: "var(--signal-amber-text)",
          }}
        >
          <span className="inline-flex items-center gap-1.5">
            <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>
              {perms.isReadOnly
                ? "RBAC ENFORCED · External Auditor (Read-Only) — destructive controls locked"
                : "RBAC ENFORCED · Executive Sponsor — policy thresholds & Kill Switch restricted to IAM Admin"}
            </span>
          </span>
        </div>
      )}

      {/* Scrollable Tab Panels */}
      <div
        className={`flex-1 overflow-y-auto ${
          tourShowcaseMode ? "p-3 sm:p-5" : "p-5"
        }`}
      >
        {/* TAB 1: POLICIES & THRESHOLDS */}
        {activeTab === "policies" && (
          <div
            id="admin-panel-policies"
            role="tabpanel"
            aria-labelledby="admin-tab-policies"
            className="space-y-4"
          >
            {/* Live Compliance Impact Banner */}
            <div className="rounded-2xl border border-[var(--hairline)] bg-[var(--surface-birch)] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="arch-eyebrow !text-[10px]">
                  LIVE COMPLIANCE EVALUATION · {liveEvaluation.activePrincipal}
                </span>
                <span className="font-mono text-[10px] font-semibold text-[var(--ink-secondary)]">
                  Updates Step 3 &amp; Step 6 Live
                </span>
              </div>
              <div className="mt-2.5 grid grid-cols-2 gap-2">
                {[
                  {
                    label: "Enforcement Gate",
                    pass: liveEvaluation.enforcementPass,
                    detail:
                      policy.enforcementMode === "inline-block"
                        ? "Inline Block Active"
                        : "Monitor Only (No Block)",
                  },
                  {
                    label: "TTL Threshold",
                    pass: liveEvaluation.ttlPass,
                    detail: liveEvaluation.ttlDetail,
                  },
                  {
                    label: "Zombie Threshold",
                    pass: liveEvaluation.zombiePass,
                    detail: liveEvaluation.zombieDetail,
                  },
                  {
                    label: "Dual-Control HITL",
                    pass: liveEvaluation.dualControlPass,
                    detail: policy.dualControlRequired
                      ? liveEvaluation.dualControlPass
                        ? "2-Person Sign-Off Active"
                        : "Gap: Requires 2 Approvers"
                      : "Standard Single HITL",
                  },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="rounded-xl border border-[var(--hairline)] bg-[var(--surface)] px-3 py-2"
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-mono text-[9.5px] font-semibold uppercase text-[var(--ink-secondary)]">
                        {item.label}
                      </span>
                      <span
                        className="h-2 w-2 shrink-0 rounded-full"
                        style={{
                          backgroundColor: item.pass
                            ? "var(--signal-green)"
                            : "var(--signal-red)",
                        }}
                      />
                    </div>
                    <div className="mt-1 font-mono text-[11px] font-bold text-[var(--ink)]">
                      {item.detail}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Enforcement Mode */}
            <div className="nordic-subcard space-y-2.5 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="font-heading text-sm font-bold text-[var(--ink)]">
                    Enforcement Mode
                  </div>
                  <p className="mt-0.5 font-ui text-xs text-[var(--ink-secondary)]">
                    Choose whether policy gateway passively logs violations or blocks over-privileged calls inline.
                  </p>
                </div>
                <span className="font-mono text-[10px] font-bold uppercase text-[var(--ink-secondary)]">
                  {policy.enforcementMode === "inline-block"
                    ? "ACTIVE BLOCK"
                    : "PASSIVE AUDIT"}
                </span>
              </div>
              <div
                className="segmented-pill grid grid-cols-2 gap-1"
                role="group"
                aria-label="Enforcement Mode"
              >
                {(
                  [
                    { id: "monitor", label: "Monitor Only" },
                    { id: "inline-block", label: "Inline Block" },
                  ] as { id: EnforcementMode; label: string }[]
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={!perms.canEditPolicies}
                    aria-pressed={policy.enforcementMode === opt.id}
                    onClick={() =>
                      onUpdatePolicy(
                        { enforcementMode: opt.id },
                        `Enforcement Mode → ${opt.label}`
                      )
                    }
                    className={`segmented-item min-h-[34px] cursor-pointer px-3 py-1.5 font-ui text-xs font-semibold disabled:cursor-not-allowed disabled:opacity-50 ${
                      policy.enforcementMode === opt.id
                        ? "segmented-item-active"
                        : "text-[var(--ink-birch-secondary)] hover:text-[var(--ink)]"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Max Credential TTL */}
            <div className="nordic-subcard space-y-2.5 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="font-heading text-sm font-bold text-[var(--ink)]">
                    Max Credential TTL
                  </div>
                  <p className="mt-0.5 font-ui text-xs text-[var(--ink-secondary)]">
                    Tokens exceeding this maximum lifetime fail Step 3 key hygiene and ISO 42001 / SOC 2 checks.
                  </p>
                </div>
                <span className="font-mono text-[11px] font-bold tabular-nums text-[var(--ink)]">
                  ≤{" "}
                  {policy.maxCredentialTtlMinutes === 1440
                    ? "24h"
                    : `${policy.maxCredentialTtlMinutes}m`}
                </span>
              </div>
              <div
                className="segmented-pill grid grid-cols-3 gap-1"
                role="group"
                aria-label="Maximum Credential TTL"
              >
                {(
                  [
                    { val: 15, label: "15m" },
                    { val: 60, label: "60m" },
                    { val: 1440, label: "24h" },
                  ] as { val: MaxTtlMinutes; label: string }[]
                ).map((opt) => (
                  <button
                    key={opt.val}
                    type="button"
                    disabled={!perms.canEditPolicies}
                    aria-pressed={policy.maxCredentialTtlMinutes === opt.val}
                    onClick={() =>
                      onUpdatePolicy(
                        { maxCredentialTtlMinutes: opt.val },
                        `Max Credential TTL → ${opt.label}`
                      )
                    }
                    className={`segmented-item min-h-[34px] cursor-pointer px-3 py-1.5 font-mono text-xs font-semibold tabular-nums disabled:cursor-not-allowed disabled:opacity-50 ${
                      policy.maxCredentialTtlMinutes === opt.val
                        ? "segmented-item-active"
                        : "text-[var(--ink-birch-secondary)] hover:text-[var(--ink)]"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Zombie Inactivity Threshold */}
            <div className="nordic-subcard space-y-2.5 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="font-heading text-sm font-bold text-[var(--ink)]">
                    Zombie Inactivity Threshold
                  </div>
                  <p className="mt-0.5 font-ui text-xs text-[var(--ink-secondary)]">
                    Principals idle longer than this window trigger a ZOMBIE PRINCIPAL alert in the hero telemetry strip.
                  </p>
                </div>
                <span className="font-mono text-[11px] font-bold tabular-nums text-[var(--ink)]">
                  &gt; {policy.zombieThresholdDays}d idle
                </span>
              </div>
              <div
                className="segmented-pill grid grid-cols-3 gap-1"
                role="group"
                aria-label="Zombie Inactivity Threshold"
              >
                {(
                  [
                    { val: 30, label: "30d" },
                    { val: 60, label: "60d" },
                    { val: 90, label: "90d" },
                  ] as { val: ZombieThresholdDays; label: string }[]
                ).map((opt) => (
                  <button
                    key={opt.val}
                    type="button"
                    disabled={!perms.canEditPolicies}
                    aria-pressed={policy.zombieThresholdDays === opt.val}
                    onClick={() =>
                      onUpdatePolicy(
                        { zombieThresholdDays: opt.val },
                        `Zombie Inactivity Threshold → ${opt.label}`
                      )
                    }
                    className={`segmented-item min-h-[34px] cursor-pointer px-3 py-1.5 font-mono text-xs font-semibold tabular-nums disabled:cursor-not-allowed disabled:opacity-50 ${
                      policy.zombieThresholdDays === opt.val
                        ? "segmented-item-active"
                        : "text-[var(--ink-birch-secondary)] hover:text-[var(--ink)]"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Require Dual-Control Approval */}
            <div className="nordic-subcard flex items-center justify-between gap-4 p-4">
              <div className="min-w-0">
                <div className="font-heading text-sm font-bold text-[var(--ink)]">
                  Require Dual-Control Approval
                </div>
                <p className="mt-0.5 font-ui text-xs text-[var(--ink-secondary)]">
                  Enforce two-person (IAM + Service Owner) sign-off before write or egress actions pass OWASP LLM06 &amp; NIST AI RMF.
                </p>
              </div>
              <button
                type="button"
                role="switch"
                disabled={!perms.canEditPolicies}
                aria-checked={policy.dualControlRequired}
                aria-label="Require Dual-Control Approval"
                onClick={() =>
                  onUpdatePolicy(
                    { dualControlRequired: !policy.dualControlRequired },
                    `Require Dual-Control Approval → ${!policy.dualControlRequired ? "ON" : "OFF"}`
                  )
                }
                className="admin-toggle-switch shrink-0 cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
                data-checked={policy.dualControlRequired ? "true" : "false"}
              >
                <span className="admin-toggle-knob" />
              </button>
            </div>
          </div>
        )}

        {/* TAB 2: CONNECTORS & SIEM */}
        {activeTab === "connectors" && (
          <div
            id="admin-panel-connectors"
            role="tabpanel"
            aria-labelledby="admin-tab-connectors"
            className="space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 pb-1">
              <span className="arch-eyebrow !text-[10px]">
                CONNECTED IDENTITY PROVIDERS, CMDB &amp; SIEM SINKS
              </span>
              <span className="inline-flex items-center gap-1.5 font-mono text-[10.5px] font-semibold text-[var(--signal-green)]">
                <span
                  aria-hidden="true"
                  className="h-1.5 w-1.5 rounded-full bg-[var(--signal-green)]"
                />
                5 / 5 HEALTHY
              </span>
            </div>

            {connectors.map((conn) => (
              <div
                key={conn.id}
                className="nordic-subcard flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-heading text-sm font-bold text-[var(--ink)]">
                      {conn.name}
                    </span>
                    <span
                      className="inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-mono text-[9.5px] font-bold uppercase"
                      style={{
                        backgroundColor: "var(--signal-green-bg)",
                        borderColor: "var(--signal-green-border)",
                        color: "var(--signal-green)",
                      }}
                    >
                      <span
                        aria-hidden="true"
                        className="h-1.5 w-1.5 rounded-full bg-[var(--signal-green)]"
                      />
                      {conn.verifiedTick > 0
                        ? `Verified · ${conn.latencyMs}ms`
                        : "Connected"}
                    </span>
                  </div>
                  <div className="truncate font-mono text-[11px] text-[var(--ink-secondary)]">
                    {conn.endpoint}
                  </div>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[10px] text-[var(--ink-tertiary)]">
                    <span>{conn.scopeNote}</span>
                    <span className="tabular-nums text-[var(--ink-secondary)]">
                      Last Sync: {conn.lastSync}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={conn.testing}
                  onClick={() => handleTestConnector(conn.id)}
                  className="inline-flex min-h-[34px] shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-full border border-[var(--hairline-strong)] bg-[var(--surface)] px-3.5 py-1.5 font-mono text-[10.5px] font-semibold text-[var(--ink)] transition-colors hover:border-[var(--ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)] disabled:opacity-60"
                >
                  {conn.testing ? (
                    <>
                      <Loader2
                        className="h-3 w-3 motion-safe:animate-spin"
                        aria-hidden="true"
                      />
                      <span>Testing...</span>
                    </>
                  ) : conn.verifiedTick > 0 ? (
                    <>
                      <CheckCircle2
                        className="h-3 w-3 text-[var(--signal-green)]"
                        aria-hidden="true"
                      />
                      <span>Test Again</span>
                    </>
                  ) : (
                    <>
                      <RefreshCw className="h-3 w-3" aria-hidden="true" />
                      <span>Test Connection</span>
                    </>
                  )}
                </button>
              </div>
            ))}
          </div>
        )}

        {/* TAB 3: IMMUTABLE AUDIT LOGS */}
        {activeTab === "logs" && (
          <div
            id="admin-panel-logs"
            role="tabpanel"
            aria-labelledby="admin-tab-logs"
            className="space-y-3.5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0">
                <span className="arch-eyebrow block !text-[10px]">
                  APPEND-ONLY OCSF GOVERNANCE STREAM
                </span>
                <p className="mt-0.5 font-ui text-xs text-[var(--ink-secondary)]">
                  Captures Kill Switch, Lockdown Simulator, Remediation Wizard, and RBAC certification events live.
                </p>
              </div>
              <button
                type="button"
                onClick={handleDownloadSiemJsonl}
                className="inline-flex min-h-[34px] shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 font-mono text-[10.5px] font-semibold transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)]"
                style={{
                  backgroundColor: "var(--ink)",
                  color: "var(--surface)",
                }}
              >
                <Download className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Download SIEM JSONL</span>
              </button>
            </div>

            {/* Search & Decision Filter Bar (hidden on narrow mobile during Step 5 tour preview so live rows are immediately visible) */}
            <div
              className={`flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between ${
                tourShowcaseMode ? "hidden sm:flex" : ""
              }`}
            >
              <label htmlFor="audit-log-filter" className="sr-only">
                Filter immutable audit logs
              </label>
              <input
                id="audit-log-filter"
                type="search"
                value={logSearch}
                onChange={(e) => setLogSearch(e.target.value)}
                placeholder="Filter by principal, run ID, action, approver..."
                className="w-full rounded-xl border border-[var(--hairline-strong)] bg-[var(--surface-recessed)] px-3 py-1.5 font-mono text-xs text-[var(--ink)] placeholder:text-[var(--ink-tertiary)] focus:border-[var(--ink)] focus:outline-none sm:max-w-[260px]"
              />

              <div
                className="flex flex-wrap items-center gap-1"
                role="group"
                aria-label="Filter log entries by decision"
              >
                {(
                  ["ALL", "REVOKED", "LOCKED", "CERTIFIED", "ALLOW", "DENY"] as const
                ).map((dec) => (
                  <button
                    key={dec}
                    type="button"
                    aria-pressed={decisionFilter === dec}
                    onClick={() => setDecisionFilter(dec)}
                    className="cursor-pointer rounded-[4px] border px-2 py-0.5 font-mono text-[10px] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)]"
                    style={
                      decisionFilter === dec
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
                    {dec}
                  </button>
                ))}
              </div>
            </div>

            {/* Geist Mono Filterable Event Table */}
            <div className="overflow-x-auto rounded-xl border border-[var(--hairline)] bg-[var(--surface-recessed)]">
              <table className="w-full min-w-[540px] border-collapse text-left font-mono text-[10.5px]">
                <thead>
                  <tr className="border-b border-[var(--hairline)] bg-[var(--surface-birch)] text-[9.5px] uppercase tracking-[0.05em] text-[var(--ink-secondary)]">
                    <th className="px-2.5 py-2 font-bold">Timestamp</th>
                    <th className="px-2.5 py-2 font-bold">Run ID</th>
                    <th className="px-2.5 py-2 font-bold">Principal</th>
                    <th className="px-2.5 py-2 font-bold">Action / Scope</th>
                    <th className="px-2.5 py-2 font-bold">Human Approver</th>
                    <th className="px-2.5 py-2 font-bold">Decision</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredLogs.length === 0 ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="px-3 py-6 text-center text-xs text-[var(--ink-secondary)]"
                      >
                        No immutable log events match your current filter.
                      </td>
                    </tr>
                  ) : (
                    filteredLogs.map((row) => (
                      <tr
                        key={row.id}
                        className="border-b border-[var(--hairline)] last:border-b-0 hover:bg-[var(--surface)]"
                      >
                        <td className="whitespace-nowrap px-2.5 py-2 tabular-nums text-[var(--ink-secondary)]">
                          {formatShortTime(row.timestamp)}
                        </td>
                        <td className="whitespace-nowrap px-2.5 py-2 font-semibold tabular-nums text-[var(--ink)]">
                          {row.runId}
                        </td>
                        <td className="max-w-[125px] truncate px-2.5 py-2 font-semibold text-[var(--ink)]" title={row.principal}>
                          {row.principal}
                        </td>
                        <td className="max-w-[175px] truncate px-2.5 py-2 text-[var(--ink-secondary)]" title={row.actionScope}>
                          {row.actionScope}
                        </td>
                        <td className="max-w-[130px] truncate px-2.5 py-2 text-[var(--ink-secondary)]" title={row.humanApprover}>
                          {row.humanApprover}
                        </td>
                        <td className="whitespace-nowrap px-2.5 py-2">
                          <span
                            className="inline-block rounded-[4px] border px-1.5 py-0.5 text-[9.5px] font-bold uppercase"
                            style={decisionBadgeStyle(row.decision)}
                          >
                            {row.decision}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 4: GOVERNANCE WORKFLOWS & RBAC */}
        {activeTab === "governance" && (
          <div
            id="admin-panel-governance"
            role="tabpanel"
            aria-labelledby="admin-tab-governance"
            className="space-y-4"
          >
            {/* Active Console Role (RBAC Enforcer) */}
            <div className="nordic-subcard space-y-3 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="arch-eyebrow block !text-[10px]">
                    ACTIVE CONSOLE ROLE (LIVE RBAC ENFORCEMENT)
                  </span>
                  <div className="mt-0.5 font-heading text-sm font-bold text-[var(--ink)]">
                    Switch Persona to Verify Least-Privilege Console Guardrails
                  </div>
                </div>
                <ShieldCheck
                  className="h-4 w-4 shrink-0 text-[var(--ink-secondary)]"
                  aria-hidden="true"
                />
              </div>

              <div
                className="grid grid-cols-1 gap-2"
                role="radiogroup"
                aria-label="Active Console Role"
              >
                {(
                  [
                    "iam-admin",
                    "external-auditor",
                    "exec-sponsor",
                  ] as ConsoleRole[]
                ).map((roleId) => {
                  const r = getRolePermissions(roleId);
                  const selected = role === roleId;
                  return (
                    <button
                      key={roleId}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => onChangeRole(roleId)}
                      className="flex cursor-pointer flex-col gap-1 rounded-xl border p-3 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)]"
                      style={
                        selected
                          ? {
                              backgroundColor: "var(--tile-selected-bg)",
                              borderColor: "var(--tile-selected-border)",
                              boxShadow: "var(--tile-selected-shadow)",
                            }
                          : {
                              backgroundColor: "var(--surface)",
                              borderColor: "var(--hairline)",
                            }
                      }
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-heading text-xs font-bold text-[var(--ink)] sm:text-sm">
                          {r.label}
                        </span>
                        <span className="font-mono text-[10px] font-semibold text-[var(--ink-secondary)]">
                          {r.approverIdentity}
                        </span>
                      </div>
                      <p className="font-ui text-xs leading-relaxed text-[var(--ink-secondary)]">
                        {r.description}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Orphaned Owner Escalation Rule Toggle */}
            <div className="nordic-subcard flex items-center justify-between gap-4 p-4">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-heading text-sm font-bold text-[var(--ink)]">
                    Orphaned Owner Escalation Rule
                  </span>
                  <span
                    className="rounded-[4px] border px-1.5 py-0.5 font-mono text-[9.5px] font-bold uppercase"
                    style={
                      policy.orphanOwnerEscalation
                        ? {
                            backgroundColor: "var(--signal-green-bg)",
                            borderColor: "var(--signal-green-border)",
                            color: "var(--signal-green)",
                          }
                        : {
                            backgroundColor: "var(--signal-amber-bg)",
                            borderColor: "var(--signal-amber-border)",
                            color: "var(--signal-amber-text)",
                          }
                    }
                  >
                    {policy.orphanOwnerEscalation ? "ACTIVE" : "PAUSED"}
                  </span>
                </div>
                <p className="mt-0.5 font-ui text-xs text-[var(--ink-secondary)]">
                  Auto-route principals with <code className="font-mono">owner_team: null</code> to ServiceNow IAM escalation queue after 14 days and freeze standing write scopes.
                </p>
              </div>
              <button
                type="button"
                role="switch"
                disabled={!perms.canEditPolicies}
                aria-checked={policy.orphanOwnerEscalation}
                aria-label="Orphaned Owner Escalation Rule"
                onClick={() =>
                  onUpdatePolicy(
                    { orphanOwnerEscalation: !policy.orphanOwnerEscalation },
                    `Orphaned Owner Escalation → ${!policy.orphanOwnerEscalation ? "ACTIVE" : "PAUSED"}`
                  )
                }
                className="admin-toggle-switch shrink-0 cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
                data-checked={policy.orphanOwnerEscalation ? "true" : "false"}
              >
                <span className="admin-toggle-knob" />
              </button>
            </div>

            {/* Quarterly Access Certification Mini-Queue */}
            <div className="nordic-subcard space-y-3 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="arch-eyebrow block !text-[10px]">
                    QUARTERLY ACCESS CERTIFICATION MINI-QUEUE (Q4)
                  </span>
                  <div className="mt-0.5 font-heading text-sm font-bold text-[var(--ink)]">
                    Attest or Revoke Standing Enterprise NHI Entitlements
                  </div>
                </div>
                <span className="font-mono text-[10.5px] font-semibold tabular-nums text-[var(--ink-secondary)]">
                  {certQueue.filter((i) => i.status === "Pending").length} Pending
                </span>
              </div>

              <div className="space-y-2">
                {certQueue.map((item) => (
                  <div
                    key={item.id}
                    className="flex flex-col justify-between gap-2.5 rounded-xl border border-[var(--hairline)] bg-[var(--surface)] p-3 sm:flex-row sm:items-center"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold text-[var(--ink)]">
                          {item.principal}
                        </span>
                        <span className="rounded-[4px] border border-[var(--hairline)] bg-[var(--surface-birch)] px-1.5 py-0.5 font-mono text-[9.5px] font-semibold tabular-nums text-[var(--ink-secondary)]">
                          Risk {item.riskScore}
                        </span>
                        <span
                          className="rounded-full border px-2 py-0.5 font-mono text-[9.5px] font-bold uppercase"
                          style={
                            item.status === "Certified"
                              ? {
                                  backgroundColor: "var(--signal-green-bg)",
                                  borderColor: "var(--signal-green-border)",
                                  color: "var(--signal-green)",
                                }
                              : item.status === "Revoked"
                                ? {
                                    backgroundColor: "var(--signal-red-bg)",
                                    borderColor: "var(--signal-red-border)",
                                    color: "var(--signal-red-text)",
                                  }
                                : {
                                    backgroundColor: "var(--signal-amber-bg)",
                                    borderColor: "var(--signal-amber-border)",
                                    color: "var(--signal-amber-text)",
                                  }
                          }
                        >
                          {item.status}
                        </span>
                      </div>
                      <div className="mt-0.5 font-ui text-xs text-[var(--ink-secondary)]">
                        {item.workloadName} · Owner: {item.owner}
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5">
                      <button
                        type="button"
                        disabled={!perms.canCertifyQueue || item.status === "Certified"}
                        onClick={() => onDecideCert(item.id, "Certified")}
                        title={
                          perms.canCertifyQueue
                            ? `Certify ${item.principal}`
                            : "Locked in External Auditor (Read-Only) role"
                        }
                        className="min-h-[32px] cursor-pointer rounded-full border px-3 py-1 font-mono text-[10px] font-bold uppercase transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)] disabled:cursor-not-allowed disabled:opacity-45"
                        style={{
                          backgroundColor: "var(--signal-green-bg)",
                          borderColor: "var(--signal-green-border)",
                          color: "var(--signal-green)",
                        }}
                      >
                        Certify
                      </button>
                      <button
                        type="button"
                        disabled={!perms.canCertifyQueue || item.status === "Revoked"}
                        onClick={() => onDecideCert(item.id, "Revoked")}
                        title={
                          perms.canCertifyQueue
                            ? `Revoke ${item.principal}`
                            : "Locked in External Auditor (Read-Only) role"
                        }
                        className="min-h-[32px] cursor-pointer rounded-full border px-3 py-1 font-mono text-[10px] font-bold uppercase transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)] disabled:cursor-not-allowed disabled:opacity-45"
                        style={{
                          backgroundColor: "var(--signal-red-bg)",
                          borderColor: "var(--signal-red-border)",
                          color: "var(--signal-red-text)",
                        }}
                      >
                        Revoke
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {!perms.canCertifyQueue && (
                <div className="flex items-center gap-1.5 font-mono text-[10px] text-[var(--signal-amber-text)]">
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>
                    Certify / Revoke buttons are disabled under External Auditor (Read-Only) RBAC.
                  </span>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--hairline)] bg-[var(--surface-birch)] px-5 py-3 font-mono text-[10px] text-[var(--ink-secondary)]">
        <span>
          ROLE: <strong className="text-[var(--ink)]">{perms.label}</strong>
        </span>
        <span>ESC TO CLOSE · WCAG 2.1 AA</span>
      </div>
    </>
  );

  if (tourShowcaseMode && open) {
    return (
      <aside
        data-tour-target="tour-admin-console"
        role="region"
        aria-labelledby="admin-console-title"
        className="admin-console-tour-panel"
      >
        {drawerBody}
      </aside>
    );
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="admin-console-title"
      className="admin-console-dialog"
    >
      {drawerBody}
    </dialog>
  );
});
