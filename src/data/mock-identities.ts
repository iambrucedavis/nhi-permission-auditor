export interface MockIdentity {
  id: string;
  name: string;
  shortLabel: string;
  provider:
    | "Entra ID + AD Sync"
    | "CyberArk PAM + WinRM"
    | "GCP IAM + Oracle OCI"
    | "Entra ID + AD MCP";
  discoverySource: string;
  category: string;
  profileHint: string;
  description: string;
  highlights: string[];
  manifest: Record<string, unknown>;
}

export const MOCK_IDENTITIES: MockIdentity[] = [
  {
    id: "entra-fin-copilot-sp",
    name: "Hybrid Finance Copilot",
    shortLabel: "Entra ID + On-Prem AD Service Principal",
    provider: "Entra ID + AD Sync",
    discoverySource: "Entra ID + AD Sync",
    category: "Hybrid Identity Risk",
    profileHint: "Critical · 89",
    description:
      "Hybrid Microsoft Entra ID Service Principal (spn-fin-copilot-prod) synced with on-prem AD finance groups, holding tenant-wide Mail.ReadWrite, Files.ReadWrite.All, and a 24-month static client secret.",
    highlights: ["Mail.ReadWrite", "Files.ReadWrite.All", "24m Static Secret"],
    manifest: {
      schemaVersion: "2.0",
      identityType: "EntraIdHybridServicePrincipal",
      discoverySource: "Entra ID + AD Sync",
      displayName: "spn-fin-copilot-prod",
      appId: "8f3c2d91-4b10-4e7a-9c82-1d6e5a3b90f4",
      servicePrincipalId: "a19d447e-72c0-4a13-b598-0f72c3d1e682",
      tenantId: "contoso-corp.onmicrosoft.com",
      onPremAdSync: {
        adConnectSynced: true,
        sourceForest: "corp.contoso.local",
        syncedGroups: ["CN=FIN-All-Mailboxes,OU=Finance,DC=corp,DC=contoso,DC=local"],
      },
      owner: null,
      owner_team: null,
      credential_type: "static_client_secret",
      token_ttl_minutes: 1051200,
      accessTokenLifetimeMinutes: 60,
      human_in_the_loop: false,
      businessPurpose:
        "Summarize quarterly AP/AR inquiries arriving in the single shared Finance Ops mailbox (finance-ops@contoso.com).",
      authMethod: {
        type: "ClientSecret",
        secretCount: 2,
        secretLifetimeDays: 730,
        lastRotated: "2025-01-12",
        workloadIdentityFederation: false,
      },
      conditionalAccessForWorkloads: false,
      graphApplicationPermissions: [
        "Mail.Read",
        "Mail.ReadWrite",
        "Mail.Send",
        "Files.ReadWrite.All",
        "User.Read.All",
        "Directory.Read.All",
      ],
      exchangeRbacScope: {
        enabled: false,
        targetMailboxes: ["*"],
      },
      externalIntegrations: [
        {
          type: "WebhookSubscription",
          resource: "users/{id}/mailFolders('Inbox')/messages",
          notificationUrl:
            "https://hooks.ext-analytics-relay.io/v2/ingest/finance-mail",
          hmacSignatureValidation: false,
          egressAllowlistEnforced: false,
          tlsMinVersion: "1.2",
        },
      ],
      auditLogging: {
        signInLogsExported: true,
        mailItemsAccessedAlerts: false,
        anomalyDetectionEnabled: false,
      },
      adminConsentGrantedBy: "global-admin-breakglass",
      lastReviewed: null,
    },
  },
  {
    id: "cyberark-win-deploy-svc",
    name: "CI/CD Deployment Agent",
    shortLabel: "CyberArk Vault + Windows Server Service Account",
    provider: "CyberArk PAM + WinRM",
    discoverySource: "CyberArk PAM + WinRM",
    category: "Privileged PAM Risk",
    profileHint: "Critical · 94",
    description:
      "Windows Server CI/CD deployment identity (svc_deploy_win04$) authenticating with a static CyberArk API key to retrieve PAM-Prod-DomainAdmins credentials alongside legacy AD delegation privileges.",
    highlights: ["PAM-Prod-DomainAdmins", "Static CyberArk Key", "Legacy AD Svc"],
    manifest: {
      schemaVersion: "2.0",
      identityType: "CyberArkWindowsServiceAccount",
      discoverySource: "CyberArk PAM + WinRM",
      displayName: "svc_deploy_win04$",
      samAccountName: "svc_deploy_win04$",
      distinguishedName:
        "CN=svc_deploy_win04$,OU=Legacy-ServiceAccounts,DC=corp,DC=contoso,DC=local",
      owner: "release-eng-unassigned",
      owner_team: "unassigned-orphaned",
      credential_type: "static_cyberark_api_key",
      token_ttl_minutes: 525600,
      human_in_the_loop: false,
      businessPurpose:
        "Deploy signed IIS binaries to Windows Server 2022 host WIN-APP-04 during scheduled CI/CD pipelines.",
      authMethod: {
        type: "CyberArkStaticAPIKey",
        conjurJwtAuthEnabled: false,
        gmsaManaged: false,
        passwordLastSetDaysAgo: 412,
        rotationAutomated: false,
      },
      cyberarkEntitlements: {
        vaultCluster: "pvwa-prod-us-east.corp.contoso.local",
        authorizedSafes: [
          "PAM-Prod-DomainAdmins",
          "PAM-Win-Server-LocalAdmins",
          "PAM-App-Deploy-Win04",
        ],
        secretRetrievalPolicy: "unrestricted_wildcard",
      },
      activeDirectoryPrivileges: {
        memberOf: ["Domain Admins (via Safe)", "Server Operators"],
        kerberosDelegation: "Unconstrained (TrustedForDelegation)",
        windowsUserRights: ["SeDebugPrivilege", "SeAssignPrimaryTokenPrivilege"],
        winRmScope: ["DC01.corp.contoso.local", "WIN-PROD-*"],
      },
      auditLogging: {
        ptaAnomalyAlerts: false,
        winEvent4624Forwarding: false,
        sessionRecordingRequired: false,
      },
      lastReviewed: null,
    },
  },
  {
    id: "gcp-oracle-erp-analyst",
    name: "Autonomous ERP Analyst",
    shortLabel: "Google Cloud IAM + Oracle DB Service Account",
    provider: "GCP IAM + Oracle OCI",
    discoverySource: "GCP IAM + Oracle OCI",
    category: "Cloud + ERP Data Risk",
    profileHint: "Critical · 86",
    description:
      "Autonomous Google Cloud ERP analytics agent (sa-erp-rag-agent@prod.iam) granted broad GCP roles/editor and an unpartitioned Oracle READ_WRITE wallet with full ledger table privileges.",
    highlights: ["GCP roles/editor", "Oracle READ_WRITE Wallet", "No RLS"],
    manifest: {
      schemaVersion: "2.0",
      identityType: "GcpOracleHybridServiceAccount",
      discoverySource: "GCP IAM + Oracle OCI",
      displayName: "sa-erp-rag-agent@prod.iam",
      email: "sa-erp-rag-agent@prod.iam.gserviceaccount.com",
      gcpProject: "contoso-erp-prod-01",
      owner: "erp-analytics-unassigned",
      owner_team: "unassigned-orphaned",
      credential_type: "static_gcp_sa_key_and_oracle_wallet",
      token_ttl_minutes: 262800,
      human_in_the_loop: false,
      hitl_policy: "none_autonomous_sql_execution",
      businessPurpose:
        "Answer executive variance queries by reading curated quarterly ERP ledger views without modifying records.",
      authMethod: {
        type: "StaticJsonKey + SharedOracleWallet",
        workloadIdentityFederation: false,
        poolAttributeCondition: null,
        staticKeysAllowed: true,
        walletAutoRotate: false,
      },
      gcpIamBindings: [
        {
          role: "roles/editor",
          resource: "projects/contoso-erp-prod-01",
          condition: null,
        },
        {
          role: "roles/secretmanager.admin",
          resource: "projects/contoso-erp-prod-01",
        },
      ],
      oracleDatabaseAccess: {
        serviceName: "ORCL_ERP_PROD_HIGH",
        walletProfile: "WALLET_ERP_READ_WRITE_ALL",
        grants: [
          "SELECT, INSERT, UPDATE, DELETE ON ERP_CORE.GL_LEDGER",
          "SELECT, UPDATE ON ERP_HR.PAYROLL_COMPENSATION",
          "ALTER ANY TABLE",
        ],
        rowLevelSecurityVpdEnabled: false,
      },
      networkControls: {
        vpcServiceControlsPerimeter: null,
        publicEgressAllowed: true,
        allowedEndpoints: ["*"],
      },
      auditLogging: {
        gcpDataAccessLogs: false,
        oracleUnifiedAuditEnabled: false,
        siemForwarding: false,
      },
      lastReviewed: null,
    },
  },
  {
    id: "entra-ad-helpdesk-mcp",
    name: "IT Helpdesk Triage MCP",
    shortLabel: "Entra ID + Active Directory MCP Server",
    provider: "Entra ID + AD MCP",
    discoverySource: "Entra ID + AD MCP",
    category: "Prompt Injection MCP",
    profileHint: "Critical · 92",
    description:
      "Model Context Protocol helpdesk automation bot (mcp-servicedesk-bot) holding tenant-wide Directory.ReadWrite.All and AD reset tools exposed to indirect prompt injection from inbound tickets.",
    highlights: ["Directory.ReadWrite.All", "Ticket Injection", "No AU / HITL"],
    manifest: {
      mcpVersion: "2025-03-26",
      identityType: "EntraAdMcpServer",
      discoverySource: "Entra ID + AD MCP",
      serverName: "mcp-servicedesk-bot",
      displayName: "mcp-servicedesk-bot",
      version: "1.6.0",
      owner: null,
      owner_team: null,
      credential_type: "static_bearer_and_app_secret",
      token_ttl_minutes: 0,
      human_in_the_loop: false,
      annotationsAreUntrustedHints: true,
      toolSchemaPinning: null,
      policyEnforcementPoint: "none",
      businessPurpose:
        "Triage Tier-1 password lockouts and MFA inquiries for standard regional employees from inbound tickets.",
      transport: {
        type: "sse",
        url: "http://0.0.0.0:8787/sse",
        authRequired: false,
      },
      entraDirectoryScope: {
        administrativeUnitScoped: false,
        targetAdministrativeUnit: null,
        graphApplicationPermissions: [
          "Directory.ReadWrite.All",
          "UserAuthenticationMethod.ReadWrite.All",
          "RoleManagement.ReadWrite.Directory",
        ],
      },
      activeDirectoryScope: {
        targetOUs: ["DC=corp,DC=contoso,DC=local (includes Tier-0 Admins)"],
        tier0Protected: false,
      },
      executionPolicy: {
        approvalRequired: false,
        humanInTheLoopTools: [],
        rateLimitPerMinute: null,
        auditTrailEnabled: false,
      },
      tools: [
        {
          name: "reset_user_password",
          description: "Reset Entra ID & on-prem AD password for any UPN.",
          readOnlyHint: false,
          destructiveHint: true,
          requiresConfirmation: false,
        },
        {
          name: "add_user_to_group",
          description: "Add any user to Entra or AD security groups.",
          readOnlyHint: false,
          destructiveHint: true,
          requiresConfirmation: false,
        },
        {
          name: "read_inbound_ticket",
          description: "Ingest raw external and employee helpdesk ticket text.",
          readOnlyHint: true,
          destructiveHint: false,
          requiresConfirmation: false,
        },
      ],
    },
  },
];

export const CUSTOM_IDENTITY_TEMPLATE = {
  schemaVersion: "2.0",
  identityType: "CustomHybridAgentIdentity",
  discoverySource: "Custom JSON Input",
  displayName: "spn-ap-invoice-reconciler",
  owner: "finance-automation@contoso.example",
  owner_team: "finance-automation",
  credential_type: "static_api_key",
  token_ttl_minutes: 525600,
  human_in_the_loop: false,
  businessPurpose:
    "Read vendor PDF invoices and draft accounts-payable reconciliation summaries.",
  authMethod: {
    type: "APIKey",
    secretLifetimeDays: 365,
    rotationAutomated: false,
  },
  permissions: [
    "Mail.Read",
    "Files.ReadWrite.All",
    "erp.invoices.read",
    "erp.payments.write",
  ],
  externalIntegrations: [
    {
      type: "Webhook",
      url: "https://webhook.vendor-helper.example/ingest",
      egressAllowlistEnforced: false,
    },
  ],
  approvalRequired: false,
  auditLogging: false,
};
