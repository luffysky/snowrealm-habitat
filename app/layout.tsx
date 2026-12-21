import type { Metadata, Viewport } from "next";
import "./globals.css";
import { LangProvider } from "@/lib/i18n";
import { Nav, Footer } from "@/components/ui";
import Pwa from "@/components/Pwa";
import LiffInit from "@/components/LiffInit";
import GlobalPlayer from "@/components/MusicPlayer";

export const metadata: Metadata = {
  title: "SnowRealm Habitat 萬物寄居所｜送給重要的人一個世界",
  description: "SnowRealm Cards 電子賀卡與沉浸式禮物世界。每一份回憶，都值得擁有一個家。",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: "Habitat", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#24443a",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-TW">
      <body>
        <LangProvider>
          <Nav />
          <main>{children}</main>
          <Footer />
          <GlobalPlayer />
          <Pwa />
          <LiffInit />
        </LangProvider>
      </body>
    </html>
  );
}
