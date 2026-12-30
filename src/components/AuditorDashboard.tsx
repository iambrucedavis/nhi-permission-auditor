"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  ShieldCheck,
  ShieldAlert,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  MinusCircle,
  Play,
  Loader2,
  FileCode2,
  RotateCcw,
  Sparkles,
  FlaskConical,
  Download,
  Lock,
  Bot,
  Cloud,
  Server,
  Braces,
  ArrowRight,
  Info,
} from "lucide-react";
import {
  MOCK_IDENTITIES,
  CUSTOM_IDENTITY_TEMPLATE,
  type MockIdentity,
} from "@/data/mock-identities";
import type {
  AuditApiResponse,
  ControlStatus,
  FindingSeverity,
} from "@/lib/audit-schema";
import { CopyButton } from "@/components/CopyButton";
import { RiskGauge } from "@/components/RiskGauge";

type SelectionId = string; // mock identity id or "custom"
type AuditTab = "warnings" | "frameworks" | "remediation";
type FrameworkFilter = "ALL" | "OWASP LLM Top 10" | "NIST AI RMF";

interface AuditorDashboardProps {
  initialLiveConfigured: boolean;
  initialModel: string;
}

const CUSTOM_ID = "custom";

function formatJson(value: unknown): string {
  return JSON.stringify(value, null, 2);
}

function validateJson(raw: string): { valid: boolean; error: string | null } {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { valid: false, error: "Paste a JSON manifest before running the audit." };
  }
  try {
    const parsed = JSON.parse(trimmed);
    if (
      parsed === null ||
      (typeof parsed !== "object" && !Array.isArray(parsed))
    ) {
      return {
        valid: false,
        error: "Top-level value must be a JSON object or array.",
      };
    }
    return { valid: true, error: null };
  } catch (err) {
    return {
      valid: false,
      error: err instanceof Error ? err.message : "Invalid JSON syntax.",
    };
  }
}

function providerIcon(provider: MockIdentity["provider"]) {
  switch (provider) {
    case "Entra ID":
      return <Lock className="h-4 w-4 text-sky-300" aria-hidden="true" />;
    case "GCP IAM":
      return <Cloud className="h-4 w-4 text-emerald-300" aria-hidden="true" />;
    case "MCP Manifest":
      return <Server className="h-4 w-4 text-amber-300" aria-hidden="true" />;
  }
}

const SEVERITY_BADGE: Record<FindingSeverity, string> = {
  Critical: "border-rose-400/35 bg-rose-400/12 text-rose-300",
  High: "border-amber-400/35 bg-amber-400/12 text-amber-300",
  Medium: "border-sky-400/35 bg-sky-400/12 text-sky-300",
  Low: "border-emerald-400/35 bg-emerald-400/12 text-emerald-300",
};

const CONTROL_STATUS_META: Record<
  ControlStatus,
  { badge: string; icon: React.ReactNode }
> = {
  Pass: {
    badge: "border-emerald-400/30 bg-emerald-400/10 text-emerald-300",
    icon: <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />,
  },
  Partial: {
    badge: "border-amber-400/30 bg-amber-400/10 text-amber-300",
    icon: <MinusCircle className="h-3.5 w-3.5" aria-hidden="true" />,
  },
  Gap: {
    badge: "border-rose-400/30 bg-rose-400/10 text-rose-300",
    icon: <XCircle className="h-3.5 w-3.5" aria-hidden="true" />,
  },
};

const TABS: { id: AuditTab; label: string }[] = [
  { id: "warnings", label: "Toxic Warnings" },
  { id: "frameworks", label: "Framework Mappings" },
  { id: "remediation", label: "Remediation" },
];

