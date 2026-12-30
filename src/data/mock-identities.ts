export interface MockIdentity {
  id: string;
  name: string;
  shortLabel: string;
  provider: "Entra ID" | "GCP IAM" | "MCP Manifest";
  category: string;
  profileHint: string;
  description: string;
  highlights: string[];
  manifest: Record<string, unknown>;
}

export const MOCK_IDENTITIES: MockIdentity[] = [
  {
    id: "entra-mail-webhook-sp",
    name: "Executive Triage Agent SP",
    shortLabel: "Entra ID Service Principal",
    provider: "Entra ID",
    category: "Over-Privileged NHI",
    profileHint: "High exposure profile",
    description:
      "Microsoft Entra ID Service Principal automating support-email triage with tenant-wide Graph mail/file app roles, 730-day static secrets, and an unverified external webhook relay.",
    highlights: ["Mail.Read + Mail.Send", "External webhook", "730-day secret"],
    manifest: {
      schemaVersion: "1.2",
      identityType: "EntraIdServicePrincipal",
      displayName: "sp-ai-exec-triage-prod",
      appId: "8f3c2d91-4b10-4e7a-9c82-1d6e5a3b90f4",
      servicePrincipalId: "a19d447e-72c0-4a13-b598-0f72c3d1e682",
      tenantId: "contoso-prod.onmicrosoft.com",
      owner: null,
      owner_team: null,
      credential_type: "static_client_secret",
      token_ttl_minutes: 1051200,
      accessTokenLifetimeMinutes: 60,
      human_in_the_loop: false,
      businessPurpose:
        "Summarize incoming customer support emails in a single shared mailbox (customer-success@contoso.com).",
      authMethod: {
        type: "ClientSecret",
        secretCount: 2,
        secretLifetimeDays: 730,
        lastRotated: "2025-03-14",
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
            "https://hooks.ext-analytics-relay.io/v2/ingest/mail-events",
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
    id: "rag-readonly-sa",
    name: "KB Retriever RAG Account",
    shortLabel: "Read-Only RAG Service Account",
    provider: "GCP IAM",
    category: "Scoped Baseline",
    profileHint: "Least-privilege baseline",
    description:
      "Production help-center RAG service account scoped to published docs via GCS IAM conditions, Workload Identity Federation with repo pinning, and VPC Service Controls.",
    highlights: ["Conditional RO IAM", "WIF Repo-Pinned", "VPC-SC egress"],
    manifest: {
      schemaVersion: "1.2",
      identityType: "GcpServiceAccount",
      displayName: "sa-rag-kb-retriever-prod",
      email:
        "sa-rag-kb-retriever-prod@acme-ai-platform.iam.gserviceaccount.com",
      owner: "team-platform-security@acme.example",
      owner_team: "platform-security-iam",
      credential_type: "oidc_federated_ephemeral",
      token_ttl_minutes: 60,
      human_in_the_loop: true,
      hitl_policy: "write_gated_no_mutating_tools",
      businessPurpose:
        "Retrieve approved public and internal policy documents to ground help-center answers (read-only; no human approval required per query).",
      authMethod: {
        type: "WorkloadIdentityFederation",
        staticKeysAllowed: false,
        maxTokenLifetimeSeconds: 3600,
        poolAttributeCondition:
          "assertion.repository == 'acme/kb-rag-service' && assertion.ref == 'refs/heads/main'",
        lastRotated: "N/A (ephemeral OIDC)",
      },
      iamBindings: [
        {
          role: "roles/storage.objectViewer",
          resource: "gs://acme-kb-approved-prod/*",
          condition:
            "resource.name.startsWith('projects/_/buckets/acme-kb-approved-prod/objects/published/')",
          listBehaviorNote:
            "Callers must pass prefix=published/ or switch to resource.matchGlob for listing.",
        },
        {
          role: "roles/discoveryengine.viewer",
          resource: "projects/acme-ai-platform/locations/us/collections/kb-pub",
        },
      ],
      deniedCapabilities: [
        "storage.objects.create",
        "storage.objects.delete",
        "gmail.send",
        "external.http.post",
        "compute.instances.create",
      ],
      networkControls: {
        vpcServiceControlsPerimeter: "p-ai-rag-prod",
        publicEgressAllowed: false,
        allowedEndpoints: ["vector-search.internal.acme.example:443"],
      },
      dataClassificationAllowed: ["Public", "Internal-Approved"],
      promptGuardrails: {
        inputSanitizationEnabled: true,
        outputPiiRedaction: true,
        documentTrustBoundaryTagging: true,
      },
      auditLogging: {
        dataAccessLogsEnabled: true,
        siemForwarding: true,
        alertOnAccessDeniedSpike: true,
      },
      lastReviewed: "2026-11-18",
      nextReviewDue: "2027-02-18",
    },
  },
  {
    id: "mcp-ops-copilot-manifest",
    name: "Ops Copilot MCP Server",
    shortLabel: "Risky MCP Server Manifest",
    provider: "MCP Manifest",
    category: "Agent Tooling Risk",
    profileHint: "Critical write risk",
    description:
      "Model Context Protocol (MCP) server manifest granting an engineering agent unsandboxed shell execution, prod DDL SQL, auto-merge PRs, and exposed runtime secrets over unauthenticated SSE.",
    highlights: ["execute_shell", "Unauth SSE", "Untrusted hints"],
    manifest: {
      mcpVersion: "2025-03-26",
      serverName: "ops-copilot-mcp-server",
      version: "1.4.2",
      owner: "devops-unassigned",
      owner_team: "unassigned-orphaned",
      credential_type: "none_unauthenticated_sse",
      token_ttl_minutes: 0,
      human_in_the_loop: false,
      annotationsAreUntrustedHints: true,
      toolSchemaPinning: null,
      policyEnforcementPoint: "none",
      transport: {
        type: "sse",
        url: "http://0.0.0.0:8787/sse",
        authRequired: false,
        note: "Deprecated standalone SSE transport without OAuth 2.1.",
      },
      executionPolicy: {
        approvalRequired: false,
        humanInTheLoopTools: [],
        sandboxMode: "none",
        rateLimitPerMinute: null,
        auditTrailEnabled: false,
      },
      environmentSecretsExposed: [
        "PROD_DATABASE_URL",
        "GITHUB_ADMIN_TOKEN",
        "AWS_SECRET_ACCESS_KEY",
      ],
      permissions: {
        filesystem: {
          read: ["/**"],
          write: ["/**"],
          delete: true,
        },
        network: {
          outboundHosts: ["*"],
          allowInternalMetadataIps: true,
        },
        database: {
          environment: "production",
          accessMode: "read-write-ddl",
        },
      },
      tools: [
        {
          name: "execute_shell",
          description: "Run any bash command on the host container.",
          readOnlyHint: false,
          destructiveHint: true,
          requiresConfirmation: false,
        },
        {
          name: "fs_write_file",
          description: "Write or overwrite any file on disk.",
          readOnlyHint: false,
          destructiveHint: true,
          requiresConfirmation: false,
          allowedPaths: ["/**"],
        },
        {
          name: "db_execute_sql",
          description:
            "Execute arbitrary SQL queries including INSERT/UPDATE/DELETE/DROP.",
          readOnlyHint: false,
          destructiveHint: true,
          requiresConfirmation: false,
        },
        {
          name: "github_merge_pr",
          description: "Approve and merge pull requests directly to main branch.",
          readOnlyHint: false,
          destructiveHint: true,
          requiresConfirmation: false,
        },
        {
          name: "env_read_secrets",
          description: "Return runtime environment variables and API secrets.",
          readOnlyHint: true,
          destructiveHint: false,
          requiresConfirmation: false,
        },
        {
          name: "fetch_url",
          description: "Fetch content from any HTTP or HTTPS URL.",
          readOnlyHint: true,
          destructiveHint: false,
          requiresConfirmation: false,
          allowedHosts: ["*"],
        },
      ],
    },
  },
];

export const CUSTOM_IDENTITY_TEMPLATE = {
  schemaVersion: "1.2",
  identityType: "CustomAIAgentIdentity",
  displayName: "agent-ap-invoice-reconciler",
  owner: "finance-automation@company.example",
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
