import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "The Tribunal",
  description: "Examine a decision through independent ethical judgments.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
