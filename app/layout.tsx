import type { Metadata, Viewport } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'RelocateMap — Explore Cities Worldwide',
  description: 'Interactive 3D globe explorer with quality of life scores, climate data, salary insights, and cost of living comparisons for 265+ cities worldwide.',
  keywords: ['relocate', 'city explorer', 'quality of life', 'cost of living', 'salary', 'climate'],
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#050508',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
