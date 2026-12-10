import type { Metadata } from "next";
import Header from "@/src/Components/Header";
import Footer from "@/src/Components/Footer";
import "@/src/index.css";

export const metadata: Metadata = {
  title: "StudyFlow | Turn study goals into daily progress",
  description: "StudyFlow helps students turn study goals into daily progress.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" data-theme="light">
      <body><Header />{children}<Footer /></body>
    </html>
  );
}
