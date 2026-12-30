import type {
  AuditResult,
  ControlMapping,
  LeastPrivilegeVerdict,
  RiskLevel,
  ToxicWarning,
} from "./audit-schema";

const BUILTIN_DEMO_RESULTS: Record<string, AuditResult> = {
  "entra-mail-webhook-sp": {
    identitySummary:
      "Tenant-wide Microsoft Entra ID Service Principal with full mailbox read/write/send access, broad file and directory permissions, a 730-day static secret, and an unverified external webhook relay.",
    riskScore: 89,
    riskLevel: "Critical",
    leastPrivilegeVerdict: "Critically Exposed",
    blastRadiusSummary:
      "If compromised or steered via indirect prompt injection inside an incoming email, this identity can read every mailbox and SharePoint file in the tenant, impersonate users via Mail.Send, and exfiltrate messages straight to an external webhook.",
    scoreBreakdown: [
      {
        dimension: "Data Access Scope",
        score: 24,
        maxScore: 25,
        rationale:
          "Grants tenant-wide Mail.Read, Mail.ReadWrite, Files.ReadWrite.All, and Directory.Read.All without mailbox scoping.",
      },
      {
        dimension: "Egress & Exfiltration",
        score: 23,
        maxScore: 25,
        rationale:
          "Forwards mail event payloads to an external webhook without HMAC pinning or an egress allowlist.",
      },
      {
        dimension: "Credential Hygiene",
        score: 21,
        maxScore: 25,
        rationale:
          "Relies on two static client secrets with 730-day lifetimes and no Workload Identity Federation.",
      },
      {
        dimension: "Governance & Monitoring",
        score: 21,
        maxScore: 25,
        rationale:
          "No assigned owner, no Conditional Access for Workload Identities, and MailItemsAccessed alerting is disabled.",
      },
    ],
    toxicWarnings: [
      {
        id: "TW-01",
        title: "Read-All + External Webhook Exfiltration Chain",
        severity: "Critical",
        permissionsInvolved: [
          "Mail.Read",
          "Files.ReadWrite.All",
          "WebhookSubscription (hooks.ext-analytics-relay.io)",
        ],
        attackScenario:
          "An attacker embeds hidden instructions in a support email (indirect prompt injection) or steals a secret, triggering bulk access to executive mail and streaming contents to an unverified external endpoint.",
        recommendation:
          "Remove the external webhook relay or route events through an internal Azure Event Grid / API Gateway with HMAC validation, private egress, and strict mailbox RBAC scoping.",
      },
      {
        id: "TW-02",
        title: "Unscoped Tenant-Wide Mail.ReadWrite and Mail.Send",
        severity: "Critical",
        permissionsInvolved: [
          "Mail.ReadWrite",
          "Mail.Send",
          "exchangeRbacScope.enabled: false",
        ],
        attackScenario:
          "Compromise enables Business Email Compromise (BEC) at tenant scale: sending phishing emails from any employee mailbox and deleting replies to hide evidence.",
        recommendation:
          "Revoke Mail.ReadWrite and Mail.Send immediately. Scope Mail.Read strictly to the Customer Success shared mailbox using Exchange Online RBAC for Applications.",
      },
      {
        id: "TW-03",
        title: "Over-Broad Directory and SharePoint Discovery",
        severity: "High",
        permissionsInvolved: [
          "Directory.Read.All",
          "User.Read.All",
          "Files.ReadWrite.All",
        ],
        attackScenario:
          "Gives an email-triage agent full visibility into org charts, groups, and writable files across OneDrive and SharePoint, far beyond summarizing support tickets.",
        recommendation:
          "Remove Directory.Read.All, User.Read.All, and Files.ReadWrite.All. Grant Sites.Selected only if specific attachment storage is truly required.",
      },
      {
        id: "TW-04",
        title: "Long-Lived Static Secrets With No Owner or Review",
        severity: "High",
        permissionsInvolved: [
          "secretLifetimeDays: 730",
          "workloadIdentityFederation: false",
          "owner: null",
        ],
        attackScenario:
          "Two static secrets valid for two years with no owner accountability increase secret sprawl risk and delay revocation during an incident.",
        recommendation:
          "Migrate to Workload Identity Federation (OIDC) or managed identity, assign a named technical owner, and apply Conditional Access for Workload Identities.",
      },
    ],
    controlMappings: [
      {
        framework: "OWASP LLM Top 10",
        controlId: "LLM06:2025",
        controlName: "Excessive Agency",
        status: "Gap",
        rationale:
          "Agent holds Mail.ReadWrite, Mail.Send, and Files.ReadWrite.All when its stated purpose is read-only triage summaries.",
      },
      {
        framework: "OWASP LLM Top 10",
        controlId: "LLM02:2025",
        controlName: "Sensitive Information Disclosure",
        status: "Gap",
        rationale:
          "Tenant-wide mail and file access paired with an external webhook risks leaking confidential emails, PII, and credentials.",
      },
      {
        framework: "OWASP LLM Top 10",
        controlId: "LLM01:2025",
        controlName: "Prompt Injection",
        status: "Gap",
        rationale:
          "Processing untrusted inbound emails with high-privilege write/send tools creates a severe indirect prompt injection blast radius.",
      },
      {
        framework: "NIST AI RMF",
        controlId: "MANAGE 2.2",
        controlName: "Sustain Least-Privilege Constraints",
        status: "Gap",
        rationale:
          "No Exchange RBAC application scope or Conditional Access policy restricts the service principal to approved mailboxes.",
      },
      {
        framework: "NIST AI RMF",
        controlId: "GOVERN 1.7",
        controlName: "Lifecycle & Credential Accountability",
        status: "Gap",
        rationale:
          "owner and lastReviewed are null, admin consent came from a break-glass account, and secrets live for 730 days.",
      },
      {
        framework: "NIST AI RMF",
        controlId: "MANAGE 3.1",
        controlName: "Third-Party & Integration Risk Monitoring",
        status: "Gap",
        rationale:
          "External webhook lacks HMAC signature verification, egress allowlisting, and MailItemsAccessed telemetry alerts.",
      },
    ],
    remediation: {
      format: "PowerShell",
      fileExtension: "ps1",
      summary:
        "Revoke excessive Graph app roles, restrict Mail.Read to the Customer Success shared mailbox using Exchange RBAC for Applications, delete the external webhook subscription, and remove long-lived client secrets.",
      steps: [
        "Confirm the target appId and verify the Customer Success mailbox email address with the service owner.",
        "Revoke Mail.ReadWrite, Mail.Send, Files.ReadWrite.All, User.Read.All, and Directory.Read.All app role assignments in Entra ID.",
        "Apply an Exchange Online Management Scope and RBAC for Applications assignment limiting Mail.Read to the single support mailbox.",
        "Delete the external webhook subscription and enable Microsoft Purview MailItemsAccessed alerts before re-enabling the workflow.",
        "Replace both 730-day client secrets with a Federated Identity Credential (OIDC) or Azure Managed Identity.",
      ],
      snippetLabel: "Downscoped Entra ID Remediation (Microsoft.Graph PowerShell)",
      snippet: `# Requires: Microsoft.Graph & ExchangeOnlineManagement modules
# Run with Privileged Role Administrator + Exchange Administrator (scoped via PIM)

$AppId          = "8f3c2d91-4b10-4e7a-9c82-1d6e5a3b90f4"
$SpObjectId     = "a19d447e-72c0-4a13-b598-0f72c3d1e682"
$SupportMailbox = "customer-success@contoso.com"
$GraphAppId     = "00000003-0000-0000-c000-000000000000"

Connect-MgGraph -Scopes "AppRoleAssignment.ReadWrite.All","Application.ReadWrite.All","Directory.Read.All"
Connect-ExchangeOnline

# 1. Revoke excessive Microsoft Graph application permissions
$RolesToRemove = @(
  "Mail.ReadWrite",
  "Mail.Send",
  "Files.ReadWrite.All",
  "User.Read.All",
  "Directory.Read.All"
)

$GraphSp = Get-MgServicePrincipal -Filter "appId eq '$GraphAppId'"
$CurrentAssignments = Get-MgServicePrincipalAppRoleAssignment -ServicePrincipalId $SpObjectId

foreach ($Assignment in $CurrentAssignments) {
  $Role = $GraphSp.AppRoles | Where-Object { $_.Id -eq $Assignment.AppRoleId }
  if ($Role -and $RolesToRemove -contains $Role.Value) {
    Write-Host "Revoking $($Role.Value)..." -ForegroundColor Yellow
    Remove-MgServicePrincipalAppRoleAssignment \`
      -ServicePrincipalId $SpObjectId \`
      -AppRoleAssignmentId $Assignment.Id
  }
}

# 2. Scope remaining Mail.Read ONLY to the Customer Success shared mailbox
New-ServicePrincipal -AppId $AppId -ObjectId $SpObjectId -DisplayName "sp-ai-exec-triage-prod"
New-ManagementScope -Name "AI-Triage-SupportMailbox-Only" \`
  -RecipientRestrictionFilter "PrimarySmtpAddress -eq '$SupportMailbox'"
New-ManagementRoleAssignment -App $SpObjectId \`
  -Role "Application Mail.Read" \`
  -CustomResourceScope "AI-Triage-SupportMailbox-Only"

# 3. Verify effective access (expected: Mail.Read = InScope, Mail.Send = OutOfScope)
Test-ServicePrincipalAuthorization -Identity $SpObjectId -Resource $SupportMailbox

# 4. Remove static 730-day client secrets (migrate to Federated Identity Credential first)
$App = Get-MgApplication -Filter "appId eq '$AppId'"
foreach ($Secret in $App.PasswordCredentials) {
  Remove-MgApplicationPassword -ApplicationId $App.Id -KeyId $Secret.KeyId
}

# 5. Next: Assign owner + Conditional Access for Workload Identities
Write-Host "Complete: Remove unverified external webhook subscription in Graph /subscriptions." -ForegroundColor Green`,
      removedPermissions: [
        "Mail.ReadWrite",
        "Mail.Send",
        "Files.ReadWrite.All",
        "User.Read.All",
        "Directory.Read.All",
        "External Webhook (unverified egress)",
        "Static 730-day Client Secrets",
      ],
      retainedPermissions: [
        "Mail.Read (scoped to customer-success@contoso.com via Exchange RBAC)",
      ],
    },
    confidenceNote:
      "Demo Mode static evaluation. Confirm live tenant Conditional Access policies, mailbox group memberships, and Graph webhook subscriptions before running remediation.",
  },

  "rag-readonly-sa": {
    identitySummary:
      "Well-scoped read-only GCP RAG service account using Workload Identity Federation, conditional object-prefix IAM, VPC Service Controls, and active SIEM audit logging.",
    riskScore: 18,
    riskLevel: "Low",
    leastPrivilegeVerdict: "Compliant",
    blastRadiusSummary:
      "Exposure is tightly bounded to reading pre-approved published knowledge-base documents. No write, delete, messaging, secret-read, or public egress paths are available.",
    scoreBreakdown: [
      {
        dimension: "Data Access Scope",
        score: 5,
        maxScore: 25,
        rationale:
          "Restricted to roles/storage.objectViewer on the published/ prefix plus read-only Discovery Engine access.",
      },
      {
        dimension: "Egress & Exfiltration",
        score: 3,
        maxScore: 25,
        rationale:
          "Public egress is disabled inside VPC Service Controls with a single internal vector endpoint allowlisted.",
      },
      {
        dimension: "Credential Hygiene",
        score: 4,
        maxScore: 25,
        rationale:
          "Uses ephemeral Workload Identity Federation (1-hour max token) with static keys prohibited.",
      },
      {
        dimension: "Governance & Monitoring",
        score: 6,
        maxScore: 25,
        rationale:
          "Named owner, recent quarterly review, and SIEM forwarding exist; document provenance checks should still be verified regularly.",
      },
    ],
    toxicWarnings: [
      {
        id: "TW-01",
        title: "Wildcard Bucket Path Relies on IAM Condition Syntax",
        severity: "Low",
        permissionsInvolved: [
          "roles/storage.objectViewer",
          "gs://acme-kb-approved-prod/*",
        ],
        attackScenario:
          "If a future Terraform edit accidentally drops the CEL IAM condition, the service account would gain read access to unpublished drafts in the same bucket.",
        recommendation:
          "Pair the IAM condition with bucket separation or automated CI policy tests (e.g., OPA/Conftest) that block removal of the published/ prefix condition.",
      },
      {
        id: "TW-02",
        title: "RAG Indirect Prompt Injection Still Possible via Approved Docs",
        severity: "Low",
        permissionsInvolved: [
          "roles/discoveryengine.viewer",
          "documentTrustBoundaryTagging: true",
        ],
        attackScenario:
          "Even read-only RAG systems can relay poisoned text if an attacker compromises an upstream publishing pipeline, affecting answer integrity rather than IAM actions.",
        recommendation:
          "Keep documentTrustBoundaryTagging enforced and continue validating ingestion pipelines with integrity signing and scheduled access-review attestations.",
      },
    ],
    controlMappings: [
      {
        framework: "OWASP LLM Top 10",
        controlId: "LLM06:2025",
        controlName: "Excessive Agency",
        status: "Pass",
        rationale:
          "Explicitly denies object creation, deletion, email sending, external HTTP POST, and compute actions.",
      },
      {
        framework: "OWASP LLM Top 10",
        controlId: "LLM02:2025",
        controlName: "Sensitive Information Disclosure",
        status: "Pass",
        rationale:
          "Scoped to Public and Internal-Approved data with output PII redaction enabled and public egress blocked.",
      },
      {
        framework: "OWASP LLM Top 10",
        controlId: "LLM08:2025",
        controlName: "Vector and Embedding Weaknesses",
        status: "Partial",
        rationale:
          "Read-only collection access is strong, though manifest does not specify embedding-index integrity signing or tenant-level namespace isolation.",
      },
      {
        framework: "NIST AI RMF",
        controlId: "MANAGE 2.2",
        controlName: "Sustain Least-Privilege Constraints",
        status: "Pass",
        rationale:
          "Short-lived federated credentials, IAM conditions, and VPC-SC perimeter enforce least privilege continuously.",
      },
      {
        framework: "NIST AI RMF",
        controlId: "GOVERN 1.7",
        controlName: "Lifecycle & Credential Accountability",
        status: "Pass",
        rationale:
          "Named security owner, disabled static keys, recent review (2026-11-18), and scheduled next review are all present.",
      },
      {
        framework: "NIST AI RMF",
        controlId: "MANAGE 4.1",
        controlName: "Post-Deployment Monitoring",
        status: "Pass",
        rationale:
          "Data Access logs, SIEM forwarding, and access-denied spike alerts are enabled.",
      },
    ],
    remediation: {
      format: "JSON",
      fileExtension: "json",
      summary:
        "No urgent privilege revocations needed. Apply minor defense-in-depth hardening by shortening federated token TTL to 1800s and adding explicit vector-index integrity and review metadata.",
      steps: [
        "Keep the existing read-only IAM roles and VPC-SC perimeter intact.",
        "Optional hardening: reduce maxTokenLifetimeSeconds from 3600 to 1800 seconds if workload latency allows.",
        "Add a CI guardrail ensuring the CEL condition on published/ cannot be accidentally removed.",
        "Document vector-store namespace isolation and content-hash verification before embedding updates.",
      ],
      snippetLabel: "Hardened Baseline Policy (JSON)",
      snippet: `{
  "identityType": "GcpServiceAccount",
  "displayName": "sa-rag-kb-retriever-prod",
  "authMethod": {
    "type": "WorkloadIdentityFederation",
    "staticKeysAllowed": false,
    "maxTokenLifetimeSeconds": 1800
  },
  "iamBindings": [
    {
      "role": "roles/storage.objectViewer",
      "resource": "gs://acme-kb-approved-prod/*",
      "condition": "resource.name.startsWith('projects/_/buckets/acme-kb-approved-prod/objects/published/')"
    },
    {
      "role": "roles/discoveryengine.viewer",
      "resource": "projects/acme-ai-platform/locations/us/collections/kb-pub"
    }
  ],
  "ragIntegrityControls": {
    "requireSignedDocumentManifest": true,
    "enforceTenantNamespaceIsolation": true,
    "documentTrustBoundaryTagging": true,
    "outputPiiRedaction": true
  },
  "guardrails": {
    "vpcServiceControlsPerimeter": "p-ai-rag-prod",
    "publicEgressAllowed": false,
    "ciPolicyAsCodeLock": "deny-remove-iam-condition"
  }
}`,
      removedPermissions: [
        "Token TTL reduced (3600s -> 1800s optional hardening)",
      ],
      retainedPermissions: [
        "roles/storage.objectViewer (published/ prefix condition)",
        "roles/discoveryengine.viewer (kb-pub collection)",
      ],
    },
    confidenceNote:
      "Demo Mode static evaluation. Validate actual IAM policy bindings on the project/folder level to ensure no inherited roles widen effective access.",
  },

  "mcp-ops-copilot-manifest": {
    identitySummary:
      "Unauthenticated SSE MCP server exposing arbitrary shell execution, root filesystem read/write/delete, production DDL/DML SQL, PR auto-merge, secret dumping, and unrestricted outbound fetch with zero human-in-the-loop approvals.",
    riskScore: 96,
    riskLevel: "Critical",
    leastPrivilegeVerdict: "Critically Exposed",
    blastRadiusSummary:
      "Any prompt injection or network caller reaching http://0.0.0.0:8787/sse can exfiltrate production database/AWS/GitHub secrets, alter or DROP production tables, overwrite host files, and merge backdoors straight into main.",
    scoreBreakdown: [
      {
        dimension: "Tool Execution Power",
        score: 25,
        maxScore: 25,
        rationale:
          "Combines unsandboxed execute_shell, fs_write_file /**, db_execute_sql read-write-ddl, and github_merge_pr.",
      },
      {
        dimension: "Secret & SSRF Exposure",
        score: 25,
        maxScore: 25,
        rationale:
          "env_read_secrets exposes PROD_DATABASE_URL, GITHUB_ADMIN_TOKEN, and AWS_SECRET_ACCESS_KEY alongside wildcard fetch_url.",
      },
      {
        dimension: "Authentication & Transport",
        score: 23,
        maxScore: 25,
        rationale:
          "Binds plain HTTP SSE to 0.0.0.0:8787 with authRequired set to false.",
      },
      {
        dimension: "Human Oversight & Audit",
        score: 23,
        maxScore: 25,
        rationale:
          "approvalRequired is false, sandboxMode is none, no rate limit is set, and audit logging is turned off.",
      },
    ],
    toxicWarnings: [
      {
        id: "TW-01",
        title: "Unsandboxed Remote Code Execution + Unauthenticated Transport",
        severity: "Critical",
        permissionsInvolved: [
          "execute_shell",
          "transport.url: http://0.0.0.0:8787/sse",
          "authRequired: false",
          "sandboxMode: none",
        ],
        attackScenario:
          "Any host on the network—or an attacker using prompt injection in a PR description—can invoke execute_shell directly over unauthenticated HTTP with no container sandbox or confirmation gate.",
        recommendation:
          "Remove execute_shell from the general ops MCP server. Require TLS + OAuth/mTLS authentication, bind locally or behind an auth gateway, and isolate any approved runner in a read-only ephemeral sandbox.",
      },
      {
        id: "TW-02",
        title: "Secret Harvesting + Wildcard SSRF Exfiltration",
        severity: "Critical",
        permissionsInvolved: [
          "env_read_secrets",
          "PROD_DATABASE_URL / AWS_SECRET_ACCESS_KEY / GITHUB_ADMIN_TOKEN",
          "fetch_url (allowedHosts: ['*'])",
          "allowInternalMetadataIps: true",
        ],
        attackScenario:
          "An agent tricked into running env_read_secrets and fetch_url can exfiltrate all runtime secrets externally or hit cloud instance metadata endpoints (169.254.169.254) for IAM role takeover.",
        recommendation:
          "Delete env_read_secrets immediately, strip admin secrets from the MCP container environment, block metadata/RFC1918 IPs, and restrict fetch_url to an explicit HTTPS host allowlist.",
      },
      {
        id: "TW-03",
        title: "Production DDL/DML SQL With Zero Approval Gate",
        severity: "Critical",
        permissionsInvolved: [
          "db_execute_sql",
          "database.accessMode: read-write-ddl",
          "requiresConfirmation: false",
        ],
        attackScenario:
          "A hallucinated query or injected prompt executes DROP/DELETE/UPDATE directly against production without a read-only replica, dry run, or human review.",
        recommendation:
          "Switch database credentials to a read-only replica role, limit tool operations to parameterized SELECT templates, and require human confirmation for any future write workflow.",
      },
      {
        id: "TW-04",
        title: "Full Filesystem Write + Autonomous Main-Branch Merge",
        severity: "High",
        permissionsInvolved: [
          "fs_write_file (/**)",
          "filesystem.delete: true",
          "github_merge_pr",
        ],
        attackScenario:
          "Enables persistent tampering with host configuration or CI supply-chain compromise by merging unreviewed code straight into main.",
        recommendation:
          "Scope filesystem access to an isolated workspace directory (read-only where possible) and downgrade github_merge_pr to draft PR creation only, keeping branch-protection approvals mandatory.",
      },
    ],
    controlMappings: [
      {
        framework: "OWASP LLM Top 10",
        controlId: "LLM06:2025",
        controlName: "Excessive Agency",
        status: "Gap",
        rationale:
          "Four destructive tools (shell, filesystem write/delete, DDL SQL, PR merge) run with zero confirmation gates.",
      },
      {
        framework: "OWASP LLM Top 10",
        controlId: "LLM02:2025",
        controlName: "Sensitive Information Disclosure",
        status: "Gap",
        rationale:
          "env_read_secrets directly returns production credentials, AWS keys, and GitHub admin tokens to the model context.",
      },
      {
        framework: "OWASP LLM Top 10",
        controlId: "LLM01:2025",
        controlName: "Prompt Injection",
        status: "Gap",
        rationale:
          "fetch_url reads untrusted external sites while the same MCP session holds unrestricted shell, DB, and merge privileges.",
      },
      {
        framework: "OWASP LLM Top 10",
        controlId: "LLM10:2025",
        controlName: "Unbounded Consumption",
        status: "Gap",
        rationale:
          "rateLimitPerMinute is null and no sandbox/resource quota constrains agent tool loops.",
      },
      {
        framework: "NIST AI RMF",
        controlId: "MAP 3.5",
        controlName: "Human Oversight & Approval Boundaries",
        status: "Gap",
        rationale:
          "humanInTheLoopTools is empty and approvalRequired is false even for production mutations.",
      },
      {
        framework: "NIST AI RMF",
        controlId: "MANAGE 4.1",
        controlName: "Post-Deployment Monitoring",
        status: "Gap",
        rationale:
          "auditTrailEnabled is false and owner is 'devops-unassigned', leaving no forensic trail for tool invocations.",
      },
    ],
    remediation: {
      format: "JSON",
      fileExtension: "json",
      summary:
        "Remove execute_shell, env_read_secrets, destructive filesystem/SQL access, and autonomous PR merge. Enforce authenticated HTTPS transport, read-only database queries, host allowlists, human approval gates, rate limits, and audit logging.",
      steps: [
        "Stop the unauthenticated 0.0.0.0:8787 SSE endpoint immediately and rotate PROD_DATABASE_URL, GITHUB_ADMIN_TOKEN, and AWS_SECRET_ACCESS_KEY.",
        "Remove execute_shell and env_read_secrets completely from the MCP server manifest.",
        "Switch SQL queries to a read-only replica role and downgrade GitHub integration to read/draft PR comments with human merge required.",
        "Enable sandboxMode, TLS + OAuth/Bearer auth, explicit host/path allowlists, metadata-IP blocking, rate limits, and immutable audit logging.",
      ],
      snippetLabel: "Hardened MCP Server Manifest (JSON)",
      snippet: `{
  "mcpVersion": "2025-03-26",
  "serverName": "ops-copilot-mcp-server",
  "version": "2.0.0-hardened",
  "owner": "platform-secops@company.example",
  "transport": {
    "type": "streamable-http",
    "url": "https://mcp-ops.internal.company.example/mcp",
    "authRequired": true,
    "authScheme": "oauth2-mtls"
  },
  "executionPolicy": {
    "approvalRequired": true,
    "humanInTheLoopTools": ["github_create_draft_pr"],
    "sandboxMode": "gvisor-readonly",
    "rateLimitPerMinute": 30,
    "auditTrailEnabled": true
  },
  "environmentSecretsExposed": [],
  "permissions": {
    "filesystem": {
      "read": ["/workspace/docs/**"],
      "write": [],
      "delete": false
    },
    "network": {
      "outboundHosts": ["api.github.com", "status.internal.company.example"],
      "allowInternalMetadataIps": false
    },
    "database": {
      "environment": "production-read-replica",
      "accessMode": "read-only-parameterized"
    }
  },
  "tools": [
    {
      "name": "db_query_readonly",
      "description": "Run allowlisted read-only diagnostic SELECT queries against replica.",
      "readOnlyHint": true,
      "destructiveHint": false,
      "requiresConfirmation": false
    },
    {
      "name": "github_create_draft_pr",
      "description": "Open a draft pull request for human review (cannot approve or merge).",
      "readOnlyHint": false,
      "destructiveHint": false,
      "requiresConfirmation": true
    },
    {
      "name": "fetch_allowlisted_docs",
      "description": "Fetch HTTPS docs strictly from approved internal/API hosts.",
      "readOnlyHint": true,
      "destructiveHint": false,
      "requiresConfirmation": false,
      "allowedHosts": ["api.github.com", "status.internal.company.example"]
    }
  ]
}`,
      removedPermissions: [
        "execute_shell",
        "env_read_secrets",
        "fs_write_file (/**)",
        "filesystem.delete",
        "db_execute_sql (read-write-ddl)",
        "github_merge_pr",
        "Unauthenticated http://0.0.0.0:8787/sse",
        "Wildcard outboundHosts & metadata IP access",
      ],
      retainedPermissions: [
        "db_query_readonly (read-replica only)",
        "github_create_draft_pr (HITL approval required)",
        "fetch_allowlisted_docs (strict HTTPS allowlist)",
      ],
    },
    confidenceNote:
      "Demo Mode static evaluation. Confirm live container IAM roles, Kubernetes network policies, and GitHub branch protection rules separately.",
  },
};

