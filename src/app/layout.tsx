import type { Metadata, Viewport } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'AimTrain 3D | Tactical Proving Ground',
  description:
    '3D first-person aim trainer for flicking, tracking, micro-adjustments, and counter-strafing practice.',
  keywords: ['FPS', 'Aim Trainer', 'Three.js', 'Valorant', 'Counter-Strike', 'Proving Ground'],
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
    <html lang="en" className="dark">
      <body className="antialiased font-sans overflow-hidden">{children}</body>
    </html>
  );
}
