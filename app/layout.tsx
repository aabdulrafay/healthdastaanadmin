import type { Metadata } from 'next';
import localFont from 'next/font/local';
import './globals.css';
import { AuthProvider } from '@/hooks/useAuth';
import { OfflineBanner } from '@/components/ui/OfflineBanner';
import { ToastProvider } from '@/hooks/useToast';
import { ThemeProvider } from '@/hooks/useTheme';

const plusJakartaSans = localFont({
  src: './fonts/PlusJakartaSans.ttf',
  variable: '--font-jakarta',
  weight: '200 800',
  display: 'swap',
});

const notoNastaliqUrdu = localFont({
  src: './fonts/NotoNastaliqUrdu-Regular.ttf',
  variable: '--font-nastaliq',
  weight: '400',
  display: 'swap',
  preload: false,
});

export const metadata: Metadata = {
  title: 'HealthDastaan Admin | System Administration Portal',
  description:
    'Enterprise System Administration Portal for HealthDastaan - User Lifecycle, Practitioner Verification, Feature Flags & Audit Governance',
  icons: {
    icon: '/favicon.ico',
    shortcut: '/favicon.ico',
    apple: '/favicon.ico',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${plusJakartaSans.variable} ${notoNastaliqUrdu.variable} h-full antialiased`}
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem('hd_admin_theme');var d=document.documentElement;if(t==='dark'||(!t&&window.matchMedia('(prefers-color-scheme: dark)').matches)){d.classList.add('dark');d.setAttribute('data-theme','dark');}else{d.classList.remove('dark');d.setAttribute('data-theme','light');}}catch(e){}})();`,
          }}
        />
      </head>
      <body className="min-h-full flex flex-col bg-hd-background dark:bg-hd-background text-hd-text-primary dark:text-hd-text-primary font-sans selection:bg-hd-secondary/20 selection:text-hd-primary dark:selection:text-hd-secondary transition-colors duration-200">
        <ThemeProvider>
          <ToastProvider>
            <AuthProvider>
              <OfflineBanner />
              {children}
            </AuthProvider>
          </ToastProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
