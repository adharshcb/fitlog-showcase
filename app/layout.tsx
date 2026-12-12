import type { Metadata, Viewport } from "next";
import "./globals.css";
import Navbar from "./components/nav/Navbar";
import ChatDrawer from "./components/chat/ChatDrawer";
import InstallPrompt from "./components/ui/InstallPrompt";
import { ChatProvider } from "./context/ChatContext";

export const metadata: Metadata = {
  title: "Fitlog — High-Performance Fitness Tracker",
  description: "AI-first athletic workout, nutrition, bodyweight, and life tracking dashboard.",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Fitlog",
  },
  icons: {
    icon: [
      { url: "/favicon-32.png", sizes: "32x32", type: "image/png" },
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
    ],
    apple: [
      { url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
    ],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
  themeColor: "#07080B",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <ChatProvider>
          <div className="app-shell">
            <div className="app-main-pane">
              <Navbar />
              <main>{children}</main>
            </div>
            <ChatDrawer />
          </div>
          <InstallPrompt />
        </ChatProvider>
      </body>
    </html>
  );
}

