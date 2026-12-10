import type { Metadata } from "next";
import AppChrome from "@/src/Components/AppChrome";
import "@/src/index.css";

export const metadata: Metadata = {
  title: "StudyFlow | Turn study goals into daily progress",
  description: "StudyFlow helps students turn study goals into daily progress.",
  icons: {
    icon: "/favicon.svg",
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" data-theme="light">
      <body><AppChrome>{children}</AppChrome></body>
    </html>
  );
}
