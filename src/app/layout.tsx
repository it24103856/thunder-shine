import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { Providers } from "./providers";
import "./globals.css";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Thunder Shine | Automotive Detailing & POS",
  description: "Colombo Precision Automotive Detailing Studio & Management System",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body className={`${inter.className} bg-[#0B111E] text-slate-100 antialiased`}>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}