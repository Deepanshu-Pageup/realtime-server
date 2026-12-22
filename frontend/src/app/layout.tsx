import type { Metadata } from "next";
import { AuthProvider } from "@/core/auth/authContext";
import { ThemeProvider } from "@/core/theme/themeContext";
import "./globals.css";

export const metadata: Metadata = {
  title: "Realtime Server — Developer Console",
  description: "Self-hosted, multi-tenant real-time WebSocket platform",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="min-h-screen bg-background font-sans text-foreground antialiased">
        <ThemeProvider>
          <AuthProvider>{children}</AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
