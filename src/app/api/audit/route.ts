import { NextResponse } from "next/server";
import { google } from "@ai-sdk/google";
import { generateText, Output } from "ai";
import {
  auditRequestSchema,
  auditResultSchema,
  type AuditApiResponse,
} from "@/lib/audit-schema";
import { runDemoAudit } from "@/lib/demo-auditor";

const DEFAULT_MODEL = process.env.GOOGLE_MODEL || "gemini-2.5-flash";

const SYSTEM_PROMPT = `You are a Principal Cloud IAM & AI Governance (GRC) Security Architect specializing in Non-Human Identities (NHI), Microsoft Entra ID Service Principals, GCP/AWS Service Accounts, and Model Context Protocol (MCP) agent tooling.

Evaluate the provided identity or agent manifest strictly against Least-Privilege principles and Zero Trust architecture.

Guidelines:
- Score riskScore realistically from 1 (exemplary least-privilege) to 100 (critically exposed). Ensure scoreBreakdown dimensions sum closely to riskScore.
- Flag concrete *toxic permission combinations* (e.g., Mail.Read + external webhook, env_read_secrets + fetch_url, execute_shell + no auth, Mail.Send without mailbox scoping).
- Always reference exact permission names, tool names, URLs, or config keys from the input manifest.
- Map controls accurately across BOTH "OWASP LLM Top 10" (use 2025 IDs like LLM01:2025, LLM02:2025, LLM06:2025, LLM08:2025, LLM10:2025) and "NIST AI RMF" (use official IDs like GOVERN 1.7, MAP 3.5, MEASURE 2.6, MANAGE 2.2, MANAGE 3.1, MANAGE 4.1).
- For Entra ID Service Principals, output practical downscoped Microsoft.Graph / Exchange Online PowerShell remediation ("format": "PowerShell", "fileExtension": "ps1").
- For GCP IAM, MCP manifests, or generic JSON configs, output a clean, valid downscoped JSON manifest/policy ("format": "JSON", "fileExtension": "json").
- Keep explanations crisp, objective, and practical for a security engineering portfolio.`;

export async function GET() {
  const liveConfigured = Boolean(process.env.GOOGLE_GENERATIVE_AI_API_KEY);
  return NextResponse.json({
    liveConfigured,
    model: DEFAULT_MODEL,
    defaultMode: liveConfigured ? "live" : "demo",
  });
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Request body must be valid JSON." },
      { status: 400 }
    );
  }

  const parsedRequest = auditRequestSchema.safeParse(body);
  if (!parsedRequest.success) {
    return NextResponse.json(
      {
        error:
          parsedRequest.error.issues[0]?.message ||
          "Invalid audit request payload.",
      },
      { status: 400 }
    );
  }

  const { manifest, identityId, identityName, forceDemo } = parsedRequest.data;

  try {
    const parsedManifest = JSON.parse(manifest);
    if (
      parsedManifest === null ||
      (typeof parsedManifest !== "object" && !Array.isArray(parsedManifest))
    ) {
      return NextResponse.json(
        { error: "Manifest must be a valid JSON object or array." },
        { status: 400 }
      );
    }
  } catch {
    return NextResponse.json(
      { error: "Manifest contains invalid JSON syntax. Fix syntax errors and try again." },
      { status: 400 }
    );
  }

  const evaluatedAt = new Date().toISOString();
  const hasApiKey = Boolean(process.env.GOOGLE_GENERATIVE_AI_API_KEY);

  if (forceDemo || !hasApiKey) {
    const result = runDemoAudit(manifest, identityId, identityName);
    const payload: AuditApiResponse = {
      result,
      mode: "demo",
      model: "deterministic-policy-engine-v1",
      evaluatedAt,
      notice: forceDemo
        ? "Running in Demo Mode by selection."
        : "No GOOGLE_GENERATIVE_AI_API_KEY detected; ran deterministic Demo Mode.",
    };
    return NextResponse.json(payload);
  }

  try {
    const { output } = await generateText({
      model: google(DEFAULT_MODEL),
      output: Output.object({
        schema: auditResultSchema,
      }),
      system: SYSTEM_PROMPT,
      prompt: `Audit the following Non-Human Identity / AI Agent manifest for "${identityName || identityId || "Custom Manifest"}":\n\n\`\`\`json\n${manifest}\n\`\`\``,
    });

    const payload: AuditApiResponse = {
      result: output,
      mode: "live",
      model: DEFAULT_MODEL,
      evaluatedAt,
    };
    return NextResponse.json(payload);
  } catch (error) {
    console.error("Live Gemini audit failed, falling back to Demo Mode:", error);
    const result = runDemoAudit(manifest, identityId, identityName);
    const payload: AuditApiResponse = {
      result,
      mode: "demo",
      model: "deterministic-policy-engine-v1",
      evaluatedAt,
      fallbackFromLiveError: true,
      notice:
        "Live Gemini request failed (check API key, model name, or quota). Returned deterministic Demo Mode results instead.",
    };
    return NextResponse.json(payload);
  }
}
