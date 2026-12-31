import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const read = (rel) => fs.readFileSync(path.join(root, rel), "utf8");

test("Hybrid Finance Copilot Entra remediation avoids Mail.Read union bypass and uses safe FIC cutover order", () => {
  const demo = read("src/lib/demo-auditor.ts");
  assert.ok(
    demo.includes('"Mail.Read",\n  "Mail.ReadWrite"'),
    "PowerShell $RolesToRemove must revoke tenant-wide Graph Mail.Read"
  );
  assert.ok(
    demo.includes("graphApplicationPermissions: []"),
    "Hardened Entra manifest must clear tenant-wide Graph permissions when using Exchange RBAC"
  );
  const ficIdx = demo.indexOf("New-MgApplicationFederatedIdentityCredential");
  const removeSecretIdx = demo.indexOf("Remove-MgApplicationPassword");
  assert.ok(
    ficIdx > 0 && removeSecretIdx > 0 && ficIdx < removeSecretIdx,
    "Federated Identity Credential must be provisioned BEFORE removing static secrets"
  );
});

test("CyberArk + Windows Server and GCP + Oracle remediations enforce native enterprise guardrails", () => {
  const demo = read("src/lib/demo-auditor.ts");
  assert.ok(demo.includes("authn-jwt"), "CyberArk remediation must use Conjur JWT auth");
  assert.ok(demo.includes("New-ADServiceAccount"), "Windows remediation must provision a gMSA");
  assert.ok(demo.includes("PAM-Prod-DomainAdmins"), "CyberArk scenario must flag PAM-Prod-DomainAdmins");
  assert.ok(demo.includes("DBMS_RLS.ADD_POLICY"), "Oracle remediation must enforce row-level security");
  assert.ok(demo.includes("erpDataViewer"), "GCP remediation must create custom erpDataViewer role");
});

test("IT Helpdesk Triage MCP enforces Entra Administrative Unit, OAuth 2.1, schema pinning, and gateway OPA", () => {
  const demo = read("src/lib/demo-auditor.ts");
  assert.ok(demo.includes("New-MgDirectoryAdministrativeUnit"));
  assert.ok(demo.includes("oauth2.1-pkce-rfc8707"));
  assert.ok(demo.includes("sha256-required"));
  assert.ok(demo.includes("mcp-gateway-opa"));
  assert.ok(demo.includes("annotationsAreUntrustedHints: true"));
});

test("All four enterprise mock manifests and custom template include NHI lifecycle metadata fields", () => {
  const mocks = read("src/data/mock-identities.ts");
  for (const field of [
    "owner_team:",
    "credential_type:",
    "token_ttl_minutes:",
    "human_in_the_loop:",
    "discoverySource:",
  ]) {
    const count = mocks.split(field).length - 1;
    assert.ok(
      count >= 5,
      `Expected ${field} in all 4 enterprise mocks + custom template (found ${count})`
    );
  }
  assert.ok(mocks.includes("spn-fin-copilot-prod"));
  assert.ok(mocks.includes("svc_deploy_win04$"));
  assert.ok(mocks.includes("sa-erp-rag-agent@prod.iam"));
  assert.ok(mocks.includes("mcp-servicedesk-bot"));
});

test("API route enforces XML prompt-injection delimiting, rate limiting, and Content-Type checks", () => {
  const route = read("src/app/api/audit/route.ts");
  assert.ok(route.includes("<untrusted_manifest>"));
  assert.ok(route.includes("sanitizeManifestForPrompt"));
  assert.ok(route.includes("checkRateLimit"));
  assert.ok(route.includes("status: 429"));
  assert.ok(route.includes("status: 415"));
  assert.ok(route.includes("CyberArk"));
  assert.ok(route.includes("Oracle"));
});

test("next.config.ts defines baseline HTTP security headers", () => {
  const cfg = read("next.config.ts");
  assert.ok(cfg.includes("X-Content-Type-Options"));
  assert.ok(cfg.includes("Referrer-Policy"));
  assert.ok(cfg.includes("X-Frame-Options"));
  assert.ok(cfg.includes("Permissions-Policy"));
});

test("API route live-status and Demo Mode validation contract", async () => {
  const baseUrl = process.env.TEST_BASE_URL || "http://127.0.0.1:3005";
  let reachable = false;
  try {
    const probe = await fetch(`${baseUrl}/api/audit`);
    reachable = probe.ok;
  } catch {
    reachable = false;
  }
  if (!reachable) return;

  const badType = await fetch(`${baseUrl}/api/audit`, {
    method: "POST",
    headers: { "Content-Type": "text/plain" },
    body: "{}",
  });
  assert.equal(badType.status, 415);

  const badJson = await fetch(`${baseUrl}/api/audit`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ manifest: "{bad" }),
  });
  assert.equal(badJson.status, 400);

  const entraRes = await fetch(`${baseUrl}/api/audit`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      identityId: "entra-fin-copilot-sp",
      manifest: "{}",
      forceDemo: true,
    }),
  });
  assert.equal(entraRes.status, 200);
  const data = await entraRes.json();
  assert.equal(data.result.riskScore, 89);
  assert.equal(data.result.nhiHygiene.isOrphaned, true);
  assert.ok(
    data.result.remediation.remediatedManifestJson.includes(
      '"graphApplicationPermissions": []'
    )
  );
  assert.ok(data.result.toxicWarnings[0].mitreAtlasTag.startsWith("AML.T"));
});
