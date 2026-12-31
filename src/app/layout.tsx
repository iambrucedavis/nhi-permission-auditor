import type { Metadata, Viewport } from "next";
import {
  Space_Grotesk,
  DM_Sans,
  Atkinson_Hyperlegible_Next,
  Geist_Mono,
} from "next/font/google";
import "./globals.css";

const spaceGrotesk = Space_Grotesk({
  variable: "--font-heading",
  subsets: ["latin"],
  weight: ["600", "700"],
});

const dmSans = DM_Sans({
  variable: "--font-ui",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const atkinson = Atkinson_Hyperlegible_Next({
  variable: "--font-body",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  adjustFontFallback: false,
});

const geistMono = Geist_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "SENTINEL // NHI Manual — AI Agent Permission Auditor",
  description:
    "Nordic technical assembly guide for auditing Non-Human Identities, Entra ID Service Principals, RAG service accounts, and MCP server manifests against Least-Privilege, OWASP LLM Top 10, NIST AI RMF, ISO 42001, and SOC 2.",
};

export const viewport: Viewport = {
  colorScheme: "light dark",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#F5F5F7" },
    { media: "(prefers-color-scheme: dark)", color: "#121214" },
  ],
};

const themeInitScript = `
(function() {
  try {
    var saved = localStorage.getItem('sentinel-theme');
    if (saved === 'dark') {
      document.documentElement.classList.add('titanium-dark');
      document.documentElement.style.colorScheme = 'dark';
    } else {
      document.documentElement.classList.remove('titanium-dark');
      document.documentElement.style.colorScheme = 'light';
    }
  } catch (e) {}
})();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${spaceGrotesk.variable} ${dmSans.variable} ${atkinson.variable} ${geistMono.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="min-h-full bg-[var(--canvas)] text-[var(--ink)] font-body flex flex-col transition-colors duration-200">
        {children}
      </body>
    </html>
  );
}
