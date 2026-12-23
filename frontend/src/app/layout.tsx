import type { Metadata } from "next";
import { IBM_Plex_Mono, IBM_Plex_Sans, Space_Grotesk } from "next/font/google";
import "katex/dist/katex.min.css";
import "./globals.css";

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-space-grotesk",
  display: "swap",
});

const ibmPlexSans = IBM_Plex_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-ibm-plex-sans",
  display: "swap",
});

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-ibm-plex-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Student Learning Progress Over Time · Repeated Measures ANOVA",
  description:
    "Interactive Repeated Measures ANOVA statistical workbench analyzing student academic progression across G1, G2, and G3 with Mauchly sphericity, Greenhouse-Geisser corrections, Bonferroni post-hoc tests, and APA 7th reporting.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${spaceGrotesk.variable} ${ibmPlexSans.variable} ${ibmPlexMono.variable} dark`}
    >
      <body className="min-h-screen bg-[#070C17] font-sans text-slate-100 antialiased selection:bg-blue-500/30 selection:text-slate-50">
        {children}
      </body>
    </html>
  );
}
