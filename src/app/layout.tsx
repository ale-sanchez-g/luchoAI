import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { Inter } from 'next/font/google';
import './globals.css';
import LegacyDataCleanup from '@/components/LegacyDataCleanup';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'LuchoAI — Football coaching help for volunteer coaches',
  appleWebApp: { capable: true, title: 'LuchoAI', statusBarStyle: 'default' },
  description:
    'An AI assistant for parents and volunteers who coach youth football. Session plans for your squad, game ideas, and answers to coaching questions.',
};

export const viewport: Viewport = {
  themeColor: '#1a7f3c',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className={inter.className}>
        <LegacyDataCleanup />
        {children}
      </body>
    </html>
  );
}
