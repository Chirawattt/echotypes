import type { Metadata, Viewport } from "next";
import { Jersey_10, Chakra_Petch } from "next/font/google";
import "./globals.css";
import BackgroundMusic from "@/components/BackgroundMusic";
import Header from "@/components/layout/header";
import SceneCanvas from "@/components/scene/SceneCanvas";
import { AuthProvider } from "@/providers/AuthContext";

const jersey = Jersey_10({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-jersey",
  display: "swap",
});

const chakra = Chakra_Petch({
  subsets: ["thai", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-chakra",
  display: "swap",
});

export const metadata: Metadata = {
  title: "EchoTypes",
  description: "EchoTypes - A game to practice English vocabulary.",
  keywords: "EchoTypes, เกมฝึกคำศัพท์, ภาษาอังกฤษ, การศึกษา, เกมออนไลน์",
  authors: [{ name: "EchoTypes Team" }],
  icons: {
    icon: "/favicon.ico",
    apple: "/images/apple-icon.png",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#1b1a3a",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="th" className={`${jersey.variable} ${chakra.variable}`}>
      <body className="font-sans">
        <AuthProvider>
          <SceneCanvas />
          <BackgroundMusic />
          <Header />
          {children}
        </AuthProvider>
      </body>
    </html>
  );
}
