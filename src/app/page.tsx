import { AuditorDashboard } from "@/components/AuditorDashboard";
import { MOCK_IDENTITIES } from "@/data/mock-identities";
import { runDemoAudit } from "@/lib/demo-auditor";

export default function Home() {
  const liveConfigured = Boolean(process.env.GOOGLE_GENERATIVE_AI_API_KEY);
  const model = process.env.GOOGLE_MODEL || "gemini-2.5-flash";

  const defaultIdentity = MOCK_IDENTITIES[0];
  const initialAuditResult = runDemoAudit(
    JSON.stringify(defaultIdentity.manifest, null, 2),
    defaultIdentity.id,
    defaultIdentity.name
  );

  return (
    <AuditorDashboard
      initialLiveConfigured={liveConfigured}
      initialModel={model}
      initialAuditResult={initialAuditResult}
    />
  );
}
