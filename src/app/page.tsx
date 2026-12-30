import { AuditorDashboard } from "@/components/AuditorDashboard";

export default function Home() {
  const liveConfigured = Boolean(process.env.GOOGLE_GENERATIVE_AI_API_KEY);
  const model = process.env.GOOGLE_MODEL || "gemini-2.5-flash";

  return (
    <AuditorDashboard
      initialLiveConfigured={liveConfigured}
      initialModel={model}
    />
  );
}
