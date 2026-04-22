import type { Metadata, Viewport } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'AI Readiness Auditor - Analyze Your Website for AI Crawlers',
  description:
    'Analyze your website\'s compatibility with modern AI crawlers. Get an AI Readiness Score and actionable recommendations to improve semantic structure, entity context, and training-friendly formats.',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  );
}