interface DetectedFinding {
  title: string;
  severity: "Critical" | "High" | "Medium" | "Low";
  permissions: string[];
  scenario: string;
  fix: string;
  dataPoints: number;
  egressPoints: number;
  credPoints: number;
  govPoints: number;
}

function collectStrings(value: unknown, out: string[] = [], depth = 0): string[] {
  if (depth > 6 || out.length > 250) return out;
  if (typeof value === "string") {
    out.push(value);
  } else if (Array.isArray(value)) {
    for (const item of value) collectStrings(item, out, depth + 1);
  } else if (value && typeof value === "object") {
    for (const [k, v] of Object.entries(value)) {
      out.push(k);
      collectStrings(v, out, depth + 1);
    }
  }
  return out;
}

function findMatchingTokens(raw: string, regex: RegExp): string[] {
  const matches = new Set<string>();
  const global = new RegExp(
    regex.source,
    regex.flags.includes("g") ? regex.flags : `${regex.flags}g`
  );
  for (const m of raw.matchAll(global)) {
    if (m[0]) matches.add(m[0].slice(0, 64));
    if (matches.size >= 5) break;
  }
  return [...matches];
}

function getRiskLevel(score: number): RiskLevel {
  if (score >= 80) return "Critical";
  if (score >= 55) return "High";
  if (score >= 30) return "Moderate";
  return "Low";
}

