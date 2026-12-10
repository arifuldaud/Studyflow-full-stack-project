"use client";

import { usePathname } from "next/navigation";
import Header from "@/src/Components/Header";
import Footer from "@/src/Components/Footer";

const workspacePaths = ["/today", "/dashboard", "/tasks", "/planner", "/goals", "/subjects", "/focus", "/insights", "/achievements", "/settings"];

export default function AppChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isWorkspace = workspacePaths.some((path) => pathname === path || pathname.startsWith(`${path}/`));
  return <>{!isWorkspace && <Header />}{children}{!isWorkspace && <Footer />}</>;
}
