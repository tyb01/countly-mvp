import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Social Count Checker",
  description: "Fetch current views, likes, comments, and follower counts from public TikTok, Instagram, and Facebook links.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