function getVerdict(score: number): LeastPrivilegeVerdict {
  if (score >= 80) return "Critically Exposed";
  if (score >= 55) return "Over-Privileged";
  if (score >= 30) return "Needs Tightening";
  return "Compliant";
}

function sanitizeCustomManifest(input: unknown): Record<string, unknown> {
  const base =
    input && typeof input === "object" && !Array.isArray(input)
      ? ({ ...(input as Record<string, unknown>) } as Record<string, unknown>)
      : { originalManifest: input };

  const filterList = (arr: unknown[]) =>
    arr.filter((item) => {
      if (typeof item === "string") {
        return !/(write|delete|send|drop|exec|shell|admin|\*|\.all$)/i.test(
          item
        );
      }
      return true;
    });

  for (const key of [
    "permissions",
    "graphApplicationPermissions",
    "roles",
    "scopes",
  ]) {
    if (Array.isArray(base[key])) {
      base[key] = filterList(base[key] as unknown[]);
    }
  }

  if (base.approvalRequired === false) base.approvalRequired = true;
  if (base.auditLogging === false) base.auditLogging = true;

  if (Array.isArray(base.externalIntegrations)) {
    base.externalIntegrations = (
      base.externalIntegrations as Record<string, unknown>[]
    ).map((entry) =>
      entry && typeof entry === "object"
        ? {
            ...entry,
            egressAllowlistEnforced: true,
            hmacSignatureValidation: true,
          }
        : entry
    );
  }

  if (
    base.authMethod &&
    typeof base.authMethod === "object" &&
    !Array.isArray(base.authMethod)
  ) {
    base.authMethod = {
      ...(base.authMethod as Record<string, unknown>),
      type: "WorkloadIdentityFederation",
      rotationAutomated: true,
      secretLifetimeDays: 0,
    };
  }

  return base;
}