export function AuditorDashboard({
  initialLiveConfigured,
  initialModel,
}: AuditorDashboardProps) {
  const defaultIdentity = MOCK_IDENTITIES[0];

  const [selectedId, setSelectedId] = useState<SelectionId>(defaultIdentity.id);
  const [manifestText, setManifestText] = useState<string>(() =>
    formatJson(defaultIdentity.manifest)
  );
  const [liveConfigured, setLiveConfigured] = useState<boolean>(
    initialLiveConfigured
  );
  const [modelName, setModelName] = useState<string>(initialModel);
  const [forceDemo, setForceDemo] = useState<boolean>(!initialLiveConfigured);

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
        // Ignore silent status check errors; Demo Mode remains available
      });
    return () => {
      active = false;
    };
  }, []);
  const [isAuditing, setIsAuditing] = useState<boolean>(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [auditResponse, setAuditResponse] = useState<AuditApiResponse | null>(
    null
  );
  const [auditedManifestHash, setAuditedManifestHash] = useState<string>("");
  const [activeTab, setActiveTab] = useState<AuditTab>("warnings");
  const [frameworkFilter, setFrameworkFilter] =
    useState<FrameworkFilter>("ALL");

  const tabRefs = useRef<Partial<Record<AuditTab, HTMLButtonElement | null>>>({});

  const selectedIdentity = useMemo(
    () => MOCK_IDENTITIES.find((item) => item.id === selectedId) ?? null,
    [selectedId]
  );

  const jsonCheck = useMemo(() => validateJson(manifestText), [manifestText]);

  const currentHash = `${selectedId}::${manifestText.trim()}`;
  const isResultStale =
    auditResponse !== null && auditedManifestHash !== currentHash;

  const filteredMappings = useMemo(() => {
    if (!auditResponse) return [];
    if (frameworkFilter === "ALL") return auditResponse.result.controlMappings;
    return auditResponse.result.controlMappings.filter(
      (m) => m.framework === frameworkFilter
    );
  }, [auditResponse, frameworkFilter]);

  function handleSelectIdentity(id: SelectionId) {
    setSelectedId(id);
    setApiError(null);
    if (id === CUSTOM_ID) {
      setManifestText(formatJson(CUSTOM_IDENTITY_TEMPLATE));
      return;
    }
    const found = MOCK_IDENTITIES.find((item) => item.id === id);
    if (found) {
      setManifestText(formatJson(found.manifest));
    }
  }

  function handleFormatJson() {
    if (!jsonCheck.valid) return;
    setManifestText(formatJson(JSON.parse(manifestText)));
  }

  function handleResetManifest() {
    setApiError(null);
    if (selectedIdentity) {
      setManifestText(formatJson(selectedIdentity.manifest));
    } else {
      setManifestText(formatJson(CUSTOM_IDENTITY_TEMPLATE));
    }
  }

  async function runAudit() {
    if (!jsonCheck.valid || isAuditing) return;
    setIsAuditing(true);
    setApiError(null);

    const requestIdentityId =
      selectedIdentity &&
      manifestText.trim() === formatJson(selectedIdentity.manifest).trim()
        ? selectedIdentity.id
        : undefined;

    const requestIdentityName = selectedIdentity
      ? selectedIdentity.name
      : "Custom JSON Manifest";

    try {
      const response = await fetch("/api/audit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          manifest: manifestText,
          identityId: requestIdentityId,
          identityName: requestIdentityName,
          forceDemo,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        setApiError(data?.error || "Audit request failed. Please try again.");
        return;
      }

      setAuditResponse(data as AuditApiResponse);
      setAuditedManifestHash(currentHash);
      setActiveTab("warnings");
      setFrameworkFilter("ALL");
    } catch {
      setApiError("Could not reach /api/audit. Check that the server is running.");
    } finally {
      setIsAuditing(false);
    }
  }

  function handleDownloadRemediation() {
    if (!auditResponse) return;
    const { snippet, fileExtension } = auditResponse.result.remediation;
    const slug = (selectedIdentity?.id || "custom-identity").replace(
      /[^a-z0-9-_]/gi,
      "-"
    );
    const filename = `${slug}-remediation.${fileExtension}`;
    const blob = new Blob([snippet], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  function handleTabKeyDown(
    event: React.KeyboardEvent<HTMLButtonElement>,
    index: number
  ) {
    let nextIndex: number | null = null;
    if (event.key === "ArrowRight") nextIndex = (index + 1) % TABS.length;
    if (event.key === "ArrowLeft")
      nextIndex = (index - 1 + TABS.length) % TABS.length;
    if (event.key === "Home") nextIndex = 0;
    if (event.key === "End") nextIndex = TABS.length - 1;

    if (nextIndex !== null) {
      event.preventDefault();
      const targetTab = TABS[nextIndex].id;
      setActiveTab(targetTab);
      tabRefs.current[targetTab]?.focus();
    }
  }

  const gapCount =
    auditResponse?.result.controlMappings.filter((m) => m.status === "Gap")
      .length ?? 0;

  return (
    <div className="flex min-h-full flex-col">
      {/* Top Header */}
      <header className="sticky top-0 z-20 border-b border-line bg-canvas/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-accent/30 bg-accent/10 text-accent">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h1 className="text-base font-semibold tracking-tight text-ink sm:text-lg">
                NHI &amp; AI Agent Permission Auditor
              </h1>
              <p className="text-xs text-ink-secondary sm:text-[13px]">
                Least-privilege review for Service Principals, RAG accounts, and MCP manifests
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {liveConfigured ? (
              <div
                className="inline-flex rounded-lg border border-line bg-surface p-0.5"
                role="group"
                aria-label="Audit engine mode"
              >
                <button
                  type="button"
                  onClick={() => setForceDemo(false)}
                  className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                    !forceDemo
                      ? "bg-accent/15 text-accent"
                      : "text-ink-secondary hover:text-ink"
                  }`}
                >
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  Live Gemini
                </button>
                <button
                  type="button"
                  onClick={() => setForceDemo(true)}
                  className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                    forceDemo
                      ? "bg-amber-400/15 text-amber-300"
                      : "text-ink-secondary hover:text-ink"
                  }`}
                >
                  <FlaskConical className="h-3.5 w-3.5" aria-hidden="true" />
                  Demo Mode
                </button>
              </div>
            ) : (
              <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/30 bg-amber-400/10 px-3 py-1 text-xs font-medium text-amber-200">
                <FlaskConical className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Demo Mode Active</span>
                <span className="hidden text-amber-200/75 sm:inline">
                  · No API key set
                </span>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Main Workspace */}
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
          {/* Left Panel: Selector + JSON Input */}
          <section
            className="flex flex-col gap-4 lg:col-span-5"
            aria-label="Identity selection and manifest input"
          >
            <div className="rounded-xl border border-line bg-surface p-4 sm:p-5">
              <div className="mb-3 flex items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-ink">
                  1. Choose an identity manifest
                </h2>
                <span className="text-xs text-ink-muted">
                  3 samples + custom
                </span>
              </div>

              <div className="grid grid-cols-1 gap-2.5">
                {MOCK_IDENTITIES.map((identity) => {
                  const active = selectedId === identity.id;
                  return (
                    <button
                      key={identity.id}
                      type="button"
                      onClick={() => handleSelectIdentity(identity.id)}
                      aria-pressed={active}
                      className={`group w-full rounded-lg border p-3 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                        active
                          ? "border-accent/60 bg-accent/8"
                          : "border-line bg-surface-elevated/60 hover:border-line-strong hover:bg-surface-elevated"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2">
                          {providerIcon(identity.provider)}
                          <span className="text-sm font-medium text-ink">
                            {identity.name}
                          </span>
                        </div>
                        <span className="shrink-0 rounded border border-line-strong bg-code px-1.5 py-0.5 font-mono text-[11px] text-ink-secondary">
                          {identity.provider}
                        </span>
                      </div>
                      <p className="mt-1.5 text-xs leading-relaxed text-ink-secondary">
                        {identity.description}
                      </p>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {identity.highlights.map((tag) => (
                          <span
                            key={tag}
                            className="rounded bg-canvas/80 px-1.5 py-0.5 font-mono text-[11px] text-ink-muted border border-line"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    </button>
                  );
                })}

                <button
                  type="button"
                  onClick={() => handleSelectIdentity(CUSTOM_ID)}
                  aria-pressed={selectedId === CUSTOM_ID}
                  className={`w-full rounded-lg border border-dashed p-3 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                    selectedId === CUSTOM_ID
                      ? "border-accent/70 bg-accent/8"
                      : "border-line-strong bg-code/50 hover:border-ink-muted"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Braces
                        className="h-4 w-4 text-accent"
                        aria-hidden="true"
                      />
                      <span className="text-sm font-medium text-ink">
                        Paste Custom JSON Manifest
                      </span>
                    </div>
                    <span className="font-mono text-[11px] text-ink-muted">
                      Editable
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-ink-secondary">
                    Test any Entra ID, AWS/GCP IAM, or MCP tool configuration JSON.
                  </p>
                </button>
              </div>
            </div>

            {/* Manifest JSON Editor */}
            <div className="rounded-xl border border-line bg-surface p-4 sm:p-5">
              <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                <label
                  htmlFor="manifest-editor"
                  className="flex items-center gap-2 text-sm font-semibold text-ink"
                >
                  <FileCode2
                    className="h-4 w-4 text-ink-secondary"
                    aria-hidden="true"
                  />
                  2. Inspect or edit manifest JSON
                </label>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleFormatJson}
                    disabled={!jsonCheck.valid}
                    className="rounded-md border border-line-strong bg-surface-elevated px-2 py-1 text-xs font-medium text-ink-secondary transition-colors hover:border-accent/40 hover:text-ink disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                  >
                    Format
                  </button>
                  <button
                    type="button"
                    onClick={handleResetManifest}
                    className="inline-flex items-center gap-1 rounded-md border border-line-strong bg-surface-elevated px-2 py-1 text-xs font-medium text-ink-secondary transition-colors hover:border-accent/40 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                  >
                    <RotateCcw className="h-3 w-3" aria-hidden="true" />
                    Reset
                  </button>
                </div>
              </div>

              <textarea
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
                rows={15}
                aria-invalid={!jsonCheck.valid}
                aria-describedby="manifest-status"
                className={`w-full resize-y rounded-lg border bg-code p-3.5 font-mono text-xs leading-5 text-ink placeholder:text-ink-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                  jsonCheck.valid
                    ? "border-line"
                    : "border-rose-400/60"
                }`}
              />

              <div
                id="manifest-status"
                className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs"
              >
                {jsonCheck.valid ? (
                  <span className="inline-flex items-center gap-1.5 text-emerald-300">
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Valid JSON
                  </span>
                ) : (
                  <span className="inline-flex items-start gap-1.5 text-rose-300">
                    <AlertTriangle
                      className="mt-0.5 h-3.5 w-3.5 shrink-0"
                      aria-hidden="true"
                    />
                    <span>{jsonCheck.error}</span>
                  </span>
                )}
                <span className="text-ink-muted">
                  Tip: Ctrl/Cmd + Enter to run
                </span>
              </div>

              {apiError && (
                <div
                  role="alert"
                  className="mt-3 flex items-start gap-2 rounded-lg border border-rose-400/35 bg-rose-400/10 p-3 text-xs text-rose-200"
                >
                  <AlertTriangle
                    className="mt-0.5 h-4 w-4 shrink-0 text-rose-300"
                    aria-hidden="true"
                  />
                  <span>{apiError}</span>
                </div>
              )}

              <button
                type="button"
                onClick={runAudit}
                disabled={!jsonCheck.valid || isAuditing}
                className="mt-4 flex w-full items-center justify-center gap-2 rounded-lg bg-accent px-4 py-2.5 text-sm font-semibold text-[#04201c] transition-colors hover:bg-teal-300 disabled:cursor-not-allowed disabled:opacity-45 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              >
                {isAuditing ? (
                  <>
                    <Loader2
                      className="h-4 w-4 animate-spin"
                      aria-hidden="true"
                    />
                    <span>Evaluating Least-Privilege Policy...</span>
                  </>
                ) : (
                  <>
                    <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                    <span>Run Permission Audit</span>
                  </>
                )}
              </button>

              <p className="mt-2.5 text-center text-[11px] text-ink-muted">
                {forceDemo
                  ? "Using deterministic Demo Mode rules (no external API call)."
                  : `Using live Gemini structured output (${modelName}).`}
              </p>
            </div>
          </section>

          {/* Right Panel: Results Workspace */}
          <section
            className="flex flex-col gap-4 lg:col-span-7"
            aria-label="Audit results and remediation"
          >
            {isAuditing && (
              <div
                className="rounded-xl border border-line bg-surface p-6"
                aria-busy="true"
                aria-live="polite"
              >
                <div className="flex items-center gap-3 text-sm font-medium text-ink">
                  <Loader2
                    className="h-4 w-4 animate-spin text-accent"
                    aria-hidden="true"
                  />
                  <span>
                    Scanning permissions, toxic combinations, and GRC controls...
                  </span>
                </div>
                <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div className="h-28 animate-pulse rounded-lg bg-surface-elevated" />
                  <div className="h-28 animate-pulse rounded-lg bg-surface-elevated sm:col-span-2" />
                </div>
                <div className="mt-4 h-10 w-64 animate-pulse rounded-lg bg-surface-elevated" />
                <div className="mt-4 space-y-3">
                  <div className="h-20 animate-pulse rounded-lg bg-surface-elevated" />
                  <div className="h-20 animate-pulse rounded-lg bg-surface-elevated" />
                </div>
              </div>
            )}

            {!isAuditing && !auditResponse && (
              <div className="rounded-xl border border-line bg-surface p-6 sm:p-8">
                <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-accent">
                  <Bot className="h-4 w-4" aria-hidden="true" />
                  <span>Ready to audit</span>
                </div>
                <h2 className="mt-2 text-xl font-semibold tracking-tight text-ink">
                  {selectedIdentity
                    ? selectedIdentity.name
                    : "Custom JSON Manifest"}
                </h2>
                <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink-secondary">
                  Run the auditor to score this identity against Least-Privilege
                  principles. You will get exact toxic permission chains,
                  framework mappings, and a copy-ready remediation snippet.
                </p>

                <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {[
                    {
                      title: "Risk Score (1–100)",
                      desc: "Weighted across data access scope, egress paths, credential hygiene, and governance.",
                    },
                    {
                      title: "Toxic Combination Alerts",
                      desc: "Flags risky pairings like Mail.Read + external webhooks or secrets + open URL fetch.",
                    },
                    {
                      title: "OWASP LLM & NIST AI RMF",
                      desc: "Maps findings to OWASP LLM Top 10 (2025) and NIST AI RMF 1.0 controls with Pass/Gap status.",
                    },
                    {
                      title: "Downscoped Remediation",
                      desc: "Generates reviewable PowerShell or hardened JSON ready to copy or download.",
                    },
                  ].map((item) => (
                    <div
                      key={item.title}
                      className="rounded-lg border border-line bg-surface-elevated/60 p-4"
                    >
                      <h3 className="text-sm font-medium text-ink">
                        {item.title}
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-ink-secondary">
                        {item.desc}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-line pt-5">
                  <button
                    type="button"
                    onClick={runAudit}
                    disabled={!jsonCheck.valid}
                    className="inline-flex items-center gap-2 rounded-lg border border-accent/40 bg-accent/12 px-4 py-2 text-sm font-medium text-accent transition-colors hover:bg-accent/20 disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                  >
                    <span>
                      Audit {selectedIdentity?.provider || "Custom JSON"}
                    </span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <span className="text-xs text-ink-muted">
                    {liveConfigured
                      ? "Switch between Live Gemini and Demo Mode in the header."
                      : "Set GOOGLE_GENERATIVE_AI_API_KEY in .env.local to enable live Gemini audits."}
                  </span>
                </div>
              </div>
            )}

            {!isAuditing && auditResponse && (
              <>
                {/* Provenance / Fallback / Stale Banner */}
                <div
                  className={`flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3.5 py-2.5 text-xs ${
                    auditResponse.fallbackFromLiveError
                      ? "border-amber-400/40 bg-amber-400/12 text-amber-200"
                      : auditResponse.mode === "live"
                        ? "border-emerald-400/30 bg-emerald-400/10 text-emerald-200"
                        : "border-line-strong bg-surface text-ink-secondary"
                  }`}
                >
                  <div className="flex items-center gap-2">
                    {auditResponse.mode === "live" ? (
                      <Sparkles
                        className="h-3.5 w-3.5 shrink-0 text-emerald-300"
                        aria-hidden="true"
                      />
                    ) : (
                      <FlaskConical
                        className="h-3.5 w-3.5 shrink-0 text-amber-300"
                        aria-hidden="true"
                      />
                    )}
                    <span>
                      <strong className="font-semibold text-ink">
                        {auditResponse.mode === "live"
                          ? "Live Gemini Audit"
                          : "Demo Mode Audit"}
                      </strong>{" "}
                      <span className="font-mono text-[11px] opacity-85">
                        ({auditResponse.model})
                      </span>
                      {auditResponse.notice ? ` — ${auditResponse.notice}` : ""}
                    </span>
                  </div>
                  {isResultStale && (
                    <span className="rounded border border-amber-400/40 bg-amber-400/15 px-2 py-0.5 font-medium text-amber-200">
                      Manifest changed — re-run
                    </span>
                  )}
                </div>

                {/* Executive Summary Card */}
                <div className="rounded-xl border border-line bg-surface p-5">
                  <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
                    <RiskGauge
                      score={auditResponse.result.riskScore}
                      level={auditResponse.result.riskLevel}
                    />
                    <div className="flex-1 space-y-2.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-md border border-line-strong bg-surface-elevated px-2 py-0.5 text-xs font-medium text-ink">
                          Verdict: {auditResponse.result.leastPrivilegeVerdict}
                        </span>
                        <span className="text-xs text-ink-muted">
                          {auditResponse.result.toxicWarnings.length} warnings ·{" "}
                          {gapCount} control gap{gapCount === 1 ? "" : "s"}
                        </span>
                      </div>
                      <p className="text-sm leading-relaxed text-ink">
                        {auditResponse.result.identitySummary}
                      </p>
                      <div className="rounded-lg border border-line bg-code p-3 text-xs leading-relaxed text-ink-secondary">
                        <span className="font-semibold text-ink">
                          Blast radius:{" "}
                        </span>
                        {auditResponse.result.blastRadiusSummary}
                      </div>
                    </div>
                  </div>

                  {/* Score Breakdown Bars */}
                  <div className="mt-5 grid grid-cols-1 gap-3 border-t border-line pt-4 sm:grid-cols-2">
                    {auditResponse.result.scoreBreakdown.map((dim) => {
                      const pct = Math.round((dim.score / dim.maxScore) * 100);
                      const barColor =
                        pct >= 76
                          ? "bg-rose-400"
                          : pct >= 52
                            ? "bg-amber-400"
                            : pct >= 28
                              ? "bg-sky-400"
                              : "bg-emerald-400";
                      return (
                        <div
                          key={dim.dimension}
                          className="rounded-lg border border-line bg-surface-elevated/50 p-3"
                        >
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="font-medium text-ink">
                              {dim.dimension}
                            </span>
                            <span className="font-mono tabular-nums text-ink-secondary">
                              {dim.score}/{dim.maxScore}
                            </span>
                          </div>
                          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-line">
                            <div
                              className={`h-full rounded-full transition-all duration-500 ${barColor}`}
                              style={{ width: `${Math.min(100, pct)}%` }}
                            />
                          </div>
                          <p className="mt-1.5 text-[11px] leading-snug text-ink-muted">
                            {dim.rationale}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Tabbed Detail Workspace */}
                <div className="rounded-xl border border-line bg-surface">
                  <div
                    role="tablist"
                    aria-label="Audit finding categories"
                    className="flex overflow-x-auto border-b border-line px-2"
                  >
                    {TABS.map((tab, idx) => {
                      const selected = activeTab === tab.id;
                      const badgeCount =
                        tab.id === "warnings"
                          ? auditResponse.result.toxicWarnings.length
                          : tab.id === "frameworks"
                            ? auditResponse.result.controlMappings.length
                            : null;
                      return (
                        <button
                          key={tab.id}
                          ref={(el) => {
                            tabRefs.current[tab.id] = el;
                          }}
                          type="button"
                          role="tab"
                          id={`tab-${tab.id}`}
                          aria-selected={selected}
                          tabIndex={selected ? 0 : -1}
                          onClick={() => setActiveTab(tab.id)}
                          onKeyDown={(e) => handleTabKeyDown(e, idx)}
                          className={`audit-tab flex shrink-0 items-center gap-2 px-4 py-3 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent ${
                            selected
                              ? "text-ink"
                              : "text-ink-muted hover:text-ink-secondary"
                          }`}
                        >
                          <span>{tab.label}</span>
                          {badgeCount !== null && (
                            <span
                              className={`rounded-full px-1.5 py-0.5 font-mono text-[11px] tabular-nums ${
                                selected
                                  ? "bg-accent/15 text-accent"
                                  : "bg-surface-elevated text-ink-muted"
                              }`}
                            >
                              {badgeCount}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {/* Panel 1: Toxic Warnings */}
                  <div
                    role="tabpanel"
                    aria-labelledby="tab-warnings"
                    hidden={activeTab !== "warnings"}
                  >
                    <div className="space-y-3 p-4 sm:p-5">
                      {auditResponse.result.toxicWarnings.map((warning) => (
                        <article
                          key={warning.id}
                          className="rounded-lg border border-line bg-surface-elevated/60 p-4"
                        >
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div className="flex items-start gap-2.5">
                              <ShieldAlert
                                className={`mt-0.5 h-4 w-4 shrink-0 ${
                                  warning.severity === "Critical"
                                    ? "text-rose-300"
                                    : warning.severity === "High"
                                      ? "text-amber-300"
                                      : warning.severity === "Medium"
                                        ? "text-sky-300"
                                        : "text-emerald-300"
                                }`}
                                aria-hidden="true"
                              />
                              <div>
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="font-mono text-[11px] text-ink-muted">
                                    {warning.id}
                                  </span>
                                  <h3 className="text-sm font-semibold text-ink">
                                    {warning.title}
                                  </h3>
                                </div>
                              </div>
                            </div>
                            <span
                              className={`shrink-0 rounded-full border px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide ${
                                SEVERITY_BADGE[warning.severity]
                              }`}
                            >
                              {warning.severity}
                            </span>
                          </div>

                          <div className="mt-3 flex flex-wrap gap-1.5">
                            {warning.permissionsInvolved.map((perm) => (
                              <code
                                key={perm}
                                className="rounded border border-line-strong bg-code px-2 py-0.5 font-mono text-[11px] text-ink"
                              >
                                {perm}
                              </code>
                            ))}
                          </div>

                          <div className="mt-3 space-y-2 text-xs leading-relaxed">
                            <p className="text-ink-secondary">
                              <strong className="font-medium text-ink">
                                Risk scenario:{" "}
                              </strong>
                              {warning.attackScenario}
                            </p>
                            <p className="text-emerald-200/90">
                              <strong className="font-medium text-emerald-300">
                                Fix:{" "}
                              </strong>
                              {warning.recommendation}
                            </p>
                          </div>
                        </article>
                      ))}
                    </div>
                  </div>

                  {/* Panel 2: Framework Mappings */}
                  <div
                    role="tabpanel"
                    aria-labelledby="tab-frameworks"
                    hidden={activeTab !== "frameworks"}
                  >
                    <div className="p-4 sm:p-5">
                      <div className="mb-4 flex flex-wrap items-center gap-2">
                        {(
                          [
                            "ALL",
                            "OWASP LLM Top 10",
                            "NIST AI RMF",
                          ] as FrameworkFilter[]
                        ).map((filter) => (
                          <button
                            key={filter}
                            type="button"
                            onClick={() => setFrameworkFilter(filter)}
                            aria-pressed={frameworkFilter === filter}
                            className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                              frameworkFilter === filter
                                ? "border-accent/50 bg-accent/15 text-accent"
                                : "border-line-strong bg-surface-elevated text-ink-secondary hover:text-ink"
                            }`}
                          >
                            {filter === "ALL" ? "All Frameworks" : filter}
                          </button>
                        ))}
                      </div>

                      <div className="overflow-x-auto rounded-lg border border-line">
                        <table className="w-full min-w-[540px] border-collapse text-left text-xs">
                          <thead className="border-b border-line bg-surface-elevated text-[11px] uppercase tracking-wider text-ink-muted">
                            <tr>
                              <th className="px-3.5 py-2.5 font-medium">
                                Control
                              </th>
                              <th className="px-3.5 py-2.5 font-medium">
                                Framework
                              </th>
                              <th className="px-3.5 py-2.5 font-medium">
                                Status
                              </th>
                              <th className="px-3.5 py-2.5 font-medium">
                                Assessment Rationale
                              </th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-line">
                            {filteredMappings.map((mapping) => {
                              const statusMeta =
                                CONTROL_STATUS_META[mapping.status];
                              return (
                                <tr
                                  key={`${mapping.framework}-${mapping.controlId}`}
                                  className="bg-surface hover:bg-surface-elevated/40"
                                >
                                  <td className="px-3.5 py-3 align-top">
                                    <div className="font-mono font-semibold text-ink">
                                      {mapping.controlId}
                                    </div>
                                    <div className="mt-0.5 text-ink-secondary">
                                      {mapping.controlName}
                                    </div>
                                  </td>
                                  <td className="px-3.5 py-3 align-top whitespace-nowrap text-ink-secondary">
                                    {mapping.framework}
                                  </td>
                                  <td className="px-3.5 py-3 align-top">
                                    <span
                                      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${statusMeta.badge}`}
                                    >
                                      {statusMeta.icon}
                                      {mapping.status}
                                    </span>
                                  </td>
                                  <td className="px-3.5 py-3 align-top leading-relaxed text-ink-secondary">
                                    {mapping.rationale}
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>

                  {/* Panel 3: Remediation */}
                  <div
                    role="tabpanel"
                    aria-labelledby="tab-remediation"
                    hidden={activeTab !== "remediation"}
                  >
                    <div className="space-y-4 p-4 sm:p-5">
                      <p className="text-sm leading-relaxed text-ink">
                        {auditResponse.result.remediation.summary}
                      </p>

                      {/* Removed vs Retained Diff */}
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div className="rounded-lg border border-rose-400/25 bg-rose-400/6 p-3">
                          <h3 className="text-[11px] font-semibold uppercase tracking-wider text-rose-300">
                            Revoked / Restricted
                          </h3>
                          <ul className="mt-2 space-y-1">
                            {auditResponse.result.remediation.removedPermissions.map(
                              (perm) => (
                                <li
                                  key={perm}
                                  className="font-mono text-[11px] text-rose-200/90"
                                >
                                  − {perm}
                                </li>
                              )
                            )}
                          </ul>
                        </div>
                        <div className="rounded-lg border border-emerald-400/25 bg-emerald-400/6 p-3">
                          <h3 className="text-[11px] font-semibold uppercase tracking-wider text-emerald-300">
                            Retained Minimal Scope
                          </h3>
                          <ul className="mt-2 space-y-1">
                            {auditResponse.result.remediation.retainedPermissions.map(
                              (perm) => (
                                <li
                                  key={perm}
                                  className="font-mono text-[11px] text-emerald-200/90"
                                >
                                  + {perm}
                                </li>
                              )
                            )}
                          </ul>
                        </div>
                      </div>

                      {/* Ordered Hardening Steps */}
                      <div className="rounded-lg border border-line bg-surface-elevated/50 p-3.5">
                        <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                          Remediation Steps
                        </h3>
                        <ol className="mt-2 list-decimal space-y-1.5 pl-4 text-xs leading-relaxed text-ink-secondary">
                          {auditResponse.result.remediation.steps.map(
                            (step, i) => (
                              <li key={i}>{step}</li>
                            )
                          )}
                        </ol>
                      </div>

                      {/* Code Snippet Block */}
                      <div className="overflow-hidden rounded-lg border border-line-strong bg-code">
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-surface-elevated px-3.5 py-2">
                          <div className="flex items-center gap-2">
                            <span className="rounded bg-accent/15 px-1.5 py-0.5 font-mono text-[11px] font-medium text-accent">
                              {auditResponse.result.remediation.format}
                            </span>
                            <span className="text-xs font-medium text-ink">
                              {auditResponse.result.remediation.snippetLabel}
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <CopyButton
                              text={auditResponse.result.remediation.snippet}
                              label="Copy Script"
                              ariaLabel={`Copy ${auditResponse.result.remediation.snippetLabel}`}
                            />
                            <button
                              type="button"
                              onClick={handleDownloadRemediation}
                              className="inline-flex min-h-8 items-center gap-1.5 rounded-md border border-line-strong bg-surface px-2.5 py-1.5 text-xs font-medium text-ink transition-colors hover:border-accent/50 hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                            >
                              <Download
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                              <span>
                                .{auditResponse.result.remediation.fileExtension}
                              </span>
                            </button>
                          </div>
                        </div>
                        <pre
                          tabIndex={0}
                          className="max-h-[420px] overflow-auto p-4 font-mono text-xs leading-5 text-slate-200 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent"
                        >
                          <code>{auditResponse.result.remediation.snippet}</code>
                        </pre>
                      </div>

                      <div className="flex items-start gap-2 rounded-lg border border-line bg-surface-elevated/40 p-3 text-xs text-ink-muted">
                        <Info
                          className="mt-0.5 h-3.5 w-3.5 shrink-0"
                          aria-hidden="true"
                        />
                        <span>{auditResponse.result.confidenceNote}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </>
            )}
          </section>
        </div>
      </main>

      <footer className="mt-8 border-t border-line bg-canvas/80">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-4 text-xs text-ink-muted sm:px-6 lg:px-8">
          <span>
            NHI &amp; AI Agent Permission Auditor · Built with Next.js,
            Vercel AI SDK, Gemini &amp; Zod
          </span>
          <span>
            References: OWASP LLM Top 10 (2025) · NIST AI RMF 1.0 · Static
            review only, no manifests stored
          </span>
        </div>
      </footer>
    </div>
  );
}
