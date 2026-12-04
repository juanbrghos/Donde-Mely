import type { Metadata, Viewport } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Donde Mely - Cevichería, Micheladas & Snacks',
  description: 'Menú digital interactivo de Cevichería Donde Mely. Sabor auténtico del mar, micheladas preparadas, snacks y fresas con crema.',
  icons: {
    icon: '/menu/Logo.jpeg',
    apple: '/menu/Logo.jpeg',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es">
      <body className="min-h-screen bg-[#FFFDF7] text-[#242424] antialiased selection:bg-[#FACC15] selection:text-[#0B0B0D]">
        {children}
      </body>
    </html>
  );
}
