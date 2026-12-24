import type { Metadata } from 'next';
import { Open_Sans } from 'next/font/google';
import { Toaster } from 'sonner';
import './globals.css';

const openSans = Open_Sans({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600', '700', '800'],
  variable: '--font-open-sans',
  display: 'swap',
});

export const metadata: Metadata = {
  title: {
    default: 'Ghorer Bazar',
    template: '%s | Ghorer Bazar',
  },
  description:
    'A leading e-commerce platform committed to delivering safe, healthy, and organic food products across Bangladesh.',
  keywords: [
    'Ghorer Bazar',
    'Organic Food Bangladesh',
    'Sundarban Honey',
    'Black Seed Honey',
    'Gawa Ghee',
    'Deshi Mustard Oil',
    'Patali Gurr',
    'Ajwa Dates',
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={openSans.variable}>
      <body className="antialiased min-h-screen flex flex-col">
        {children}
        <Toaster position="top-right" richColors closeButton />
      </body>
    </html>
  );
}