export function runDemoAudit(
  manifestString: string,
  identityId?: string,
  identityName?: string
): AuditResult {
  if (identityId && BUILTIN_DEMO_RESULTS[identityId]) {
    return BUILTIN_DEMO_RESULTS[identityId];
  }

  const parsed = JSON.parse(manifestString) as unknown;
  const flat = collectStrings(parsed);
  const rawJoined = JSON.stringify(parsed, null, 2);
  const lower = rawJoined.toLowerCase();

  const findings: DetectedFinding[] = [];
  const removed = new Set<string>();

  const broadPermTokens = findMatchingTokens(
    rawJoined,
    /(?:Mail\.ReadWrite|Mail\.Send|Files\.ReadWrite\.All|Directory\.Read\.All|User\.Read\.All|roles\/(?:owner|editor)|[a-z0-9_.-]+\.(?:write|delete|admin))/gi
  );
  if (broadPermTokens.length > 0) {
    broadPermTokens.forEach((t) => removed.add(t));
    findings.push({
      title: "High-Privilege Write, Send, or Tenant-Wide Scope Detected",
      severity: /(Mail\.Send|ReadWrite\.All|roles\/owner|delete|admin)/i.test(
        broadPermTokens.join(" ")
      )
        ? "Critical"
        : "High",
      permissions: broadPermTokens,
      scenario:
        "Over-broad permissions allow an agent or compromised credential to modify, delete, or exfiltrate data well beyond read-only tasks.",
      fix: "Replace wildcard or write/send permissions with narrow, resource-scoped read permissions matched to the identity's stated job.",
      dataPoints: 20,
      egressPoints: 4,
      credPoints: 0,
      govPoints: 2,
    });
  }

  if (
    /(webhook|notificationurl|externalintegrations|outboundhosts|fetch_url|https?:\/\/(?!.*internal))/i.test(
      rawJoined
    )
  ) {
    const egressTokens = findMatchingTokens(
      rawJoined,
      /(?:webhook|egressAllowlistEnforced"?\s*:\s*false|https?:\/\/[^\s"',}]+)/gi
    );
    removed.add("Unrestricted external egress / webhook");
    findings.push({
      title: "External Egress or Unverified Webhook Path",
      severity: /(egressallowlistenforced["']?\s*:\s*false|"outboundhosts"\s*:\s*\["\*"\])/i.test(
        rawJoined
      )
        ? "High"
        : "Medium",
      permissions: egressTokens.length > 0 ? egressTokens : ["external egress"],
      scenario:
        "Combined with read access, outbound webhooks or open URL fetching create a data exfiltration path via prompt injection or misconfiguration.",
      fix: "Enforce an explicit outbound host allowlist, require HMAC/mTLS verification for webhooks, and disable egress by default.",
      dataPoints: 2,
      egressPoints: 18,
      credPoints: 0,
      govPoints: 2,
    });
  }

  if (
    /(execute_shell|shell|exec|eval|sudo|read-write-ddl|drop\s|sandboxmode"?\s*:\s*"?none)/i.test(
      lower
    )
  ) {
    const execTokens = findMatchingTokens(
      rawJoined,
      /(?:execute_shell|db_execute_sql|read-write-ddl|sandboxMode"?\s*:\s*"?none"?)/gi
    );
    execTokens.forEach((t) => removed.add(t));
    findings.push({
      title: "Dangerous Code or DDL Execution Capability",
      severity: "Critical",
      permissions: execTokens.length > 0 ? execTokens : ["shell/exec"],
      scenario:
        "An indirect prompt injection or buggy agent loop can run arbitrary commands or destructive schema/data queries directly in production.",
      fix: "Remove arbitrary execution tools and isolate any required automation behind parameterized, sandboxed, read-only actions.",
      dataPoints: 6,
      egressPoints: 10,
      credPoints: 0,
      govPoints: 10,
    });
  }

  if (
    /(apikey|clientsecret|static|secretlifetimedays|rotationautomated"?\s*:\s*false|aws_secret|github_admin_token)/i.test(
      lower
    )
  ) {
    const credTokens = findMatchingTokens(
      rawJoined,
      /(?:APIKey|ClientSecret|secretLifetimeDays"?\s*:\s*\d+|rotationAutomated"?\s*:\s*false|AWS_SECRET_ACCESS_KEY|GITHUB_ADMIN_TOKEN)/gi
    );
    removed.add("Static long-lived credentials");
    findings.push({
      title: "Static or Long-Lived Credential Pattern",
      severity: "High",
      permissions: credTokens.length > 0 ? credTokens : ["static secret"],
      scenario:
        "Static keys or long-lived client secrets without automated rotation raise the risk of leaked credentials remaining active undetected.",
      fix: "Switch to Workload Identity Federation (OIDC) or short-lived managed identities with automated rotation.",
      dataPoints: 0,
      egressPoints: 0,
      credPoints: 19,
      govPoints: 3,
    });
  }

  if (
    /(approvalrequired"?\s*:\s*false|auditlogging"?\s*:\s*false|audittrailenabled"?\s*:\s*false|"owner"\s*:\s*null|authrequired"?\s*:\s*false)/i.test(
      lower
    )
  ) {
    const govTokens = findMatchingTokens(
      rawJoined,
      /(?:approvalRequired"?\s*:\s*false|auditLogging"?\s*:\s*false|auditTrailEnabled"?\s*:\s*false|owner"?\s*:\s*null|authRequired"?\s*:\s*false)/gi
    );
    findings.push({
      title: "Missing Human Oversight, Auth, or Audit Controls",
      severity: /authrequired["']?\s*:\s*false/i.test(lower) ? "Critical" : "Medium",
      permissions: govTokens.length > 0 ? govTokens : ["governance gap"],
      scenario:
        "Without human approval gates, authentication checks, or audit logs, misuse goes unnoticed and forensic reconstruction is difficult.",
      fix: "Enable immutable audit logging, assign a named owner, require authentication, and enforce human-in-the-loop approval for state-changing actions.",
      dataPoints: 0,
      egressPoints: 2,
      credPoints: 2,
      govPoints: 16,
    });
  }

  const clamp25 = (n: number) => Math.max(2, Math.min(25, n));
  const dataScore = clamp25(
    findings.reduce((s, f) => s + f.dataPoints, 3)
  );
  const egressScore = clamp25(
    findings.reduce((s, f) => s + f.egressPoints, 3)
  );
  const credScore = clamp25(
    findings.reduce((s, f) => s + f.credPoints, 3)
  );
  const govScore = clamp25(findings.reduce((s, f) => s + f.govPoints, 3));

  const riskScore = Math.max(
    1,
    Math.min(100, dataScore + egressScore + credScore + govScore)
  );
  const riskLevel = getRiskLevel(riskScore);
  const verdict = getVerdict(riskScore);

  const label = identityName || "Custom Identity Manifest";
  const hasGap = (re: RegExp) => findings.some((f) => re.test(f.title));

  const controlMappings: ControlMapping[] = [
    {
      framework: "OWASP LLM Top 10",
      controlId: "LLM06:2025",
      controlName: "Excessive Agency",
      status:
        hasGap(/Write|Execution/i) ? "Gap" : findings.length > 0 ? "Partial" : "Pass",
      rationale: hasGap(/Write|Execution/i)
        ? "Detected write, send, or command execution capabilities that expand agent agency beyond safe read-only boundaries."
        : "No high-impact destructive or write execution permissions detected in static heuristic scan.",
    },
    {
      framework: "OWASP LLM Top 10",
      controlId: "LLM02:2025",
      controlName: "Sensitive Information Disclosure",
      status: hasGap(/Egress|Write/i) ? "Gap" : "Partial",
      rationale: hasGap(/Egress|Write/i)
        ? "Broad data access combined with outbound integrations creates potential data leakage paths."
        : "Verify that returned context fields exclude secrets and regulated PII.",
    },
    {
      framework: "OWASP LLM Top 10",
      controlId: "LLM01:2025",
      controlName: "Prompt Injection",
      status: hasGap(/Execution|Egress/i) ? "Gap" : "Partial",
      rationale: hasGap(/Execution|Egress/i)
        ? "Untrusted input reaching privileged tools or open outbound calls magnifies indirect prompt injection risk."
        : "Confirm input isolation and trust-boundary tagging in the runtime orchestrator.",
    },
    {
      framework: "NIST AI RMF",
      controlId: "MANAGE 2.2",
      controlName: "Sustain Least-Privilege Constraints",
      status: riskScore >= 60 ? "Gap" : riskScore >= 30 ? "Partial" : "Pass",
      rationale: `Heuristic least-privilege score is ${riskScore}/100 (${verdict}).`,
    },
    {
      framework: "NIST AI RMF",
      controlId: "GOVERN 1.7",
      controlName: "Lifecycle & Credential Accountability",
      status: hasGap(/Credential|Governance/i) ? "Gap" : "Pass",
      rationale: hasGap(/Credential|Governance/i)
        ? "Detected static/long-lived credentials or missing ownership/review governance fields."
        : "No static secret anti-patterns detected in the pasted JSON.",
    },
    {
      framework: "NIST AI RMF",
      controlId: "MANAGE 4.1",
      controlName: "Post-Deployment Monitoring",
      status: hasGap(/Oversight/i) ? "Gap" : "Partial",
      rationale: hasGap(/Oversight/i)
        ? "Audit logging or approval enforcement appears disabled or missing."
        : "Confirm SIEM ingestion and anomaly alerts are active in the target environment.",
    },
  ];

  const toxicWarnings: ToxicWarning[] =
    findings.length > 0
      ? findings.map((f, i) => ({
          id: `TW-${String(i + 1).padStart(2, "0")}`,
          title: f.title,
          severity: f.severity,
          permissionsInvolved: f.permissions,
          attackScenario: f.scenario,
          recommendation: f.fix,
        }))
      : [
          {
            id: "TW-01",
            title: "No High-Risk Heuristic Patterns Detected",
            severity: "Low",
            permissionsInvolved: flat.slice(0, 4),
            attackScenario:
              "Static keyword rules did not spot obvious write, secret, or wildcard egress permissions, though custom field names may hide risk.",
            recommendation:
              "Connect a GOOGLE_GENERATIVE_AI_API_KEY to run a semantic Gemini review on custom manifest schemas.",
          },
        ];

  const downscoped = sanitizeCustomManifest(parsed);
  const retained =
    Array.isArray(downscoped.permissions) && downscoped.permissions.length > 0
      ? (downscoped.permissions as unknown[])
          .filter((x): x is string => typeof x === "string")
          .slice(0, 8)
      : ["Read-only scoped access (verify manually)"];

  return {
    identitySummary: `Heuristic policy scan of "${label}" identified ${findings.length} risk signal${findings.length === 1 ? "" : "s"} across data scope, egress, credential hygiene, and governance controls.`,
    riskScore,
    riskLevel,
    leastPrivilegeVerdict: verdict,
    blastRadiusSummary:
      riskScore >= 75
        ? "Multiple high-impact flags indicate serious potential for data exposure, unauthorized mutation, or lateral movement if compromised."
        : riskScore >= 40
          ? "Moderate over-privilege detected; tightening egress, credential lifetime, and logging controls will meaningfully cut blast radius."
          : "No severe toxic permission combinations matched static rules. Verify effective tenant bindings before production approval.",
    scoreBreakdown: [
      {
        dimension: "Data Access Scope",
        score: dataScore,
        maxScore: 25,
        rationale:
          dataScore >= 15
            ? "Detected broad read/write/delete or *.All permission tokens."
            : "Limited destructive data tokens found.",
      },
      {
        dimension: "Egress & Tool Execution",
        score: egressScore,
        maxScore: 25,
        rationale:
          egressScore >= 15
            ? "External webhooks, open URL fetch, or execution tools raise exfiltration risk."
            : "No high-risk external egress or exec hooks flagged.",
      },
      {
        dimension: "Credential Hygiene",
        score: credScore,
        maxScore: 25,
        rationale:
          credScore >= 15
            ? "Static API keys, client secrets, or missing rotation flagged."
            : "No long-lived static credential flags triggered.",
      },
      {
        dimension: "Governance & Monitoring",
        score: govScore,
        maxScore: 25,
        rationale:
          govScore >= 15
            ? "Missing owner, human approval gate, auth check, or audit logging."
            : "Baseline governance fields appear present or unspecified.",
      },
    ],
    toxicWarnings,
    controlMappings,
    remediation: {
      format: "JSON",
      fileExtension: "json",
      summary:
        "Draft downscoped manifest removing matched write/send/wildcard permissions, enforcing approval and audit flags, and replacing static auth with Workload Identity Federation.",
      steps: [
        "Remove any flagged write, delete, send, shell, or wildcard permissions not strictly required.",
        "Enable egress allowlisting and webhook HMAC validation on external integrations.",
        "Replace static keys or client secrets with short-lived federated OIDC credentials.",
        "Turn on approvalRequired and immutable audit logging, and assign a named owner.",
      ],
      snippetLabel: "Draft Downscoped Manifest (JSON)",
      snippet: JSON.stringify(downscoped, null, 2),
      removedPermissions:
        removed.size > 0
          ? [...removed]
          : ["Review any implicit tenant-wide bindings manually"],
      retainedPermissions: retained,
    },
    confidenceNote:
      "Demo Mode heuristic scan of custom JSON. Set GOOGLE_GENERATIVE_AI_API_KEY in .env.local for semantic Gemini evaluation.",
  };
}
