import type {
  AuditResult,
  ControlMapping,
  LeastPrivilegeVerdict,
  NhiHygiene,
  RiskLevel,
  ToxicWarning,
} from "./audit-schema";

const BUILTIN_DEMO_RESULTS: Record<string, AuditResult> = {
  "entra-mail-webhook-sp": {
    identitySummary:
      "Tenant-wide Microsoft Entra ID Service Principal with full mailbox read/write/send access, broad file and directory permissions, a 730-day static secret, orphaned ownership, and an unverified external webhook relay.",
    riskScore: 89,
    riskLevel: "Critical",
    leastPrivilegeVerdict: "Critically Exposed",
    blastRadiusSummary:
      "If compromised or steered via indirect prompt injection inside an incoming email, this identity can read every mailbox and SharePoint file in the tenant, impersonate users via Mail.Send, and exfiltrate messages straight to an external webhook.",
    nhiHygiene: {
      ownerTeam: null,
      isOrphaned: true,
      credentialType: "static_client_secret",
      tokenTtlMinutes: 1051200,
      humanInTheLoop: false,
      hygieneSummary:
        "Orphaned service principal (owner_team: null) holding two 730-day static client secrets (1,051,200 min TTL) with human_in_the_loop disabled on write/send scopes.",
    },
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
          "static_client_secret with 1,051,200-minute (730d) TTL and no Workload Identity Federation.",
      },
      {
        dimension: "Governance & Monitoring",
        score: 21,
        maxScore: 25,
        rationale:
          "Orphaned owner_team, human_in_the_loop: false on send/write scopes, and MailItemsAccessed alerting disabled.",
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
        owaspTag: "LLM02: Sensitive Info Disclosure",
        mitreAtlasTag: "AML.T0051: LLM Prompt Injection",
        nistTag: "MANAGE 3.1",
        businessRiskCategory: "Data Theft Risk",
      },
      {
        id: "TW-02",
        title: "Unscoped Tenant-Wide Mail.ReadWrite & Mail.Send (No HITL)",
        severity: "Critical",
        permissionsInvolved: [
          "Mail.ReadWrite",
          "Mail.Send",
          "human_in_the_loop: false",
        ],
        attackScenario:
          "Compromise enables Business Email Compromise (BEC) at tenant scale: sending phishing emails from any employee mailbox and deleting replies with zero human approval.",
        recommendation:
          "Revoke Mail.ReadWrite and Mail.Send immediately, enable human_in_the_loop: true for any outbound action, and scope Mail.Read strictly via Exchange RBAC for Applications.",
        owaspTag: "LLM06: Excessive Agency",
        mitreAtlasTag: "AML.T0054: LLM Tool Abuse",
        nistTag: "MAP 3.5",
        businessRiskCategory: "Unauthorized Actions",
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
        owaspTag: "LLM06: Excessive Agency",
        mitreAtlasTag: "AML.T0025: Exfiltration via Cyber Means",
        nistTag: "MANAGE 2.2",
        businessRiskCategory: "Over-Broad Access",
      },
      {
        id: "TW-04",
        title: "Orphaned Ownership & 730-Day Static Client Secrets",
        severity: "High",
        permissionsInvolved: [
          "owner_team: null",
          "credential_type: static_client_secret",
          "token_ttl_minutes: 1051200",
        ],
        attackScenario:
          "Two non-rotating static secrets valid for two years with no assigned owner_team increase secret sprawl and delay revocation during an incident.",
        recommendation:
          "Assign an accountable owner_team, migrate to oidc_federated_ephemeral credentials (<= 60 min TTL), and enforce Conditional Access for Workload Identities.",
        owaspTag: "LLM03: Supply Chain / NHI Hygiene",
        mitreAtlasTag: "AML.T0048: Credential Abuse Impact",
        nistTag: "GOVERN 1.7",
        businessRiskCategory: "Orphaned Access & Weak Keys",
      },
    ],
    controlMappings: [
      {
        framework: "OWASP LLM Top 10",
        controlId: "LLM06:2025",
        controlName: "Excessive Agency",
        status: "Gap",
        rationale:
          "Agent holds Mail.ReadWrite, Mail.Send, and Files.ReadWrite.All with human_in_the_loop: false.",
      },
      {
        framework: "OWASP LLM Top 10",
        controlId: "LLM02:2025",
        controlName: "Sensitive Information Disclosure",
        status: "Gap",
        rationale:
          "Tenant-wide mail and file access paired with an external webhook risks leaking confidential emails and PII.",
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
          "owner_team is null, admin consent came from a break-glass account, and static secrets live for 1,051,200 minutes (730d).",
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
        "Revoke excessive Graph app roles, restrict Mail.Read to the Customer Success shared mailbox using Exchange RBAC for Applications, delete the external webhook subscription, assign owner_team, enforce HITL, and migrate to ephemeral OIDC credentials.",
      steps: [
        "Assign an accountable owner_team (customer-success-platform) and confirm the single target mailbox.",
        "Add a Federated Identity Credential (OIDC) and validate token exchange BEFORE removing static secrets.",
        "Revoke ALL tenant-wide Graph mail/file app roles — including Mail.Read — because M365 unions Entra app roles with Exchange RBAC.",
        "Apply an Exchange Online Management Scope limiting Application Mail.Read strictly to customer-success@contoso.com.",
        "Delete the external webhook subscription, enable Purview MailItemsAccessed alerts, and remove static client secrets.",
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

$App = Get-MgApplication -Filter "appId eq '$AppId'"

# 1. Zero-downtime cutover: add Federated Identity Credential FIRST (before removing secrets)
New-MgApplicationFederatedIdentityCredential -ApplicationId $App.Id -BodyParameter @{
  name        = "prod-triage-workload-oidc"
  issuer      = "https://token.actions.githubusercontent.com"
  subject     = "repo:contoso/cs-triage-agent:environment:production"
  audiences   = @("api://AzureADTokenExchange")
  description = "Ephemeral OIDC workload identity replacing static client secrets"
}
# Verify workload obtains a token via FIC before continuing to step 5!

# 2. Revoke ALL tenant-wide Graph app roles — INCLUDING Mail.Read.
#    CRITICAL: Effective M365 access = UNION of Entra app roles + Exchange RBAC.
#    Leaving Graph Mail.Read consented in Entra bypasses the mailbox scope below.
$RolesToRemove = @(
  "Mail.Read",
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
    Write-Host "Revoking tenant-wide $($Role.Value)..." -ForegroundColor Yellow
    Remove-MgServicePrincipalAppRoleAssignment \`
      -ServicePrincipalId $SpObjectId \`
      -AppRoleAssignmentId $Assignment.Id
  }
}

# 3. Scope Mail.Read EXCLUSIVELY via Exchange Online RBAC for Applications
New-ServicePrincipal -AppId $AppId -ObjectId $SpObjectId -DisplayName "sp-ai-exec-triage-prod"
New-ManagementScope -Name "AI-Triage-SupportMailbox-Only" \`
  -RecipientRestrictionFilter "PrimarySmtpAddress -eq '$SupportMailbox'"
New-ManagementRoleAssignment -App $SpObjectId \`
  -Role "Application Mail.Read" \`
  -CustomResourceScope "AI-Triage-SupportMailbox-Only"

# 4. Verify effective access (expected: Mail.Read = InScope on support mailbox ONLY)
Test-ServicePrincipalAuthorization -Identity $SpObjectId -Resource $SupportMailbox

# 5. Cutover complete — remove static 730-day client secrets
foreach ($Secret in $App.PasswordCredentials) {
  Remove-MgApplicationPassword -ApplicationId $App.Id -KeyId $Secret.KeyId
}`,
      remediatedManifestJson: JSON.stringify(
        {
          schemaVersion: "1.2",
          identityType: "EntraIdServicePrincipal",
          displayName: "sp-ai-exec-triage-prod",
          owner_team: "customer-success-platform",
          credential_type: "oidc_federated_ephemeral",
          token_ttl_minutes: 60,
          accessTokenLifetimeMinutes: 60,
          human_in_the_loop: true,
          graphApplicationPermissions: [],
          exchangeRbacScope: {
            enabled: true,
            roles: ["Application Mail.Read"],
            targetMailboxes: ["customer-success@contoso.com"],
            note: "Entra tenant-wide Graph Mail.Read removed to prevent union bypass.",
          },
          externalIntegrations: [],
          conditionalAccessForWorkloads: true,
          auditLogging: {
            signInLogsExported: true,
            mailItemsAccessedAlerts: true,
            anomalyDetectionEnabled: true,
          },
        },
        null,
        2
      ),
      removedPermissions: [
        "Mail.Read (tenant-wide Graph union bypass)",
        "Mail.ReadWrite",
        "Mail.Send",
        "Files.ReadWrite.All",
        "User.Read.All",
        "Directory.Read.All",
        "External Webhook (unverified egress)",
        "static_client_secret (1,051,200m TTL)",
        "owner_team: null (orphaned)",
      ],
      retainedPermissions: [
        "Application Mail.Read (Exchange RBAC: single mailbox)",
        "oidc_federated_ephemeral (FIC, 60m token)",
        "human_in_the_loop: true",
      ],
    },
    confidenceNote:
      "Demo Mode static evaluation. Confirm live tenant Conditional Access policies, mailbox group memberships, and Graph webhook subscriptions before running remediation.",
  },

  "rag-readonly-sa": {
    identitySummary:
      "Well-scoped read-only GCP RAG service account using Workload Identity Federation (60m TTL), assigned ownership, conditional object-prefix IAM, VPC Service Controls, and active SIEM audit logging.",
    riskScore: 18,
    riskLevel: "Low",
    leastPrivilegeVerdict: "Compliant",
    blastRadiusSummary:
      "Exposure is tightly bounded to reading pre-approved published knowledge-base documents. No write, delete, messaging, secret-read, or public egress paths are available.",
    nhiHygiene: {
      ownerTeam: "platform-security-iam",
      isOrphaned: false,
      credentialType: "oidc_federated_ephemeral",
      tokenTtlMinutes: 60,
      humanInTheLoop: true,
      hygieneSummary:
        "Owned by platform-security-iam using ephemeral oidc_federated_ephemeral tokens (60m TTL) and human_in_the_loop: true with zero static keys.",
    },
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
          "Uses oidc_federated_ephemeral tokens (60m TTL) with static keys prohibited.",
      },
      {
        dimension: "Governance & Monitoring",
        score: 6,
        maxScore: 25,
        rationale:
          "Assigned owner_team (platform-security-iam), quarterly review, HITL enabled, and SIEM forwarding active.",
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
          "Pair the IAM condition with bucket separation or automated CI policy tests (OPA/Conftest) blocking removal of the published/ prefix condition.",
        owaspTag: "LLM08: Vector & Embedding Weaknesses",
        mitreAtlasTag: "AML.T0024: Exfiltration via Inference API",
        nistTag: "MANAGE 2.2",
        businessRiskCategory: "Configuration Drift Watch",
      },
      {
        id: "TW-02",
        title: "RAG Indirect Prompt Injection via Approved Docs",
        severity: "Low",
        permissionsInvolved: [
          "roles/discoveryengine.viewer",
          "documentTrustBoundaryTagging: true",
        ],
        attackScenario:
          "Even read-only RAG systems can relay poisoned text if an upstream publishing pipeline is compromised, impacting answer integrity rather than IAM actions.",
        recommendation:
          "Keep documentTrustBoundaryTagging enforced and continue validating ingestion pipelines with integrity signing and scheduled access-review attestations.",
        owaspTag: "LLM01: Prompt Injection",
        mitreAtlasTag: "AML.T0051: LLM Prompt Injection",
        nistTag: "MEASURE 2.7",
        businessRiskCategory: "Content Integrity Watch",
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
          "Read-only collection access is strong; add embedding-index integrity signing for defense in depth.",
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
          "owner_team platform-security-iam assigned, static keys disabled, 60m TTL, and quarterly review scheduled.",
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
        "No urgent privilege revocations needed. Apply optional defense-in-depth hardening by tightening token_ttl_minutes from 60 to 30 and enforcing signed document ingestion manifests.",
      steps: [
        "Keep the existing read-only IAM roles, owner_team, and VPC-SC perimeter intact.",
        "Optional hardening: reduce token_ttl_minutes from 60 to 30 minutes if workload latency allows.",
        "Add a CI guardrail ensuring the CEL condition on published/ cannot be removed.",
        "Document vector-store namespace isolation and content-hash verification.",
      ],
      snippetLabel: "Hardened Baseline Policy (JSON)",
      snippet: JSON.stringify(
        {
          schemaVersion: "1.1",
          identityType: "GcpServiceAccount",
          displayName: "sa-rag-kb-retriever-prod",
          owner_team: "platform-security-iam",
          credential_type: "oidc_federated_ephemeral",
          token_ttl_minutes: 30,
          human_in_the_loop: true,
          iamBindings: [
            {
              role: "roles/storage.objectViewer",
              resource: "gs://acme-kb-approved-prod/*",
              condition:
                "resource.name.startsWith('projects/_/buckets/acme-kb-approved-prod/objects/published/')",
            },
            {
              role: "roles/discoveryengine.viewer",
              resource:
                "projects/acme-ai-platform/locations/us/collections/kb-pub",
            },
          ],
          ragIntegrityControls: {
            requireSignedDocumentManifest: true,
            enforceTenantNamespaceIsolation: true,
            documentTrustBoundaryTagging: true,
            outputPiiRedaction: true,
          },
          networkControls: {
            vpcServiceControlsPerimeter: "p-ai-rag-prod",
            publicEgressAllowed: false,
          },
        },
        null,
        2
      ),
      remediatedManifestJson: JSON.stringify(
        {
          schemaVersion: "1.2",
          identityType: "GcpServiceAccount",
          displayName: "sa-rag-kb-retriever-prod",
          owner_team: "platform-security-iam",
          credential_type: "oidc_federated_ephemeral",
          token_ttl_minutes: 30,
          human_in_the_loop: true,
          hitl_policy: "write_gated_no_mutating_tools",
          workloadIdentityCondition:
            "assertion.repository == 'acme/kb-rag-service' && assertion.ref == 'refs/heads/main'",
          iamBindings: [
            {
              role: "roles/storage.objectViewer",
              resource: "gs://acme-kb-approved-prod/*",
              condition:
                "resource.name.startsWith('projects/_/buckets/acme-kb-approved-prod/objects/published/')",
              listBehaviorNote:
                "Require prefix=published/ or resource.matchGlob for list calls.",
            },
            {
              role: "roles/discoveryengine.viewer",
              resource:
                "projects/acme-ai-platform/locations/us/collections/kb-pub",
            },
          ],
          networkControls: {
            vpcServiceControlsPerimeter: "p-ai-rag-prod",
            publicEgressAllowed: false,
          },
        },
        null,
        2
      ),
      removedPermissions: ["token_ttl_minutes tightened (60m -> 30m)"],
      retainedPermissions: [
        "roles/storage.objectViewer (published/ only)",
        "roles/discoveryengine.viewer (kb-pub)",
        "oidc_federated_ephemeral (30m TTL)",
        "human_in_the_loop: true",
      ],
    },
    confidenceNote:
      "Demo Mode static evaluation. Validate actual IAM policy bindings at the project/folder level to ensure no inherited roles widen effective access.",
  },

  "mcp-ops-copilot-manifest": {
    identitySummary:
      "Unauthenticated SSE MCP server with orphaned ownership exposing arbitrary shell execution, root filesystem read/write/delete, production DDL/DML SQL, PR auto-merge, secret dumping, and unrestricted outbound fetch with human_in_the_loop disabled.",
    riskScore: 96,
    riskLevel: "Critical",
    leastPrivilegeVerdict: "Critically Exposed",
    blastRadiusSummary:
      "Any prompt injection or network caller reaching http://0.0.0.0:8787/sse can exfiltrate production database/AWS/GitHub secrets, alter or DROP production tables, overwrite host files, and merge backdoors straight into main.",
    nhiHygiene: {
      ownerTeam: "unassigned-orphaned",
      isOrphaned: true,
      credentialType: "none_unauthenticated_sse",
      tokenTtlMinutes: 0,
      humanInTheLoop: false,
      hygieneSummary:
        "Orphaned MCP server (unassigned-orphaned) with zero transport authentication (none_unauthenticated_sse), non-expiring open access, and human_in_the_loop: false across destructive tools.",
    },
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
          "credential_type: none_unauthenticated_sse over plain HTTP 0.0.0.0:8787 with no token expiration.",
      },
      {
        dimension: "Human Oversight & Audit",
        score: 23,
        maxScore: 25,
        rationale:
          "Orphaned owner_team, human_in_the_loop: false, sandboxMode: none, and audit logging disabled.",
      },
    ],
    toxicWarnings: [
      {
        id: "TW-01",
        title: "Unsandboxed Remote Code Execution + Unauthenticated Transport",
        severity: "Critical",
        permissionsInvolved: [
          "execute_shell",
          "credential_type: none_unauthenticated_sse",
          "sandboxMode: none",
        ],
        attackScenario:
          "Any host on the network—or an attacker using prompt injection in a PR description—can invoke execute_shell directly over unauthenticated HTTP with no container sandbox or confirmation gate.",
        recommendation:
          "Remove execute_shell, require OAuth2/mTLS with oidc_federated_ephemeral tokens (<= 30m TTL), and isolate any approved runner in a read-only ephemeral sandbox.",
        owaspTag: "LLM06: Excessive Agency",
        mitreAtlasTag: "AML.T0054: LLM Tool Abuse",
        nistTag: "MANAGE 2.2",
        businessRiskCategory: "Full Server Takeover",
      },
      {
        id: "TW-02",
        title: "Secret Harvesting + Wildcard SSRF Exfiltration",
        severity: "Critical",
        permissionsInvolved: [
          "env_read_secrets",
          "fetch_url (allowedHosts: ['*'])",
          "allowInternalMetadataIps: true",
        ],
        attackScenario:
          "An agent tricked into running env_read_secrets and fetch_url can exfiltrate all runtime secrets externally or hit cloud instance metadata (169.254.169.254) for IAM role takeover.",
        recommendation:
          "Delete env_read_secrets immediately, strip admin secrets from the MCP container environment, block metadata/RFC1918 IPs, and restrict fetch_url to an explicit HTTPS allowlist.",
        owaspTag: "LLM02: Sensitive Info Disclosure",
        mitreAtlasTag: "AML.T0025: Exfiltration via Cyber Means",
        nistTag: "MANAGE 3.1",
        businessRiskCategory: "Password & Data Theft",
      },
      {
        id: "TW-03",
        title: "Production DDL/DML SQL With human_in_the_loop Disabled",
        severity: "Critical",
        permissionsInvolved: [
          "db_execute_sql",
          "database.accessMode: read-write-ddl",
          "human_in_the_loop: false",
        ],
        attackScenario:
          "A hallucinated query or injected prompt executes DROP/DELETE/UPDATE directly against production without a read-only replica or human review.",
        recommendation:
          "Switch database credentials to a read-only replica role, limit tool operations to parameterized SELECT templates, and set human_in_the_loop: true.",
        owaspTag: "LLM06: Excessive Agency",
        mitreAtlasTag: "AML.T0051: LLM Prompt Injection",
        nistTag: "MAP 3.5",
        businessRiskCategory: "Live Data Destruction",
      },
      {
        id: "TW-04",
        title: "Orphaned Ownership, Filesystem Write & Auto-Merge",
        severity: "High",
        permissionsInvolved: [
          "owner_team: unassigned-orphaned",
          "fs_write_file (/**)",
          "github_merge_pr",
        ],
        attackScenario:
          "Enables persistent tampering with host configuration or CI supply-chain compromise by merging unreviewed code straight into main with no owning team accountable.",
        recommendation:
          "Assign an accountable owner_team, scope filesystem read-only, and downgrade github_merge_pr to draft PR creation requiring human merge approval.",
        owaspTag: "LLM03: Supply Chain / NHI Hygiene",
        mitreAtlasTag: "AML.T0048: Unauthorized Impact",
        nistTag: "GOVERN 1.7",
        businessRiskCategory: "Unreviewed Code Changes",
      },
    ],
    controlMappings: [
      {
        framework: "OWASP LLM Top 10",
        controlId: "LLM06:2025",
        controlName: "Excessive Agency",
        status: "Gap",
        rationale:
          "Four destructive tools (shell, filesystem write/delete, DDL SQL, PR merge) run with human_in_the_loop: false.",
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
          "human_in_the_loop is false and humanInTheLoopTools is empty even for production mutations.",
      },
      {
        framework: "NIST AI RMF",
        controlId: "MANAGE 4.1",
        controlName: "Post-Deployment Monitoring",
        status: "Gap",
        rationale:
          "auditTrailEnabled is false and owner_team is 'unassigned-orphaned', leaving no forensic trail.",
      },
    ],
    remediation: {
      format: "JSON",
      fileExtension: "json",
      summary:
        "Remove execute_shell, env_read_secrets, destructive filesystem/SQL access, and autonomous PR merge. Assign owner_team, enforce oidc_federated_ephemeral auth (30m TTL), human_in_the_loop: true, read-only database queries, and audit logging.",
      steps: [
        "Shut down the unauthenticated 0.0.0.0:8787 SSE endpoint immediately and rotate PROD_DATABASE_URL, GITHUB_ADMIN_TOKEN, and AWS_SECRET_ACCESS_KEY.",
        "Assign owner_team: platform-secops and remove execute_shell and env_read_secrets completely.",
        "Switch SQL queries to a read-only replica and downgrade GitHub access to draft PR creation requiring human merge.",
        "Enable sandboxMode, TLS + OAuth2/mTLS (30m TTL), human_in_the_loop: true, host allowlists, rate limits, and audit logging.",
      ],
      snippetLabel: "Hardened MCP Server Manifest (JSON)",
      snippet: JSON.stringify(
        {
          mcpVersion: "2025-03-26",
          serverName: "ops-copilot-mcp-server",
          version: "2.0.0-hardened",
          owner_team: "platform-secops",
          credential_type: "oidc_federated_ephemeral",
          token_ttl_minutes: 30,
          human_in_the_loop: true,
          annotationsAreUntrustedHints: true,
          toolSchemaPinning: "sha256-required",
          policyEnforcementPoint: "mcp-gateway-opa",
          secretProvider: "vault-workload-identity",
          transport: {
            type: "streamable-http",
            url: "https://mcp-ops.internal.company.example/mcp",
            authRequired: true,
            authScheme: "oauth2.1-pkce-rfc8707",
          },
          executionPolicy: {
            approvalRequired: true,
            humanInTheLoopTools: ["github_create_draft_pr"],
            sandboxMode: "gvisor-readonly",
            rateLimitPerMinute: 30,
            auditTrailEnabled: true,
          },
          environmentSecretsExposed: [],
          permissions: {
            filesystem: { read: ["/workspace/docs/**"], write: [], delete: false },
            network: {
              outboundHosts: ["api.github.com", "status.internal.company.example"],
              allowInternalMetadataIps: false,
            },
            database: {
              environment: "production-read-replica",
              accessMode: "read-only-parameterized",
            },
          },
          tools: [
            {
              name: "db_query_readonly",
              readOnlyHint: true,
              destructiveHint: false,
              requiresConfirmation: false,
            },
            {
              name: "github_create_draft_pr",
              readOnlyHint: false,
              destructiveHint: false,
              requiresConfirmation: true,
            },
          ],
        },
        null,
        2
      ),
      remediatedManifestJson: JSON.stringify(
        {
          mcpVersion: "2025-03-26",
          serverName: "ops-copilot-mcp-server",
          version: "2.0.0-hardened",
          owner_team: "platform-secops",
          credential_type: "oidc_federated_ephemeral",
          token_ttl_minutes: 30,
          human_in_the_loop: true,
          annotationsAreUntrustedHints: true,
          toolSchemaPinning: "sha256-required",
          policyEnforcementPoint: "mcp-gateway-opa",
          secretProvider: "vault-workload-identity",
          transport: {
            type: "streamable-http",
            url: "https://mcp-ops.internal.company.example/mcp",
            authRequired: true,
            authScheme: "oauth2.1-pkce-rfc8707",
          },
          executionPolicy: {
            approvalRequired: true,
            humanInTheLoopTools: ["github_create_draft_pr"],
            sandboxMode: "gvisor-readonly",
            rateLimitPerMinute: 30,
            auditTrailEnabled: true,
          },
          environmentSecretsExposed: [],
          permissions: {
            filesystem: { read: ["/workspace/docs/**"], write: [], delete: false },
            network: {
              outboundHosts: ["api.github.com", "status.internal.company.example"],
              allowInternalMetadataIps: false,
            },
            database: {
              environment: "production-read-replica",
              accessMode: "read-only-parameterized",
            },
          },
        },
        null,
        2
      ),
      removedPermissions: [
        "execute_shell",
        "env_read_secrets",
        "fs_write_file (/**)",
        "db_execute_sql (read-write-ddl)",
        "github_merge_pr",
        "none_unauthenticated_sse",
        "owner_team: unassigned-orphaned",
        "human_in_the_loop: false",
      ],
      retainedPermissions: [
        "db_query_readonly (read-replica)",
        "github_create_draft_pr (HITL)",
        "oidc_federated_ephemeral (30m TTL)",
        "human_in_the_loop: true",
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
  owaspTag: string;
  mitreAtlasTag: string;
  nistTag: string;
  businessRiskCategory: string;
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

  // Enforce NHI lifecycle & least-privilege guardrails
  const ownerVal = String(base.owner_team || "").toLowerCase();
  if (!ownerVal || ownerVal.includes("unassigned") || ownerVal.includes("orphan") || ownerVal === "null") {
    base.owner_team = "platform-security-iam";
  }
  base.credential_type = "oidc_federated_ephemeral";
  base.token_ttl_minutes = 60;
  base.human_in_the_loop = true;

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
  const obj =
    parsed && typeof parsed === "object" && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : {};
  const flat = collectStrings(parsed);
  const rawJoined = JSON.stringify(parsed, null, 2);
  const lower = rawJoined.toLowerCase();

  // Extract NHI Lifecycle & Hygiene fields explicitly
  const rawOwnerTeam =
    typeof obj.owner_team === "string"
      ? obj.owner_team.trim()
      : typeof obj.owner === "string"
        ? obj.owner.trim()
        : null;
  const isOrphaned =
    !rawOwnerTeam ||
    /(unassigned|orphan|none|null|unknown)/i.test(rawOwnerTeam);
  const credentialType =
    typeof obj.credential_type === "string"
      ? obj.credential_type
      : /(apikey|clientsecret)/i.test(lower)
        ? "static_api_key"
        : /(federation|oidc)/i.test(lower)
          ? "oidc_federated_ephemeral"
          : "unspecified";
  const tokenTtlMinutes =
    typeof obj.token_ttl_minutes === "number" && Number.isFinite(obj.token_ttl_minutes)
      ? Math.max(0, Math.round(obj.token_ttl_minutes))
      : null;
  const humanInTheLoop =
    typeof obj.human_in_the_loop === "boolean"
      ? obj.human_in_the_loop
      : obj.approvalRequired === true;

  const findings: DetectedFinding[] = [];
  const removed = new Set<string>();

  const broadPermTokens = findMatchingTokens(
    rawJoined,
    /(?:Mail\.ReadWrite|Mail\.Send|Files\.ReadWrite\.All|Directory\.Read\.All|User\.Read\.All|roles\/(?:owner|editor)|[a-z0-9_.-]+\.(?:write|delete|admin))/gi
  );
  const hasWriteScope = broadPermTokens.length > 0;
  if (hasWriteScope) {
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
      owaspTag: "LLM06: Excessive Agency",
      mitreAtlasTag: "AML.T0054: LLM Tool Abuse",
      nistTag: "MANAGE 2.2",
      businessRiskCategory: "Unauthorized Actions",
      dataPoints: 19,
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
      owaspTag: "LLM02: Sensitive Info Disclosure",
      mitreAtlasTag: "AML.T0051: LLM Prompt Injection",
      nistTag: "MANAGE 3.1",
      businessRiskCategory: "Data Theft Risk",
      dataPoints: 2,
      egressPoints: 18,
      credPoints: 0,
      govPoints: 1,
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
      owaspTag: "LLM06: Excessive Agency",
      mitreAtlasTag: "AML.T0054: LLM Tool Abuse",
      nistTag: "MANAGE 2.2",
      businessRiskCategory: "Full Server Takeover",
      dataPoints: 6,
      egressPoints: 8,
      credPoints: 0,
      govPoints: 8,
    });
  }

  const isLongLivedCred =
    /(static|apikey|clientsecret|none_unauthenticated)/i.test(credentialType) ||
    (tokenTtlMinutes !== null && (tokenTtlMinutes === 0 || tokenTtlMinutes > 60)) ||
    /(rotationautomated"?\s*:\s*false|aws_secret|github_admin_token)/i.test(
      lower
    );

  if (isLongLivedCred) {
    const credTokens = [
      `credential_type: ${credentialType}`,
      ...(tokenTtlMinutes !== null
        ? [`token_ttl_minutes: ${tokenTtlMinutes}`]
        : []),
    ];
    removed.add(
      tokenTtlMinutes !== null
        ? `${credentialType} (${tokenTtlMinutes}m TTL)`
        : credentialType
    );
    findings.push({
      title: "Static or Long-Lived Credential Lifecycle Risk",
      severity:
        tokenTtlMinutes === 0 ||
        (tokenTtlMinutes !== null && tokenTtlMinutes >= 10080) ||
        /unauthenticated/i.test(credentialType)
          ? "Critical"
          : "High",
      permissions: credTokens,
      scenario:
        "Static keys, unauthenticated transports, or tokens lasting over 60 minutes greatly widen the blast window if leaked.",
      fix: "Switch to oidc_federated_ephemeral credentials with token_ttl_minutes <= 60 and automated rotation.",
      owaspTag: "LLM03: Supply Chain / NHI Hygiene",
      mitreAtlasTag: "AML.T0048: Credential Abuse Impact",
      nistTag: "GOVERN 1.7",
      businessRiskCategory: "Weak Key Protection",
      dataPoints: 0,
      egressPoints: 0,
      credPoints: 19,
      govPoints: 2,
    });
  }

  if (isOrphaned || (!humanInTheLoop && hasWriteScope) || obj.auditLogging === false) {
    const govTokens: string[] = [];
    if (isOrphaned) {
      govTokens.push(`owner_team: ${rawOwnerTeam ?? "null"}`);
      removed.add("Orphaned ownership (no owner_team)");
    }
    if (!humanInTheLoop) {
      govTokens.push("human_in_the_loop: false");
      removed.add("human_in_the_loop: false");
    }
    if (obj.auditLogging === false) govTokens.push("auditLogging: false");

    findings.push({
      title: isOrphaned
        ? "Orphaned Ownership & Missing Human-in-the-Loop Gate"
        : "Missing Human-in-the-Loop Approval on Write Scopes",
      severity: !humanInTheLoop && hasWriteScope ? "High" : "Medium",
      permissions: govTokens,
      scenario:
        "Without an accountable owner_team or human_in_the_loop confirmation on write actions, risky agent changes run unchecked and incident response stalls.",
      fix: "Assign a named owner_team, enforce human_in_the_loop: true on all state-changing actions, and enable immutable audit logging.",
      owaspTag: "LLM06: Excessive Agency",
      mitreAtlasTag: "AML.T0051: LLM Prompt Injection",
      nistTag: isOrphaned ? "GOVERN 1.7" : "MAP 3.5",
      businessRiskCategory: isOrphaned
        ? "Missing Accountability"
        : "Missing Oversight",
      dataPoints: 0,
      egressPoints: 2,
      credPoints: 2,
      govPoints: 16,
    });
  }

  const clamp25 = (n: number) => Math.max(2, Math.min(25, n));
  const dataScore = clamp25(findings.reduce((s, f) => s + f.dataPoints, 3));
  const egressScore = clamp25(findings.reduce((s, f) => s + f.egressPoints, 3));
  const credScore = clamp25(findings.reduce((s, f) => s + f.credPoints, 3));
  const govScore = clamp25(findings.reduce((s, f) => s + f.govPoints, 3));

  const riskScore = Math.max(
    1,
    Math.min(100, dataScore + egressScore + credScore + govScore)
  );
  const riskLevel = getRiskLevel(riskScore);
  const verdict = getVerdict(riskScore);

  const label =
    identityName ||
    String(obj.displayName || obj.serverName || "Custom Identity Manifest");
  const hasGap = (re: RegExp) => findings.some((f) => re.test(f.title));

  const nhiHygiene: NhiHygiene = {
    ownerTeam: isOrphaned ? null : rawOwnerTeam,
    isOrphaned,
    credentialType,
    tokenTtlMinutes,
    humanInTheLoop,
    hygieneSummary: `${isOrphaned ? "Orphaned owner_team" : `Owned by ${rawOwnerTeam}`} · ${credentialType}${tokenTtlMinutes !== null ? ` (${tokenTtlMinutes}m TTL)` : ""} · human_in_the_loop: ${humanInTheLoop}.`,
  };

  const controlMappings: ControlMapping[] = [
    {
      framework: "OWASP LLM Top 10",
      controlId: "LLM06:2025",
      controlName: "Excessive Agency",
      status: hasGap(/Write|Execution|Human-in-the-Loop/i)
        ? "Gap"
        : findings.length > 0
          ? "Partial"
          : "Pass",
      rationale: hasGap(/Write|Execution|Human-in-the-Loop/i)
        ? "Write/send/exec capabilities or human_in_the_loop: false widen autonomous agency beyond safe boundaries."
        : "No high-impact destructive permissions detected.",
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
      status: isOrphaned || isLongLivedCred ? "Gap" : "Pass",
      rationale: isOrphaned || isLongLivedCred
        ? "Detected orphaned owner_team or long-lived/static credential lifecycle."
        : "Ownership and short-lived credential hygiene look compliant.",
    },
    {
      framework: "NIST AI RMF",
      controlId: "MANAGE 4.1",
      controlName: "Post-Deployment Monitoring",
      status: obj.auditLogging === false ? "Gap" : "Partial",
      rationale:
        obj.auditLogging === false
          ? "auditLogging is explicitly set to false."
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
          owaspTag: f.owaspTag,
          mitreAtlasTag: f.mitreAtlasTag,
          nistTag: f.nistTag,
          businessRiskCategory: f.businessRiskCategory,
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
            owaspTag: "LLM06: Excessive Agency",
            mitreAtlasTag: "AML.T0051: LLM Prompt Injection",
            nistTag: "MANAGE 2.2",
            businessRiskCategory: "Routine Baseline Check",
          },
        ];

  const downscoped = sanitizeCustomManifest(parsed);
  const downscopedJson = JSON.stringify(downscoped, null, 2);
  const retained =
    Array.isArray(downscoped.permissions) && downscoped.permissions.length > 0
      ? (downscoped.permissions as unknown[])
          .filter((x): x is string => typeof x === "string")
          .slice(0, 6)
      : ["Read-only scoped access"];

  return {
    identitySummary: `Heuristic policy scan of "${label}" identified ${findings.length} risk signal${findings.length === 1 ? "" : "s"} across data scope, egress, NHI credential hygiene, and oversight controls.`,
    riskScore,
    riskLevel,
    leastPrivilegeVerdict: verdict,
    blastRadiusSummary:
      riskScore >= 75
        ? "Multiple high-impact flags indicate serious potential for data exposure, unauthorized mutation, or lateral movement if compromised."
        : riskScore >= 40
          ? "Moderate over-privilege detected; tightening egress, credential TTL, and HITL controls will meaningfully cut blast radius."
          : "No severe toxic permission combinations matched static rules. Verify effective tenant bindings before production approval.",
    nhiHygiene,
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
        rationale: isLongLivedCred
          ? `Long-lived/static credential (${credentialType}) exceeds 60m TTL guideline.`
          : "No long-lived static credential flags triggered.",
      },
      {
        dimension: "Governance & Monitoring",
        score: govScore,
        maxScore: 25,
        rationale: isOrphaned || !humanInTheLoop
          ? "Orphaned owner_team, human_in_the_loop: false, or missing audit logs."
          : "Baseline governance fields appear present.",
      },
    ],
    toxicWarnings,
    controlMappings,
    remediation: {
      format: "JSON",
      fileExtension: "json",
      summary:
        "Draft downscoped manifest removing write/send/wildcard permissions, assigning owner_team, switching to oidc_federated_ephemeral (60m TTL), and enforcing human_in_the_loop: true.",
      steps: [
        "Remove any flagged write, delete, send, shell, or wildcard permissions not strictly required.",
        "Assign an accountable owner_team and enable egress allowlisting + webhook HMAC verification.",
        "Replace static keys or client secrets with oidc_federated_ephemeral (token_ttl_minutes <= 60).",
        "Enforce human_in_the_loop: true on state-changing actions and enable immutable audit logging.",
      ],
      snippetLabel: "Draft Downscoped Manifest (JSON)",
      snippet: downscopedJson,
      remediatedManifestJson: downscopedJson,
      removedPermissions:
        removed.size > 0
          ? [...removed]
          : ["Review any implicit tenant-wide bindings manually"],
      retainedPermissions: [
        ...retained,
        "oidc_federated_ephemeral (60m TTL)",
        "human_in_the_loop: true",
      ],
    },
    confidenceNote:
      "Demo Mode heuristic scan of custom JSON. Set GOOGLE_GENERATIVE_AI_API_KEY in .env.local for semantic Gemini evaluation.",
  };
}
