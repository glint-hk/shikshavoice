import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ShikshaVoice – Learning Beyond Sight",
  description:
    "Voice-first accessible mathematics learning platform for blind and visually impaired students.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-canvas text-ink antialiased">
        {children}
      </body>
    </html>
  );
}
