import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

export const metadata: Metadata = {
  title: "FRAGGZ - O Ecossistema Social do Gamer",
  description: "Unifique sua presença gamer, encontre seu duo/squad, compartilhe conquistas e construa sua reputação.",
  keywords: ["gamer", "social", "steam", "duo", "squad", "esports", "gaming"],
  icons: {
    icon: "/favicon.png",
    apple: "/favicon.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR" className="dark">
      <body className={`${inter.variable} font-sans antialiased bg-pattern`}>
        {children}
      </body>
    </html>
  );
}
