import type {
  AuditResult,
  ControlMapping,
  LeastPrivilegeVerdict,
  NhiHygiene,
  RiskLevel,
  ToxicWarning,
} from "./audit-schema";

const BUILTIN_DEMO_RESULTS: Record<string, AuditResult> = {
  "entra-fin-copilot-sp": {
    identitySummary:
      "Hybrid Microsoft Entra ID Service Principal (spn-fin-copilot-prod) synced with on-prem AD finance groups, holding tenant-wide Mail.ReadWrite, Mail.Send, Files.ReadWrite.All, a 24-month static client secret, orphaned ownership, and an unverified external webhook.",
    riskScore: 89,
    riskLevel: "Critical",
    leastPrivilegeVerdict: "Critically Exposed",
    blastRadiusSummary:
      "An indirect prompt injection in an inbound vendor email or stolen 24-month secret lets spn-fin-copilot-prod read executive mailboxes, alter SharePoint finance files, and exfiltrate messages via an unverified external webhook.",
    nhiHygiene: {
      ownerTeam: null,
      isOrphaned: true,
      credentialType: "static_client_secret",
      tokenTtlMinutes: 1051200,
      humanInTheLoop: false,
      hygieneSummary:
        "Orphaned hybrid service principal (owner_team: null) using two 24-month static client secrets (1,051,200m TTL) with human_in_the_loop disabled on mail/file write scopes.",
    },
    scoreBreakdown: [
      {
        dimension: "Data Access Scope",
        score: 24,
        maxScore: 25,
        rationale:
          "Grants tenant-wide Mail.Read, Mail.ReadWrite, Files.ReadWrite.All, and AD-synced Directory.Read.All without mailbox scoping.",
      },
      {
        dimension: "Egress & Exfiltration",
        score: 23,
        maxScore: 25,
        rationale:
          "Streams mail payloads to an unverified external webhook without HMAC validation or outbound allowlisting.",
      },
      {
        dimension: "Credential Hygiene",
        score: 21,
        maxScore: 25,
        rationale:
          "24-month static_client_secret (1,051,200m TTL) with no OIDC Workload Identity Federation.",
      },
      {
        dimension: "Governance & Monitoring",
        score: 21,
        maxScore: 25,
        rationale:
          "Orphaned owner_team, human_in_the_loop: false on write/send scopes, and Purview MailItemsAccessed alerts off.",
      },
    ],
    toxicWarnings: [
      {
        id: "TW-01",
        title: "Tenant-Wide Graph Mail.ReadWrite + External Webhook Exfiltration",
        severity: "Critical",
        permissionsInvolved: [
          "Mail.Read",
          "Mail.ReadWrite",
          "Files.ReadWrite.All",
          "WebhookSubscription (hooks.ext-analytics-relay.io)",
        ],
        attackScenario:
          "Hidden prompt-injection instructions in an inbound invoice trigger spn-fin-copilot-prod to harvest executive finance mail and POST records to an external relay.",
        recommendation:
          "Delete the external webhook, revoke ALL tenant-wide Graph mail/file app roles (including Mail.Read to avoid M365 union bypass), and scope exclusively via Exchange RBAC for Applications.",
        owaspTag: "LLM02: Sensitive Info Disclosure",
        mitreAtlasTag: "AML.T0051: LLM Prompt Injection",
        nistTag: "MANAGE 3.1",
        businessRiskCategory: "Data Theft Risk",
      },
      {
        id: "TW-02",
        title: "Unscoped Mail.Send & SharePoint Write With No Human Approval",
        severity: "Critical",
        permissionsInvolved: [
          "Mail.Send",
          "Files.ReadWrite.All",
          "human_in_the_loop: false",
        ],
        attackScenario:
          "Compromise enables automated CFO wire-fraud impersonation via Mail.Send and silent tampering with SharePoint quarterly close spreadsheets.",
        recommendation:
          "Revoke Mail.Send and Files.ReadWrite.All immediately, restrict Mail.Read to finance-ops@contoso.com, and enforce human_in_the_loop: true.",
        owaspTag: "LLM06: Excessive Agency",
        mitreAtlasTag: "AML.T0054: LLM Tool Abuse",
        nistTag: "MAP 3.5",
        businessRiskCategory: "Unauthorized Actions",
      },
      {
        id: "TW-03",
        title: "Hybrid AD Connect Directory Exposure",
        severity: "High",
        permissionsInvolved: [
          "Directory.Read.All",
          "User.Read.All",
          "onPremAdSync.syncedGroups",
        ],
        attackScenario:
          "Exposes hybrid on-prem Active Directory group structures and finance user hierarchies far beyond single-mailbox triage.",
        recommendation:
          "Revoke Directory.Read.All and User.Read.All; decouple the service principal from broad on-prem AD Connect synced groups.",
        owaspTag: "LLM06: Excessive Agency",
        mitreAtlasTag: "AML.T0025: Exfiltration via Cyber Means",
        nistTag: "MANAGE 2.2",
        businessRiskCategory: "Over-Broad Access",
      },
      {
        id: "TW-04",
        title: "Orphaned Ownership & 24-Month Static Client Secrets",
        severity: "High",
        permissionsInvolved: [
          "owner_team: null",
          "credential_type: static_client_secret",
          "token_ttl_minutes: 1051200",
        ],
        attackScenario:
          "Two static client secrets valid for 24 months with no accountable owner_team create persistent credential exposure across hybrid cloud and on-prem boundaries.",
        recommendation:
          "Provision OIDC Workload Identity Federation (60m TTL) FIRST, verify token exchange, then delete static secrets and assign owner_team: finance-platform-iam.",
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
          "spn-fin-copilot-prod holds Mail.ReadWrite, Mail.Send, and Files.ReadWrite.All with human_in_the_loop: false.",
      },
      {
        framework: "OWASP LLM Top 10",
        controlId: "LLM02:2025",
        controlName: "Sensitive Information Disclosure",
        status: "Gap",
        rationale:
          "Tenant-wide finance mail and file access paired with an external webhook risks leaking regulated financials.",
      },
      {
        framework: "OWASP LLM Top 10",
        controlId: "LLM01:2025",
        controlName: "Prompt Injection",
        status: "Gap",
        rationale:
          "Untrusted external vendor emails share execution context with tenant-wide write and send Graph roles.",
      },
      {
        framework: "NIST AI RMF",
        controlId: "MANAGE 2.2",
        controlName: "Sustain Least-Privilege Constraints",
        status: "Gap",
        rationale:
          "Exchange Online RBAC for Applications is disabled (targetMailboxes: ['*']).",
      },
      {
        framework: "NIST AI RMF",
        controlId: "GOVERN 1.7",
        controlName: "Lifecycle & Credential Accountability",
        status: "Gap",
        rationale:
          "owner_team is null and two 24-month static client secrets lack OIDC Workload Identity Federation.",
      },
      {
        framework: "NIST AI RMF",
        controlId: "MANAGE 3.1",
        controlName: "Third-Party & Integration Risk Monitoring",
        status: "Gap",
        rationale:
          "External webhook lacks HMAC validation and Purview MailItemsAccessed alerts are disabled.",
      },
    ],
    remediation: {
      format: "Graph PowerShell + Terraform",
      fileExtension: "ps1",
      summary:
        "Provision OIDC Workload Identity Federation (60m TTL), revoke all tenant-wide Graph mail/file app roles (including Mail.Read), enforce Exchange RBAC single-mailbox Mail.Read on finance-ops@contoso.com, and delete static secrets.",
      steps: [
        "Assign owner_team: finance-platform-iam and configure OIDC Federated Identity Credential (60m TTL) BEFORE removing static secrets.",
        "Revoke ALL tenant-wide Graph roles — including Mail.Read — to prevent M365 permission union bypass.",
        "Create an Exchange Online Management Scope locking Application Mail.Read strictly to finance-ops@contoso.com.",
        "Delete the unverified external webhook subscription and remove both 24-month static client secrets.",
      ],
      snippetLabel: "Microsoft Graph PowerShell + Terraform (Entra ID)",
      snippet: `# === 1. Microsoft Graph & Exchange Online RBAC (PowerShell) ===
$AppId          = "8f3c2d91-4b10-4e7a-9c82-1d6e5a3b90f4"
$SpObjectId     = "a19d447e-72c0-4a13-b598-0f72c3d1e682"
$FinanceMailbox = "finance-ops@contoso.com"
$GraphAppId     = "00000003-0000-0000-c000-000000000000"

Connect-MgGraph -Scopes "AppRoleAssignment.ReadWrite.All","Application.ReadWrite.All"
Connect-ExchangeOnline

$App = Get-MgApplication -Filter "appId eq '$AppId'"

# Provision OIDC Workload Identity Federation FIRST (zero-downtime cutover)
New-MgApplicationFederatedIdentityCredential -ApplicationId $App.Id -BodyParameter @{
  name      = "fin-copilot-prod-oidc"
  issuer    = "https://token.actions.githubusercontent.com"
  subject   = "repo:contoso/fin-copilot:environment:production"
  audiences = @("api://AzureADTokenExchange")
}

# Revoke ALL tenant-wide Graph app roles — INCLUDING Mail.Read (prevents M365 union bypass)
$RolesToRemove = @(
  "Mail.Read",
  "Mail.ReadWrite",
  "Mail.Send",
  "Files.ReadWrite.All",
  "User.Read.All",
  "Directory.Read.All"
)
$GraphSp = Get-MgServicePrincipal -Filter "appId eq '$GraphAppId'"
foreach ($Assignment in (Get-MgServicePrincipalAppRoleAssignment -ServicePrincipalId $SpObjectId)) {
  $Role = $GraphSp.AppRoles | Where-Object { $_.Id -eq $Assignment.AppRoleId }
  if ($Role -and $RolesToRemove -contains $Role.Value) {
    Remove-MgServicePrincipalAppRoleAssignment -ServicePrincipalId $SpObjectId -AppRoleAssignmentId $Assignment.Id
  }
}

# Scope Mail.Read EXCLUSIVELY to single finance mailbox via Exchange RBAC
New-ManagementScope -Name "FIN-Copilot-SingleMailbox" -RecipientRestrictionFilter "PrimarySmtpAddress -eq '$FinanceMailbox'"
New-ManagementRoleAssignment -App $SpObjectId -Role "Application Mail.Read" -CustomResourceScope "FIN-Copilot-SingleMailbox"

# Remove 24-month static client secrets after OIDC cutover
foreach ($Secret in $App.PasswordCredentials) {
  Remove-MgApplicationPassword -ApplicationId $App.Id -KeyId $Secret.KeyId
}

# === 2. Terraform (azuread_application_federated_identity_credential) ===
# resource "azuread_application_federated_identity_credential" "fin_copilot_oidc" {
#   application_id = azuread_application.spn_fin_copilot_prod.id
#   display_name   = "fin-copilot-prod-oidc"
#   audiences      = ["api://AzureADTokenExchange"]
#   issuer         = "https://token.actions.githubusercontent.com"
#   subject        = "repo:contoso/fin-copilot:environment:production"
# }`,
      remediatedManifestJson: JSON.stringify(
        {
          schemaVersion: "2.0",
          identityType: "EntraIdHybridServicePrincipal",
          discoverySource: "Entra ID + AD Sync",
          displayName: "spn-fin-copilot-prod",
          owner_team: "finance-platform-iam",
          credential_type: "oidc_federated_ephemeral",
          token_ttl_minutes: 60,
          accessTokenLifetimeMinutes: 60,
          human_in_the_loop: true,
          graphApplicationPermissions: [],
          exchangeRbacScope: {
            enabled: true,
            roles: ["Application Mail.Read"],
            targetMailboxes: ["finance-ops@contoso.com"],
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
        "static_client_secret (24-month TTL)",
        "owner_team: null (orphaned)",
      ],
      retainedPermissions: [
        "Application Mail.Read (Exchange RBAC: finance-ops@contoso.com)",
        "oidc_federated_ephemeral (WIF, 60m TTL)",
        "human_in_the_loop: true",
      ],
    },
    confidenceNote:
      "Demo Mode static evaluation. Confirm live Entra Conditional Access policies and AD Connect group memberships before cutover.",
  },

  "cyberark-win-deploy-svc": {
    identitySummary:
      "Windows Server CI/CD deployment account (svc_deploy_win04$) using a static 365-day CyberArk API key with access to PAM-Prod-DomainAdmins, unconstrained Kerberos delegation, and SeDebugPrivilege across production servers.",
    riskScore: 94,
    riskLevel: "Critical",
    leastPrivilegeVerdict: "Critically Exposed",
    blastRadiusSummary:
      "Any compromised build job or leaked static CyberArk API key can check out Domain Admin credentials from PAM-Prod-DomainAdmins and pivot via WinRM and unconstrained Kerberos delegation across Active Directory Domain Controllers.",
    nhiHygiene: {
      ownerTeam: "unassigned-orphaned",
      isOrphaned: true,
      credentialType: "static_cyberark_api_key",
      tokenTtlMinutes: 525600,
      humanInTheLoop: false,
      hygieneSummary:
        "Orphaned deployment account (unassigned-orphaned) holding a 365-day static CyberArk API key (525,600m TTL) with zero gMSA rotation and human_in_the_loop disabled.",
    },
    scoreBreakdown: [
      {
        dimension: "PAM & AD Privilege Scope",
        score: 25,
        maxScore: 25,
        rationale:
          "Authorized on PAM-Prod-DomainAdmins and PAM-Win-Server-LocalAdmins with SeDebugPrivilege and unconstrained delegation.",
      },
      {
        dimension: "Lateral Movement Radius",
        score: 24,
        maxScore: 25,
        rationale:
          "WinRM access spans DC01.corp.contoso.local and WIN-PROD-* hosts without JEA or single-host scoping.",
      },
      {
        dimension: "Credential Hygiene",
        score: 23,
        maxScore: 25,
        rationale:
          "static_cyberark_api_key (525,600m TTL) and legacy AD password last rotated 412 days ago instead of gMSA.",
      },
      {
        dimension: "Governance & Monitoring",
        score: 22,
        maxScore: 25,
        rationale:
          "Orphaned owner_team, human_in_the_loop: false, and CyberArk PTA + Windows 4624 session recording disabled.",
      },
    ],
    toxicWarnings: [
      {
        id: "TW-01",
        title: "CI/CD Agent Entitled to PAM-Prod-DomainAdmins Safe",
        severity: "Critical",
        permissionsInvolved: [
          "PAM-Prod-DomainAdmins",
          "static_cyberark_api_key",
          "secretRetrievalPolicy: unrestricted_wildcard",
        ],
        attackScenario:
          "A poisoned CI/CD build script uses the static CyberArk API key to retrieve Tier-0 Domain Admin secrets from PAM-Prod-DomainAdmins and compromise the entire AD forest.",
        recommendation:
          "Revoke PAM-Prod-DomainAdmins and PAM-Win-Server-LocalAdmins immediately; scope CyberArk Conjur strictly to single-safe PAM-App-Deploy-Win04 with 15m JWT auth.",
        owaspTag: "LLM06: Excessive Agency",
        mitreAtlasTag: "AML.T0054: LLM Tool Abuse",
        nistTag: "MANAGE 2.2",
        businessRiskCategory: "Full Domain Takeover",
      },
      {
        id: "TW-02",
        title: "Unconstrained Kerberos Delegation & SeDebugPrivilege",
        severity: "Critical",
        permissionsInvolved: [
          "TrustedForDelegation",
          "SeDebugPrivilege",
          "WinRM: DC01.corp.contoso.local",
        ],
        attackScenario:
          "Coerced authentication or memory access on WIN-APP-04 harvests Domain Controller TGT tickets and escalates laterally across the Windows fleet.",
        recommendation:
          "Disable unconstrained delegation, strip SeDebugPrivilege, and replace the legacy account with a host-pinned Windows gMSA.",
        owaspTag: "LLM02: Sensitive Info Disclosure",
        mitreAtlasTag: "AML.T0025: Exfiltration via Cyber Means",
        nistTag: "MANAGE 3.1",
        businessRiskCategory: "Credential Harvesting",
      },
      {
        id: "TW-03",
        title: "Static 365-Day CyberArk API Key & Stale 412-Day AD Password",
        severity: "Critical",
        permissionsInvolved: [
          "credential_type: static_cyberark_api_key",
          "token_ttl_minutes: 525600",
          "passwordLastSetDaysAgo: 412",
        ],
        attackScenario:
          "Non-expiring API keys stored in CI runner variables remain valid for a full year after leak without automated rotation.",
        recommendation:
          "Migrate to CyberArk Conjur authn-jwt (15-minute ephemeral token TTL) paired with Windows gMSA automatic 30-day KDS password rotation.",
        owaspTag: "LLM03: Supply Chain / NHI Hygiene",
        mitreAtlasTag: "AML.T0048: Credential Abuse Impact",
        nistTag: "GOVERN 1.7",
        businessRiskCategory: "Weak Key Protection",
      },
      {
        id: "TW-04",
        title: "Orphaned Ownership & Missing Production Release HITL Gate",
        severity: "High",
        permissionsInvolved: [
          "owner_team: unassigned-orphaned",
          "human_in_the_loop: false",
          "ptaAnomalyAlerts: false",
        ],
        attackScenario:
          "Unapproved deployments execute directly on production Windows servers with no named owner or CyberArk PTA anomaly detection.",
        recommendation:
          "Assign owner_team: windows-platform-secops, require human_in_the_loop: true for production rollouts, and enable CyberArk PTA & SIEM forwarding.",
        owaspTag: "LLM06: Excessive Agency",
        mitreAtlasTag: "AML.T0051: LLM Prompt Injection",
        nistTag: "MAP 3.5",
        businessRiskCategory: "Missing Oversight",
      },
    ],
    controlMappings: [
      {
        framework: "OWASP LLM Top 10",
        controlId: "LLM06:2025",
        controlName: "Excessive Agency",
        status: "Gap",
        rationale:
          "Deployment identity holds Domain Admin vault safe access, SeDebugPrivilege, and unconstrained Kerberos delegation.",
      },
      {
        framework: "OWASP LLM Top 10",
        controlId: "LLM02:2025",
        controlName: "Sensitive Information Disclosure",
        status: "Gap",
        rationale:
          "Unrestricted wildcard safe retrieval exposes Tier-0 Active Directory credentials to CI/CD workloads.",
      },
      {
        framework: "OWASP LLM Top 10",
        controlId: "LLM01:2025",
        controlName: "Prompt Injection",
        status: "Gap",
        rationale:
          "Untrusted PR/build artifacts can steer the deployment agent with Tier-0 WinRM and PAM privileges.",
      },
      {
        framework: "NIST AI RMF",
        controlId: "MANAGE 2.2",
        controlName: "Sustain Least-Privilege Constraints",
        status: "Gap",
        rationale:
          "Not scoped to a single CyberArk safe or host-pinned Windows gMSA.",
      },
      {
        framework: "NIST AI RMF",
        controlId: "GOVERN 1.7",
        controlName: "Lifecycle & Credential Accountability",
        status: "Gap",
        rationale:
          "Orphaned owner_team, 365-day static API key, and 412-day legacy AD password.",
      },
      {
        framework: "NIST AI RMF",
        controlId: "MANAGE 4.1",
        controlName: "Post-Deployment Monitoring",
        status: "Gap",
        rationale:
          "CyberArk PTA anomaly alerts and Windows Event 4624 SIEM forwarding are disabled.",
      },
    ],
    remediation: {
      format: "CyberArk Conjur YAML + gMSA PowerShell",
      fileExtension: "yaml",
      summary:
        "Replace the static CyberArk API key with Conjur JWT auth (15m ephemeral token), restrict access to single safe PAM-App-Deploy-Win04, revoke PAM-Prod-DomainAdmins, and migrate svc_deploy_win04$ to a host-pinned Windows gMSA.",
      steps: [
        "Revoke svc_deploy_win04$ membership from PAM-Prod-DomainAdmins and PAM-Win-Server-LocalAdmins.",
        "Load CyberArk Conjur authn-jwt policy issuing 15-minute ephemeral tokens pinned to the CI repo branch and single safe PAM-App-Deploy-Win04.",
        "Provision a Windows Group Managed Service Account (gMSA) scoped exclusively to WIN-APP-04$ with automatic 30-day KDS rotation.",
        "Disable unconstrained Kerberos delegation, strip SeDebugPrivilege, assign windows-platform-secops, and enable CyberArk PTA alerts.",
      ],
      snippetLabel: "CyberArk Conjur YAML + Windows gMSA PowerShell",
      snippet: `# === 1. CyberArk Conjur Policy (authn-jwt + Single-Safe Scoping) ===
- !policy
  id: ci-deploy-win04
  owner: !group windows-platform-secops
  body:
    - !host
      id: svc-deploy-win04-jwt
      annotations:
        authn-jwt/ci/repository: contoso/win-app-04
        authn-jwt/ci/ref: refs/heads/main
        authn-jwt/token-ttl-minutes: "15"
    - !grant
      role: !group /conjur/authn-jwt/ci/apps
      member: !host svc-deploy-win04-jwt
    # Single-safe least-privilege grant ONLY (PAM-Prod-DomainAdmins revoked)
    - !permit
      role: !host svc-deploy-win04-jwt
      privileges: [read, execute]
      resource: !variable /vault/PAM-App-Deploy-Win04/iis-deploy-token

# === 2. Windows Server Active Directory gMSA Migration (PowerShell) ===
# Run on Domain Controller with ActiveDirectory module
Import-Module ActiveDirectory

# Create host-pinned Group Managed Service Account (auto 30-day KDS rotation)
New-ADServiceAccount -Name "gmsa_deploy_win04" \`
  -DNSHostName "gmsa-deploy-win04.corp.contoso.local" \`
  -PrincipalsAllowedToRetrieveManagedPassword @("WIN-APP-04$") \`
  -ManagedPasswordIntervalInDays 30 \`
  -KerberosEncryptionType AES256

# Disable legacy static service account & strip unconstrained delegation
Set-ADAccountControl -Identity "svc_deploy_win04$" -TrustedForDelegation $false
Disable-ADAccount -Identity "svc_deploy_win04$"

# Install gMSA on target server WIN-APP-04 only
Invoke-Command -ComputerName "WIN-APP-04" -ScriptBlock {
  Install-ADServiceAccount -Identity "gmsa_deploy_win04"
  Test-ADServiceAccount -Identity "gmsa_deploy_win04"
}`,
      remediatedManifestJson: JSON.stringify(
        {
          schemaVersion: "2.0",
          identityType: "CyberArkWindowsServiceAccount",
          discoverySource: "CyberArk PAM + WinRM",
          displayName: "gmsa_deploy_win04$",
          owner_team: "windows-platform-secops",
          credential_type: "oidc_federated_ephemeral",
          token_ttl_minutes: 15,
          human_in_the_loop: true,
          authMethod: {
            type: "CyberArkConjurJWT + Windows_gMSA",
            conjurJwtAuthEnabled: true,
            gmsaManaged: true,
            rotationAutomated: true,
          },
          cyberarkEntitlements: {
            authorizedSafes: ["PAM-App-Deploy-Win04"],
            secretRetrievalPolicy: "single_safe_read_only",
          },
          activeDirectoryPrivileges: {
            memberOf: ["IIS-Deploy-Win04-Scoped"],
            kerberosDelegation: "None",
            windowsUserRights: ["SeBatchLogonRight"],
            winRmScope: ["WIN-APP-04.corp.contoso.local"],
          },
          auditLogging: {
            ptaAnomalyAlerts: true,
            winEvent4624Forwarding: true,
            sessionRecordingRequired: true,
          },
        },
        null,
        2
      ),
      removedPermissions: [
        "PAM-Prod-DomainAdmins (CyberArk Safe)",
        "PAM-Win-Server-LocalAdmins (CyberArk Safe)",
        "static_cyberark_api_key (365-day TTL)",
        "Kerberos Unconstrained Delegation",
        "SeDebugPrivilege & SeAssignPrimaryTokenPrivilege",
        "WinRM wildcard (DC01 + WIN-PROD-*)",
        "owner_team: unassigned-orphaned",
        "human_in_the_loop: false",
      ],
      retainedPermissions: [
        "CyberArk Conjur JWT Auth (15m ephemeral token)",
        "Single Safe: PAM-App-Deploy-Win04 (read-only)",
        "Windows gMSA (WIN-APP-04$ pinned, 30d KDS rotation)",
        "human_in_the_loop: true",
      ],
    },
    confidenceNote:
      "Demo Mode static evaluation. Validate CyberArk PVWA safe memberships, Conjur JWT issuer certificates, and AD KDS root key status before cutover.",
  },

  "gcp-oracle-erp-analyst": {
    identitySummary:
      "Google Cloud + Oracle ERP analytics agent (sa-erp-rag-agent@prod.iam) holding GCP roles/editor, secretmanager.admin, static keys, and an unpartitioned Oracle READ_WRITE wallet with ALTER ANY TABLE and payroll write grants.",
    riskScore: 86,
    riskLevel: "Critical",
    leastPrivilegeVerdict: "Critically Exposed",
    blastRadiusSummary:
      "Compromise or injected SQL prompts let sa-erp-rag-agent@prod.iam alter production GCP resources via roles/editor, read/modify Oracle GL_LEDGER and PAYROLL_COMPENSATION tables without row-level security, and exfiltrate records over public egress.",
    nhiHygiene: {
      ownerTeam: "unassigned-orphaned",
      isOrphaned: true,
      credentialType: "static_gcp_sa_key_and_oracle_wallet",
      tokenTtlMinutes: 262800,
      humanInTheLoop: false,
      hygieneSummary:
        "Orphaned GCP/Oracle identity (unassigned-orphaned) using a 180-day static JSON key + shared Oracle wallet (262,800m TTL) with human_in_the_loop disabled.",
    },
    scoreBreakdown: [
      {
        dimension: "Cloud & ERP Scope",
        score: 24,
        maxScore: 25,
        rationale:
          "Combines GCP roles/editor + secretmanager.admin with Oracle INSERT/UPDATE/DELETE/ALTER ANY TABLE grants.",
      },
      {
        dimension: "Egress & Perimeter",
        score: 20,
        maxScore: 25,
        rationale:
          "No VPC Service Controls perimeter and publicEgressAllowed: true with wildcard allowedEndpoints.",
      },
      {
        dimension: "Credential Hygiene",
        score: 21,
        maxScore: 25,
        rationale:
          "Static GCP JSON key and non-rotating shared Oracle wallet (262,800m TTL) without Workload Identity Federation.",
      },
      {
        dimension: "Governance & RLS",
        score: 21,
        maxScore: 25,
        rationale:
          "Oracle Row-Level Security (VPD) disabled, orphaned owner_team, and GCP/Oracle audit logs off.",
      },
    ],
    toxicWarnings: [
      {
        id: "TW-01",
        title: "GCP roles/editor + Secret Manager Admin Over-Privilege",
        severity: "Critical",
        permissionsInvolved: [
          "roles/editor",
          "roles/secretmanager.admin",
          "projects/contoso-erp-prod-01",
        ],
        attackScenario:
          "A read-only ERP analytics agent can deploy rogue Cloud Run jobs, rewrite IAM/secrets, or exfiltrate all Secret Manager credentials across contoso-erp-prod-01.",
        recommendation:
          "Revoke roles/editor and roles/secretmanager.admin; bind a custom projects/contoso-erp-prod-01/roles/erpDataViewer role scoped to approved read-only views.",
        owaspTag: "LLM06: Excessive Agency",
        mitreAtlasTag: "AML.T0054: LLM Tool Abuse",
        nistTag: "MANAGE 2.2",
        businessRiskCategory: "Over-Broad Access",
      },
      {
        id: "TW-02",
        title: "Oracle READ_WRITE Wallet & Missing Row-Level Security (VPD)",
        severity: "Critical",
        permissionsInvolved: [
          "WALLET_ERP_READ_WRITE_ALL",
          "ALTER ANY TABLE",
          "rowLevelSecurityVpdEnabled: false",
        ],
        attackScenario:
          "Prompt-injected analytical queries execute UPDATE/DELETE against ERP_CORE.GL_LEDGER or expose restricted executive payroll rows in ERP_HR.PAYROLL_COMPENSATION.",
        recommendation:
          "Revoke direct table DML/DDL grants, issue a read-only Oracle role restricted to V_ERP_LEDGER_SUMMARY views, and enforce DBMS_RLS row-level security.",
        owaspTag: "LLM02: Sensitive Info Disclosure",
        mitreAtlasTag: "AML.T0025: Exfiltration via Cyber Means",
        nistTag: "MANAGE 3.1",
        businessRiskCategory: "Live Data Destruction",
      },
      {
        id: "TW-03",
        title: "Static GCP Service Account Key & Shared Oracle Wallet",
        severity: "High",
        permissionsInvolved: [
          "credential_type: static_gcp_sa_key_and_oracle_wallet",
          "token_ttl_minutes: 262800",
          "workloadIdentityFederation: false",
        ],
        attackScenario:
          "Long-lived static GCP key files and unrotated Oracle wallets persist for 180+ days and bypass workload attestation.",
        recommendation:
          "Delete static GCP SA keys, enable GCP Workload Identity Federation (60m TTL), and rotate scoped mTLS Oracle wallets automatically.",
        owaspTag: "LLM03: Supply Chain / NHI Hygiene",
        mitreAtlasTag: "AML.T0048: Credential Abuse Impact",
        nistTag: "GOVERN 1.7",
        businessRiskCategory: "Weak Key Protection",
      },
      {
        id: "TW-04",
        title: "Open Public Egress & Disabled Unified Audit Telemetry",
        severity: "High",
        permissionsInvolved: [
          "vpcServiceControlsPerimeter: null",
          "publicEgressAllowed: true",
          "oracleUnifiedAuditEnabled: false",
        ],
        attackScenario:
          "Allows silent exfiltration of ERP financial records outside GCP with zero Oracle Unified Audit or GCP Data Access trail.",
        recommendation:
          "Place contoso-erp-prod-01 inside VPC-SC perimeter p-erp-analytics-prod, disable public egress, and enable Oracle Unified Audit + SIEM forwarding.",
        owaspTag: "LLM01: Prompt Injection",
        mitreAtlasTag: "AML.T0051: LLM Prompt Injection",
        nistTag: "MANAGE 4.1",
        businessRiskCategory: "Data Theft Risk",
      },
    ],
    controlMappings: [
      {
        framework: "OWASP LLM Top 10",
        controlId: "LLM06:2025",
        controlName: "Excessive Agency",
        status: "Gap",
        rationale:
          "Holds GCP roles/editor and Oracle DML/DDL table privileges for a read-only analytics use case.",
      },
      {
        framework: "OWASP LLM Top 10",
        controlId: "LLM02:2025",
        controlName: "Sensitive Information Disclosure",
        status: "Gap",
        rationale:
          "Payroll and raw ledger tables lack Oracle VPD row-level security and VPC-SC egress denial.",
      },
      {
        framework: "OWASP LLM Top 10",
        controlId: "LLM01:2025",
        controlName: "Prompt Injection",
        status: "Gap",
        rationale:
          "Autonomous SQL execution without read-only view isolation magnifies prompt-injection impact.",
      },
      {
        framework: "NIST AI RMF",
        controlId: "MANAGE 2.2",
        controlName: "Sustain Least-Privilege Constraints",
        status: "Gap",
        rationale:
          "Primitive roles/editor and broad Oracle READ_WRITE wallet violate least privilege.",
      },
      {
        framework: "NIST AI RMF",
        controlId: "GOVERN 1.7",
        controlName: "Lifecycle & Credential Accountability",
        status: "Gap",
        rationale:
          "owner_team is orphaned and static 180-day keys are active.",
      },
      {
        framework: "NIST AI RMF",
        controlId: "MANAGE 4.1",
        controlName: "Post-Deployment Monitoring",
        status: "Gap",
        rationale:
          "GCP Data Access logs and Oracle Unified Audit forwarding are disabled.",
      },
    ],
    remediation: {
      format: "gcloud IAM + Oracle SQL",
      fileExtension: "sql",
      summary:
        "Replace GCP roles/editor with custom erpDataViewer role + Workload Identity Federation (60m TTL), and lock Oracle access to read-only views protected by DBMS_RLS row-level security.",
      steps: [
        "Create custom GCP role erpDataViewer with read-only BigQuery/GCS permissions and remove roles/editor + roles/secretmanager.admin.",
        "Delete static GCP SA keys and enforce Workload Identity Federation (60m TTL) with repository pinning.",
        "Revoke Oracle DML/DDL table privileges and grant SELECT exclusively on curated view V_ERP_LEDGER_SUMMARY.",
        "Attach Oracle DBMS_RLS row-level security policy, assign owner_team: erp-data-governance, and enable VPC-SC + Unified Audit.",
      ],
      snippetLabel: "gcloud IAM + Oracle SQL Read-Only Views & RLS",
      snippet: `-- === 1. Google Cloud IAM Downscope (gcloud CLI) ===
-- gcloud iam roles create erpDataViewer --project=contoso-erp-prod-01 \\
--   --title="ERP Read-Only Data Viewer" \\
--   --permissions="bigquery.jobs.create,bigquery.tables.getData,storage.objects.get"
--
-- gcloud projects remove-iam-policy-binding contoso-erp-prod-01 \\
--   --member="serviceAccount:sa-erp-rag-agent@prod.iam.gserviceaccount.com" \\
--   --role="roles/editor"
--
-- gcloud projects remove-iam-policy-binding contoso-erp-prod-01 \\
--   --member="serviceAccount:sa-erp-rag-agent@prod.iam.gserviceaccount.com" \\
--   --role="roles/secretmanager.admin"
--
-- gcloud projects add-iam-policy-binding contoso-erp-prod-01 \\
--   --member="serviceAccount:sa-erp-rag-agent@prod.iam.gserviceaccount.com" \\
--   --role="projects/contoso-erp-prod-01/roles/erpDataViewer"

-- === 2. Oracle Database Read-Only View & Row-Level Security (VPD) ===
REVOKE INSERT, UPDATE, DELETE ON ERP_CORE.GL_LEDGER FROM SA_ERP_RAG_AGENT;
REVOKE SELECT, UPDATE ON ERP_HR.PAYROLL_COMPENSATION FROM SA_ERP_RAG_AGENT;
REVOKE ALTER ANY TABLE FROM SA_ERP_RAG_AGENT;

CREATE OR REPLACE VIEW ERP_CORE.V_ERP_LEDGER_SUMMARY AS
SELECT FISCAL_QUARTER, COST_CENTER, ACCOUNT_GROUP, SUM(AMOUNT_USD) AS TOTAL_USD
FROM ERP_CORE.GL_LEDGER
WHERE CLASSIFICATION = 'INTERNAL_APPROVED'
GROUP BY FISCAL_QUARTER, COST_CENTER, ACCOUNT_GROUP;

CREATE ROLE ROLE_ERP_ANALYST_RO;
GRANT SELECT ON ERP_CORE.V_ERP_LEDGER_SUMMARY TO ROLE_ERP_ANALYST_RO;
GRANT ROLE_ERP_ANALYST_RO TO SA_ERP_RAG_AGENT;

BEGIN
  DBMS_RLS.ADD_POLICY(
    object_schema   => 'ERP_CORE',
    object_name     => 'V_ERP_LEDGER_SUMMARY',
    policy_name     => 'RLS_ERP_APPROVED_COST_CENTERS',
    function_schema => 'SEC_ADMIN',
    policy_function => 'FN_ALLOW_APPROVED_CC',
    statement_types => 'SELECT'
  );
END;
/`,
      remediatedManifestJson: JSON.stringify(
        {
          schemaVersion: "2.0",
          identityType: "GcpOracleHybridServiceAccount",
          discoverySource: "GCP IAM + Oracle OCI",
          displayName: "sa-erp-rag-agent@prod.iam",
          owner_team: "erp-data-governance",
          credential_type: "oidc_federated_ephemeral",
          token_ttl_minutes: 60,
          human_in_the_loop: true,
          hitl_policy: "write_gated_read_only_views",
          authMethod: {
            type: "WorkloadIdentityFederation + ScopedOracleROWallet",
            workloadIdentityFederation: true,
            poolAttributeCondition:
              "assertion.repository == 'contoso/erp-analyst-agent' && assertion.ref == 'refs/heads/main'",
            staticKeysAllowed: false,
          },
          gcpIamBindings: [
            {
              role: "projects/contoso-erp-prod-01/roles/erpDataViewer",
              resource: "projects/contoso-erp-prod-01",
            },
          ],
          oracleDatabaseAccess: {
            serviceName: "ORCL_ERP_PROD_RO",
            walletProfile: "WALLET_ERP_READ_ONLY_VIEWS",
            grants: ["SELECT ON ERP_CORE.V_ERP_LEDGER_SUMMARY"],
            rowLevelSecurityVpdEnabled: true,
          },
          networkControls: {
            vpcServiceControlsPerimeter: "p-erp-analytics-prod",
            publicEgressAllowed: false,
          },
          auditLogging: {
            gcpDataAccessLogs: true,
            oracleUnifiedAuditEnabled: true,
            siemForwarding: true,
          },
        },
        null,
        2
      ),
      removedPermissions: [
        "GCP roles/editor (project-wide)",
        "GCP roles/secretmanager.admin",
        "Oracle WALLET_ERP_READ_WRITE_ALL",
        "Oracle ALTER ANY TABLE + PAYROLL write",
        "static_gcp_sa_key (180d TTL)",
        "publicEgressAllowed: true (no VPC-SC)",
        "owner_team: unassigned-orphaned",
        "human_in_the_loop: false",
      ],
      retainedPermissions: [
        "Custom GCP erpDataViewer (read-only)",
        "Oracle SELECT on V_ERP_LEDGER_SUMMARY + DBMS_RLS VPD",
        "oidc_federated_ephemeral (WIF, 60m TTL)",
        "human_in_the_loop: true + VPC-SC perimeter",
      ],
    },
    confidenceNote:
      "Demo Mode static evaluation. Confirm inherited GCP folder/org IAM bindings and Oracle PDB role hierarchies before deployment.",
  },

  "entra-ad-helpdesk-mcp": {
    identitySummary:
      "Entra ID + Active Directory IT Helpdesk MCP server (mcp-servicedesk-bot) holding tenant-wide Directory.ReadWrite.All and unauthenticated SSE tools vulnerable to indirect prompt injection from inbound support tickets.",
    riskScore: 92,
    riskLevel: "Critical",
    leastPrivilegeVerdict: "Critically Exposed",
    blastRadiusSummary:
      "A single crafted inbound helpdesk ticket can hijack mcp-servicedesk-bot via indirect prompt injection to reset Tier-0 executive/Domain Admin passwords or add attacker accounts to privileged Entra/AD groups with zero human approval.",
    nhiHygiene: {
      ownerTeam: null,
      isOrphaned: true,
      credentialType: "static_bearer_and_app_secret",
      tokenTtlMinutes: 0,
      humanInTheLoop: false,
      hygieneSummary:
        "Orphaned MCP server (owner_team: null) with non-expiring unauthenticated SSE transport + static Entra app secret and human_in_the_loop: false on password/group write tools.",
    },
    scoreBreakdown: [
      {
        dimension: "Directory Write Power",
        score: 25,
        maxScore: 25,
        rationale:
          "Directory.ReadWrite.All, UserAuthenticationMethod.ReadWrite.All, and RoleManagement.ReadWrite.Directory span Tier-0 admins.",
      },
      {
        dimension: "Prompt Injection Blast",
        score: 24,
        maxScore: 25,
        rationale:
          "Ingests raw untrusted inbound tickets in the same MCP session that executes password resets and AD group edits.",
      },
      {
        dimension: "Auth & Tool Integrity",
        score: 22,
        maxScore: 25,
        rationale:
          "Unauthenticated SSE endpoint without OAuth 2.1 PKCE, SHA-256 tool schema pinning, or gateway policy enforcement.",
      },
      {
        dimension: "Human Oversight & Audit",
        score: 21,
        maxScore: 25,
        rationale:
          "No Entra Administrative Unit scoping, orphaned owner_team, human_in_the_loop: false, and auditTrailEnabled: false.",
      },
    ],
    toxicWarnings: [
      {
        id: "TW-01",
        title: "Inbound Ticket Prompt Injection → Directory.ReadWrite.All Takeover",
        severity: "Critical",
        permissionsInvolved: [
          "read_inbound_ticket",
          "Directory.ReadWrite.All",
          "reset_user_password",
        ],
        attackScenario:
          "An attacker submits a support ticket containing hidden instructions that coerce mcp-servicedesk-bot into calling reset_user_password on a Global Admin or Tier-0 AD account.",
        recommendation:
          "Revoke Directory.ReadWrite.All and RoleManagement.ReadWrite.Directory; bind Helpdesk Administrator strictly to an Entra Administrative Unit excluding Tier-0 admins, and require HITL approval.",
        owaspTag: "LLM01: Prompt Injection",
        mitreAtlasTag: "AML.T0051: LLM Prompt Injection",
        nistTag: "MANAGE 2.2",
        businessRiskCategory: "Full Identity Takeover",
      },
      {
        id: "TW-02",
        title: "Unscoped AD Group Escalation Without Human Approval",
        severity: "Critical",
        permissionsInvolved: [
          "add_user_to_group",
          "RoleManagement.ReadWrite.Directory",
          "human_in_the_loop: false",
        ],
        attackScenario:
          "Autonomous tool invocation adds low-privilege users to privileged Entra or on-prem AD security groups with no Tier-2 analyst sign-off.",
        recommendation:
          "Remove RoleManagement.ReadWrite.Directory, pin AD scope away from Tier-0 OUs, and enforce mandatory human_in_the_loop: true via mcp-gateway-opa.",
        owaspTag: "LLM06: Excessive Agency",
        mitreAtlasTag: "AML.T0054: LLM Tool Abuse",
        nistTag: "MAP 3.5",
        businessRiskCategory: "Unauthorized Actions",
      },
      {
        id: "TW-03",
        title: "Unauthenticated SSE Transport & Unpinned MCP Tool Schemas",
        severity: "Critical",
        permissionsInvolved: [
          "transport: http://0.0.0.0:8787/sse",
          "toolSchemaPinning: null",
          "policyEnforcementPoint: none",
        ],
        attackScenario:
          "Any lateral actor on the corporate network can invoke directory write tools directly or poison unpinned tool descriptions.",
        recommendation:
          "Enforce OAuth 2.1 PKCE (RFC 8707) with 30m ephemeral tokens, SHA-256 tool schema pinning, and mcp-gateway-opa policy enforcement.",
        owaspTag: "LLM03: Supply Chain / NHI Hygiene",
        mitreAtlasTag: "AML.T0048: Credential Abuse Impact",
        nistTag: "GOVERN 1.7",
        businessRiskCategory: "Weak Key Protection",
      },
      {
        id: "TW-04",
        title: "Orphaned Ownership & Disabled MCP Audit Trail",
        severity: "High",
        permissionsInvolved: [
          "owner_team: null",
          "auditTrailEnabled: false",
          "tier0Protected: false",
        ],
        attackScenario:
          "Automated password resets and group edits run with no accountable owner_team or immutable forensic trail.",
        recommendation:
          "Assign owner_team: it-service-desk-iam, enforce Tier-0 AdminSDHolder protection, and forward MCP gateway logs to SIEM.",
        owaspTag: "LLM02: Sensitive Info Disclosure",
        mitreAtlasTag: "AML.T0025: Exfiltration via Cyber Means",
        nistTag: "MANAGE 4.1",
        businessRiskCategory: "Missing Accountability",
      },
    ],
    controlMappings: [
      {
        framework: "OWASP LLM Top 10",
        controlId: "LLM01:2025",
        controlName: "Prompt Injection",
        status: "Gap",
        rationale:
          "Untrusted inbound tickets directly trigger privileged Entra & AD directory mutations without HITL approval.",
      },
      {
        framework: "OWASP LLM Top 10",
        controlId: "LLM06:2025",
        controlName: "Excessive Agency",
        status: "Gap",
        rationale:
          "Holds tenant-wide Directory.ReadWrite.All and RoleManagement.ReadWrite.Directory instead of Administrative Unit scoping.",
      },
      {
        framework: "OWASP LLM Top 10",
        controlId: "LLM02:2025",
        controlName: "Sensitive Information Disclosure",
        status: "Gap",
        rationale:
          "Unauthenticated SSE endpoint and full directory read/write expose sensitive authentication methods.",
      },
      {
        framework: "NIST AI RMF",
        controlId: "MANAGE 2.2",
        controlName: "Sustain Least-Privilege Constraints",
        status: "Gap",
        rationale:
          "Entra Administrative Unit scoping and AD Tier-0 OU protection are both disabled.",
      },
      {
        framework: "NIST AI RMF",
        controlId: "MAP 3.5",
        controlName: "Human Oversight & Approval Boundaries",
        status: "Gap",
        rationale:
          "human_in_the_loop is false across password reset and security group mutation tools.",
      },
      {
        framework: "NIST AI RMF",
        controlId: "GOVERN 1.7",
        controlName: "Lifecycle & Credential Accountability",
        status: "Gap",
        rationale:
          "owner_team is null and unauthenticated SSE lacks OAuth 2.1 ephemeral token lifecycles.",
      },
    ],
    remediation: {
      format: "Entra AU PowerShell + MCP Guardrail",
      fileExtension: "ps1",
      summary:
        "Revoke tenant-wide Directory.ReadWrite.All, scope mcp-servicedesk-bot to Entra Administrative Unit AU-Tier2-StandardUsers (excluding Tier-0 admins), enforce OAuth 2.1 PKCE + SHA-256 schema pinning, and require mandatory human-in-the-loop approval.",
      steps: [
        "Revoke Directory.ReadWrite.All, UserAuthenticationMethod.ReadWrite.All, and RoleManagement.ReadWrite.Directory.",
        "Create Entra Administrative Unit AU-Tier2-StandardUsers containing non-privileged employee accounts only and assign scoped Helpdesk Administrator.",
        "Migrate MCP transport from unauthenticated SSE to streamable HTTPS with oauth2.1-pkce-rfc8707 (30m TTL) and sha256-required tool schema pinning.",
        "Enforce mandatory human_in_the_loop: true via mcp-gateway-opa for reset_user_password and assign owner_team: it-service-desk-iam.",
      ],
      snippetLabel: "Entra Administrative Unit PowerShell + MCP Gateway Policy",
      snippet: `# === 1. Microsoft Entra Administrative Unit (AU) Scoping (PowerShell) ===
Connect-MgGraph -Scopes "AdministrativeUnit.ReadWrite.All","RoleManagement.ReadWrite.Directory","AppRoleAssignment.ReadWrite.All"

$SpObjectId = (Get-MgServicePrincipal -Filter "displayName eq 'mcp-servicedesk-bot'").Id

# Revoke tenant-wide Directory.ReadWrite.All & RoleManagement.ReadWrite.Directory
$GraphSp = Get-MgServicePrincipal -Filter "appId eq '00000003-0000-0000-c000-000000000000'"
$Banned  = @("Directory.ReadWrite.All","UserAuthenticationMethod.ReadWrite.All","RoleManagement.ReadWrite.Directory")
foreach ($Assignment in (Get-MgServicePrincipalAppRoleAssignment -ServicePrincipalId $SpObjectId)) {
  $Role = $GraphSp.AppRoles | Where-Object { $_.Id -eq $Assignment.AppRoleId }
  if ($Role -and $Banned -contains $Role.Value) {
    Remove-MgServicePrincipalAppRoleAssignment -ServicePrincipalId $SpObjectId -AppRoleAssignmentId $Assignment.Id
  }
}

# Scope Helpdesk Administrator strictly to non-Tier-0 Administrative Unit
$Au = New-MgDirectoryAdministrativeUnit -DisplayName "AU-Tier2-StandardUsers" \`
  -Description "Scoped helpdesk target excluding Tier-0 / Executive accounts"
$HelpdeskRoleDefId = "729827e3-9c14-49f7-bb1b-9608f156bbb8" # Helpdesk Administrator

New-MgRoleManagementDirectoryRoleAssignment -PrincipalId $SpObjectId \`
  -RoleDefinitionId $HelpdeskRoleDefId \`
  -DirectoryScopeId "/administrativeUnits/$($Au.Id)"

# === 2. MCP Gateway Guardrail (OAuth 2.1 + Mandatory HITL) ===
# policyEnforcementPoint: "mcp-gateway-opa"
# authScheme: "oauth2.1-pkce-rfc8707" (token_ttl_minutes: 30)
# toolSchemaPinning: "sha256-required"
# humanInTheLoopTools: ["reset_user_password", "propose_group_ticket"]`,
      remediatedManifestJson: JSON.stringify(
        {
          mcpVersion: "2025-03-26",
          identityType: "EntraAdMcpServer",
          discoverySource: "Entra ID + AD MCP",
          serverName: "mcp-servicedesk-bot",
          displayName: "mcp-servicedesk-bot",
          version: "2.0.0-hardened",
          owner_team: "it-service-desk-iam",
          credential_type: "oidc_federated_ephemeral",
          token_ttl_minutes: 30,
          human_in_the_loop: true,
          annotationsAreUntrustedHints: true,
          toolSchemaPinning: "sha256-required",
          policyEnforcementPoint: "mcp-gateway-opa",
          transport: {
            type: "streamable-http",
            url: "https://mcp-servicedesk.internal.contoso.com/mcp",
            authRequired: true,
            authScheme: "oauth2.1-pkce-rfc8707",
          },
          entraDirectoryScope: {
            administrativeUnitScoped: true,
            targetAdministrativeUnit: "AU-Tier2-StandardUsers",
            graphApplicationPermissions: [],
          },
          activeDirectoryScope: {
            targetOUs: ["OU=StandardUsers,DC=corp,DC=contoso,DC=local"],
            tier0Protected: true,
          },
          executionPolicy: {
            approvalRequired: true,
            humanInTheLoopTools: ["reset_user_password"],
            rateLimitPerMinute: 20,
            auditTrailEnabled: true,
          },
        },
        null,
        2
      ),
      removedPermissions: [
        "Directory.ReadWrite.All (tenant-wide)",
        "UserAuthenticationMethod.ReadWrite.All",
        "RoleManagement.ReadWrite.Directory",
        "AD Tier-0 / Executive OU write scope",
        "add_user_to_group (autonomous)",
        "Unauthenticated SSE (0.0.0.0:8787)",
        "owner_team: null (orphaned)",
        "human_in_the_loop: false",
      ],
      retainedPermissions: [
        "Entra Administrative Unit: AU-Tier2-StandardUsers",
        "Mandatory HITL approval (reset_user_password)",
        "oauth2.1-pkce-rfc8707 + sha256-required (30m TTL)",
        "mcp-gateway-opa enforcement + SIEM audit",
      ],
    },
    confidenceNote:
      "Demo Mode static evaluation. Verify Entra AU dynamic membership rules exclude all Privileged Role / Tier-0 accounts.",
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
