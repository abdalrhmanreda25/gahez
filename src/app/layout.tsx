import type { Metadata } from "next";
import { Baloo_Bhaijaan_2 } from "next/font/google";
import { Toaster } from "@/components/ui/sonner";
import { SITE_NAME } from "@/lib/site";
import "./globals.css";

// Round stroke ends and an even line, like the hand-drawn logo, so the site and the logo read as one voice.
const appFont = Baloo_Bhaijaan_2({
  variable: "--font-app",
  subsets: ["arabic", "latin"],
});

export const metadata: Metadata = {
  title: {
    default: SITE_NAME,
    template: `%s | ${SITE_NAME}`,
  },
  description: `منصة امتحانات ${SITE_NAME} للثانوية العامة`,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ar" dir="rtl" className={`${appFont.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        {children}
        <Toaster position="top-center" dir="rtl" />
      </body>
    </html>
  );
}
