import type { Metadata } from 'next';
import './globals.css';
import { AuthProvider } from '../context/AuthContext';

export const metadata: Metadata = {
  title: 'Animal Feedback Community — Rate, Review & Discover Animals',
  description: 'Join the Animal Feedback Community to rate, review, and discover amazing animals from around the world. Share your experience and connect with fellow animal lovers.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <AuthProvider>
          {children}
        </AuthProvider>
      </body>
    </html>
  );
}
