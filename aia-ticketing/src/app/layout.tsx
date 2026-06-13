import type { Metadata, Viewport } from "next";
import { Space_Grotesk, Inter } from "next/font/google";
import { AuthProvider } from "@/lib/AuthContext";
import "./globals.css";

const spaceGrotesk = Space_Grotesk({
  variable: "--font-space-grotesk",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "AI Summit 2026 | Smart Ticketing & Verification Platform",
  description: "Official registration and digital badge issuance system for the AI for National Transformation Summit 2026 at the Harare International Conference Centre (HICC).",
  keywords: ["AI Summit 2026", "AI Africa", "HICC Harare", "Smart Ticketing", "National Transformation"],
  authors: [{ name: "AI Institute Africa" }],
  openGraph: {
    title: "AI for National Transformation Summit 2026 | Harare",
    description: "Secure your high-tech ticket and experience the frontier of artificial intelligence shaping Africa's future.",
    type: "website",
    locale: "en_GB",
  },
};

export const viewport: Viewport = {
  themeColor: "#f8fafc",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={[spaceGrotesk.variable, inter.variable, 'h-full', 'antialiased', 'light'].join(' ')}>
      <body className="min-h-full flex flex-col bg-cyber-black text-gray-900 font-sans">
        <AuthProvider>
          <div className="flex-1 flex flex-col relative min-h-screen cyber-grid overflow-hidden">
            {/* Top glowing ambient line */}
            <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-cyan-500 to-purple-600 opacity-60 z-50"></div>
            
            {/* Futuristic ambient backing lights (extremely subtle to avoid a cloudy/foggy screen) */}
            <div className="absolute top-[-10%] left-[20%] w-[40vw] h-[40vw] rounded-full bg-cyan-500/5 blur-[150px] pointer-events-none z-[-1]"></div>
            <div className="absolute bottom-[20%] right-[-10%] w-[35vw] h-[35vw] rounded-full bg-purple-500/5 blur-[150px] pointer-events-none z-[-1]"></div>
            
            {children}
          </div>
        </AuthProvider>
      </body>
    </html>
  );
}
