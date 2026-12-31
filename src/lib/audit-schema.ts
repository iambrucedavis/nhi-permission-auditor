import { z } from "zod";

export const riskLevelSchema = z.enum(["Low", "Moderate", "High", "Critical"]);

export const leastPrivilegeVerdictSchema = z.enum([
  "Compliant",
  "Needs Tightening",
  "Over-Privileged",
  "Critically Exposed",
]);

export const findingSeveritySchema = z.enum([
  "Critical",
  "High",
  "Medium",
  "Low",
]);

export const controlStatusSchema = z.enum(["Pass", "Partial", "Gap"]);

export const frameworkNameSchema = z.enum([
  "OWASP LLM Top 10",
  "NIST AI RMF",
]);

export const nhiHygieneSchema = z.object({
  ownerTeam: z
    .string()
    .nullable()
    .describe("Accountable team from owner_team, or null if orphaned"),
  isOrphaned: z
    .boolean()
    .describe("True if owner_team is missing, null, or unassigned"),
  credentialType: z
    .string()
    .describe(
      "Normalized credential mechanism such as static_client_secret, oidc_federated_ephemeral, or none_unauthenticated_sse"
    ),
  tokenTtlMinutes: z
    .number()
    .int()
    .min(0)
    .nullable()
    .describe("Token/secret lifetime in minutes (0 if non-expiring/open)"),
  humanInTheLoop: z
    .boolean()
    .describe("Whether human-in-the-loop approval is enforced on write scopes"),
  hygieneSummary: z
    .string()
    .describe("Short evaluation of ownership, credential TTL, and HITL hygiene"),
});

export const toxicWarningSchema = z.object({
  id: z.string().describe("Short stable finding ID such as TW-01"),
  title: z.string().describe("Concise headline of the toxic permission risk"),
  severity: findingSeveritySchema,
  permissionsInvolved: z
    .array(z.string())
    .describe("Exact permissions, tools, or config keys driving the warning"),
  attackScenario: z
    .string()
    .describe("Realistic abuse or indirect prompt injection scenario"),
  recommendation: z
    .string()
    .describe("Actionable fix to break the toxic combination"),
  owaspTag: z
    .string()
    .describe("OWASP LLM Top 10 mapping tag, e.g. LLM06: Excessive Agency"),
  mitreAtlasTag: z
    .string()
    .describe("MITRE ATLAS technique tag, e.g. AML.T0051: LLM Prompt Injection"),
  nistTag: z
    .string()
    .describe("NIST AI RMF control tag, e.g. MANAGE 2.2"),
  businessRiskCategory: z
    .string()
    .describe(
      "Plain-English business risk category label, e.g. Data Theft Risk or Missing Oversight"
    ),
});

export const controlMappingSchema = z.object({
  framework: frameworkNameSchema,
  controlId: z
    .string()
    .describe(
      "Official ID such as LLM06:2025, LLM02:2025, MANAGE 2.2, or GOVERN 1.7"
    ),
  controlName: z.string().describe("Official short title of the control"),
  status: controlStatusSchema,
  rationale: z
    .string()
    .describe("Why this specific manifest passes, partially meets, or fails"),
});

export const scoreDimensionSchema = z.object({
  dimension: z
    .string()
    .describe(
      "Short category label such as Data Access Scope or Egress Controls"
    ),
  score: z
    .number()
    .int()
    .min(0)
    .max(25)
    .describe("Risk contribution from 0 (minimal risk) to 25 (severe risk)"),
  maxScore: z
    .number()
    .int()
    .min(1)
    .max(25)
    .describe("Maximum risk points for this dimension (typically 25)"),
  rationale: z.string().describe("One-line explanation for the score"),
});

export const remediationSchema = z.object({
  format: z.enum([
    "PowerShell",
    "JSON",
    "JSON + PowerShell",
    "Graph PowerShell + Terraform",
    "CyberArk Conjur YAML + gMSA PowerShell",
    "gcloud IAM + Oracle SQL",
    "Entra AU PowerShell + MCP Guardrail",
  ]),
  fileExtension: z.enum(["ps1", "json", "tf", "yaml", "sql", "sh"]),
  summary: z.string().describe("Short plain-language summary of the change"),
  steps: z
    .array(z.string())
    .describe("Ordered, concrete remediation actions (3-5 items)"),
  snippetLabel: z
    .string()
    .describe("Label for the code block, e.g. Downscoped Entra ID PowerShell"),
  snippet: z
    .string()
    .describe(
      "Ready-to-review downscoped JSON policy/manifest or PowerShell script"
    ),
  remediatedManifestJson: z
    .string()
    .describe(
      "Valid pretty-printed JSON manifest showing exact downscoped permissions with enforced token_ttl_minutes (<= 60), oidc_federated_ephemeral credential_type, owner_team assigned, and human_in_the_loop: true"
    ),
  removedPermissions: z
    .array(z.string())
    .describe("Permissions or capabilities revoked or restricted"),
  retainedPermissions: z
    .array(z.string())
    .describe("Minimal permissions retained to preserve core function"),
});

export const auditResultSchema = z.object({
  identitySummary: z
    .string()
    .describe("Concise executive summary of what this identity can access"),
  riskScore: z
    .number()
    .int()
    .min(1)
    .max(100)
    .describe("Overall least-privilege risk score from 1 (lowest) to 100"),
  riskLevel: riskLevelSchema,
  leastPrivilegeVerdict: leastPrivilegeVerdictSchema,
  blastRadiusSummary: z
    .string()
    .describe("Worst-case operational or data exposure impact in 1-2 sentences"),
  nhiHygiene: nhiHygieneSchema,
  scoreBreakdown: z
    .array(scoreDimensionSchema)
    .min(3)
    .max(5)
    .describe("Risk score breakdown summing roughly to riskScore"),
  toxicWarnings: z
    .array(toxicWarningSchema)
    .describe(
      "Specific toxic permission combinations and misconfigurations found"
    ),
  controlMappings: z
    .array(controlMappingSchema)
    .min(4)
    .max(10)
    .describe(
      "Mappings across both OWASP LLM Top 10 (2025) and NIST AI RMF 1.0"
    ),
  remediation: remediationSchema,
  confidenceNote: z
    .string()
    .describe("Brief scope caveat about static manifest analysis"),
});

export type AuditResult = z.infer<typeof auditResultSchema>;
export type NhiHygiene = z.infer<typeof nhiHygieneSchema>;
export type ToxicWarning = z.infer<typeof toxicWarningSchema>;
export type ControlMapping = z.infer<typeof controlMappingSchema>;
export type RiskLevel = z.infer<typeof riskLevelSchema>;
export type LeastPrivilegeVerdict = z.infer<typeof leastPrivilegeVerdictSchema>;
export type FindingSeverity = z.infer<typeof findingSeveritySchema>;
export type ControlStatus = z.infer<typeof controlStatusSchema>;

export const auditRequestSchema = z.object({
  manifest: z
    .string()
    .trim()
    .min(2, "Manifest JSON cannot be empty.")
    .max(65536, "Manifest JSON must be 64 KB or smaller."),
  identityId: z.string().max(120).optional(),
  identityName: z.string().max(160).optional(),
  forceDemo: z.boolean().optional(),
});

export interface AuditApiResponse {
  result: AuditResult;
  mode: "live" | "demo";
  model: string;
  evaluatedAt: string;
  fallbackFromLiveError?: boolean;
  notice?: string;
}
