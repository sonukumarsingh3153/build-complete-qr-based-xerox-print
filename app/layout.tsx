import type { Metadata } from "next";
import "@fontsource-variable/inter";
import "@fontsource-variable/space-grotesk";
import "./globals.css";

export const metadata: Metadata = {
  title: "PrintDesk — QR print desk for Xerox shops",
  description:
    "Customers scan the shop QR, upload ID cards and documents, and get an auto-cropped A4 PDF. Shops run the queue, payments and printers from one console.",
};

export const viewport = {
  themeColor: "#0E1518",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body suppressHydrationWarning>{children}</body>
    </html>
  );
}
