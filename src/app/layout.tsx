import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'CodePilot AI — Software Engineering Intelligence',
  description: 'Understand, review, and improve your codebase with AI.',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
