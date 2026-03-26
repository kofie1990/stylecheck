import type { Metadata } from "next";
import { Inter, Playfair_Display } from "next/font/google";
import "./globals.css";
import { BottomNav } from "@/components/BottomNav";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const playfair = Playfair_Display({
  variable: "--font-playfair",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "StyleCheck | AI Hairstyle Studio",
  description: "Experience the luxury of virtual hairstyle try-on with state-of-the-art AI.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body
        className={`${inter.variable} ${playfair.variable} antialiased bg-atelier-bg text-atelier-fg min-h-screen flex flex-col`}
      >
        <main className="flex-grow pb-24 selection:bg-atelier-accent selection:text-black">
          {children}
        </main>
        <BottomNav />
      </body>
    </html>
  );
}
