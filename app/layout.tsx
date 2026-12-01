import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { AndroidBackHandler } from "@/components/layout/android-back-handler";
import { ThemeColorSync } from "@/components/layout/theme-color-sync";
import { ThemeProvider } from "@/components/layout/theme-provider";
import { Toaster } from "@/components/ui/sonner";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "Vault",
    template: "%s · Vault",
  },
  description: "A private, organized home for your documents, credentials, and finances.",
  applicationName: "Vault",
  appleWebApp: { capable: true, title: "Vault", statusBarStyle: "default" },
  formatDetection: { telephone: false, email: false, address: false, date: false },
  icons: { apple: "/icons/apple-touch-icon.png" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f7f9fc" },
    { media: "(prefers-color-scheme: dark)", color: "#0b0d12" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
          <ThemeColorSync />
          <AndroidBackHandler />
          {children}
          <Toaster position="bottom-right" mobileOffset={{ bottom: "var(--toast-mobile-bottom, 16px)" }} />
        </ThemeProvider>
      </body>
    </html>
  );
}
