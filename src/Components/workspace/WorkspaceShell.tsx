"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Award, BookOpen, CalendarDays, ChartNoAxesCombined, CheckSquare, House, LogOut, Menu, NotebookPen, Settings, Target, Timer } from "lucide-react";
import { api } from "@/src/lib/workspace";

const navigation = [
  { label: "Today", href: "/today", icon: House },
  { label: "Tasks", href: "/tasks", icon: CheckSquare },
  { label: "Planner", href: "/planner", icon: CalendarDays },
  { label: "Goals", href: "/goals", icon: Target },
  { label: "Subjects", href: "/subjects", icon: BookOpen },
  { label: "Focus", href: "/focus", icon: Timer },
  { label: "Insights", href: "/insights", icon: ChartNoAxesCombined },
  { label: "Achievements", href: "/achievements", icon: Award },
  { label: "Settings", href: "/settings", icon: Settings },
];

export default function WorkspaceShell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [profile, setProfile] = useState<{ displayName: string | null; email: string } | null>(null);
  const [avatar, setAvatar] = useState<string | null>(null);
  useEffect(() => {
    api<{ user: { displayName: string | null; email: string } }>("/api/settings").then(({ user }) => setProfile(user)).catch(() => {});
    api<{ image: string | null }>("/api/profile/avatar").then(({ image }) => setAvatar(image)).catch(() => {});
    const updateAvatar = (event: Event) => setAvatar((event as CustomEvent<string | null>).detail);
    window.addEventListener("studyflow:avatar", updateAvatar);
    return () => window.removeEventListener("studyflow:avatar", updateAvatar);
  }, []);

  async function signOut() {
    try { await api("/api/auth/logout", { method: "POST" }); } finally { router.replace("/sign-in"); }
  }

  const navContent = (
    <>
      <Link href="/today" className="flex items-center gap-3 px-5 py-6 text-[21px] font-bold tracking-tight text-[#10231D]">
        <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#087F68] text-white"><NotebookPen size={22} /></span>
        StudyFlow
      </Link>
      <nav className="space-y-1 px-3" aria-label="Workspace">
        {navigation.map(({ label, href, icon: Icon }) => {
          const active = path === href || (href === "/today" && path === "/dashboard");
          return <Link key={href} href={href} onClick={() => setOpen(false)} className={`flex items-center gap-3 rounded-xl px-4 py-3 text-[15px] font-medium transition ${active ? "bg-[#E6F3EF] text-[#087F68]" : "text-[#69756F] hover:bg-[#F5F6F1] hover:text-[#10231D]"}`}>
            <Icon size={19} strokeWidth={active ? 2.2 : 1.8} /><span>{label}</span>
          </Link>;
        })}
      </nav>
      <div className="mt-auto border-t border-[#E5E7E2] p-4">
        <div className="mb-3 flex items-center gap-3 px-1">
          <div aria-label={profile?.displayName || "Account profile"} className="grid h-10 w-10 shrink-0 place-items-center overflow-hidden rounded-full bg-[#DDEDE7] font-bold text-[#087F68]" style={avatar ? { backgroundImage: `url(${avatar})`, backgroundSize: "cover", backgroundPosition: "center" } : undefined}>{!avatar && (profile?.displayName || profile?.email || "S").slice(0, 1).toUpperCase()}</div>
          <div className="min-w-0"><div className="truncate text-sm font-semibold text-[#202B27]">{profile?.displayName || "Student"}</div><div className="truncate text-xs text-[#858B87]">{profile?.email || "Your study space"}</div></div>
        </div>
        <button type="button" onClick={signOut} className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm text-[#69756F] transition hover:bg-[#F5F6F1] hover:text-[#B42318]"><LogOut size={17} />Sign out</button>
      </div>
    </>
  );

  return <div className="workspace-bg min-h-screen bg-[#F5F6F1] text-[#202B27]">
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-65 flex-col border-r border-[#E5E7E2] bg-white lg:flex">{navContent}</aside>
    {open && <div className="fixed inset-0 z-40 lg:hidden"><button aria-label="Close navigation" className="absolute inset-0 bg-[#10231D]/35" onClick={() => setOpen(false)} /><aside className="absolute inset-y-0 left-0 flex w-70 flex-col bg-white shadow-xl">{navContent}</aside></div>}
    <div className="min-h-screen lg:pl-65">
      <header className="sticky top-0 z-20 flex h-18 items-center justify-between border-b border-[#E5E7E2] bg-[#F5F6F1]/95 px-4 backdrop-blur sm:px-7">
        <div className="flex items-center gap-3"><button type="button" className="grid h-10 w-10 place-items-center rounded-lg border border-[#E5E7E2] bg-white lg:hidden" onClick={() => setOpen(true)} aria-label="Open navigation"><Menu size={19} /></button><span className="font-semibold text-[#10231D]">{navigation.find((item) => item.href === path)?.label || "StudyFlow"}</span></div>
        <div className="flex items-center gap-3 text-sm text-[#758079]"><span className="hidden sm:inline">Hi, {profile?.displayName || "student"}</span><button onClick={signOut} type="button" aria-label="Sign out" className="grid h-10 w-10 place-items-center rounded-lg transition hover:bg-white"><LogOut size={19} /></button></div>
      </header>
      <main className="mx-auto w-full max-w-[1600px] px-4 py-7 sm:px-7 lg:px-8">{children}</main>
    </div>
  </div>;
}
