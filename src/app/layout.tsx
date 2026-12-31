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

const SITE_URL = "https://glassbox.iambrucedavis.com";
const VERCEL_DEPLOYMENT_URL = "https://glassbox-nhi.vercel.app";
const AUTHOR_URL = "https://iambrucedavis.com";
const GITHUB_PROFILE_URL = "https://github.com/iambrucedavis";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "GLASSBOX // AI Agent & Machine Access Auditor",
  description:
    "Inspect what your AI agents can really touch across Entra ID, Active Directory, CyberArk, GCP, and Oracle—and lock down over-privileged keys in seconds with a zero-API deterministic policy engine.",
  applicationName: "GLASSBOX",
  authors: [{ name: "Bruce Eric Davis", url: AUTHOR_URL }],
  creator: "Bruce Eric Davis",
  publisher: "Bruce Eric Davis",
  alternates: {
    canonical: SITE_URL,
  },
  openGraph: {
    title: "GLASSBOX // AI Agent & Machine Access Auditor",
    description:
      "Inspect what your AI agents can really touch across Entra ID, Active Directory, CyberArk, GCP, and Oracle—with live 3D X-RAY topology, 140ms Kill Switch, and zero-API deterministic auditing.",
    url: SITE_URL,
    siteName: "GLASSBOX",
    type: "website",
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: "GLASSBOX // AI Agent & Machine Access Auditor",
    description:
      "GLASSBOX — AI Agent & Machine Access Auditor with live 3D X-RAY topology, 140ms Kill Switch, and zero-API deterministic auditing.",
  },
  other: {
    "deployment:vercel": VERCEL_DEPLOYMENT_URL,
    "author:portfolio": AUTHOR_URL,
    "author:github": GITHUB_PROFILE_URL,
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  colorScheme: "light dark",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#F5F5F7" },
    { media: "(prefers-color-scheme: dark)", color: "#121214" },
  ],
};

const themeInitScript = `
(function() {
  try {
    var saved = localStorage.getItem('glassbox-theme') || localStorage.getItem('sentinel-theme');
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
      className={`${spaceGrotesk.variable} ${dmSans.variable} ${atkinson.variable} ${geistMono.variable} h-full overflow-x-clip antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="min-h-full overflow-x-clip bg-[var(--canvas)] text-[var(--ink)] font-body flex flex-col transition-colors duration-200">
        {children}
      </body>
    </html>
  );
}
