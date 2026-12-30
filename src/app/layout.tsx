import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "NHI & AI Agent Permission Auditor",
  description:
    "GRC portfolio tool that audits Non-Human Identities, Entra ID Service Principals, RAG service accounts, and MCP server manifests against Least-Privilege, OWASP LLM Top 10, and NIST AI RMF controls.",
};

export const viewport: Viewport = {
  colorScheme: "dark",
  themeColor: "#070b11",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} dark h-full antialiased`}
    >
      <body className="min-h-full bg-canvas text-ink font-sans flex flex-col">
        {children}
      </body>
    </html>
  );
}
