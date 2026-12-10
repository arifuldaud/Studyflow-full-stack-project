"use client";

import { useEffect, useState } from "react";
import { Bell, LockKeyhole, Moon, Sun, UserRound } from "lucide-react";
import { api, buttonClass, cardClass, inputClass } from "@/src/lib/workspace";
import { Notice, PageHeading } from "@/src/Components/workspace/WorkspaceUI";

type Profile = { id: string; email: string; displayName: string | null; theme: "light" | "dark"; weeklyGoalMinutes: number; emailNotifications: boolean };
export default function SettingsPage() {
  const [profile, setProfile] = useState<Profile | null>(null); const [displayName, setDisplayName] = useState(""); const [theme, setTheme] = useState<"light" | "dark">("light"); const [weeklyGoalMinutes, setWeeklyGoalMinutes] = useState(300); const [emailNotifications, setEmailNotifications] = useState(true);
  const [currentPassword, setCurrentPassword] = useState(""); const [newPassword, setNewPassword] = useState(""); const [error, setError] = useState(""); const [notice, setNotice] = useState(""); const [saving, setSaving] = useState(false); const [loading, setLoading] = useState(true);
  useEffect(() => { api<{ user: Profile }>("/api/settings").then(({ user }) => { setProfile(user); setDisplayName(user.displayName || ""); setTheme(user.theme); setWeeklyGoalMinutes(user.weeklyGoalMinutes); setEmailNotifications(user.emailNotifications); document.documentElement.classList.toggle("dark", user.theme === "dark"); }).catch((e) => setError(e.message)).finally(() => setLoading(false)); }, []);
  async function saveProfile(event: React.FormEvent) { event.preventDefault(); setSaving(true); setError(""); setNotice(""); try { const data = await api<{ user: Profile }>("/api/settings", { method: "PATCH", body: JSON.stringify({ displayName, theme, weeklyGoalMinutes, emailNotifications }) }); setProfile(data.user); localStorage.setItem("studyflow-theme", theme); document.documentElement.classList.toggle("dark", theme === "dark"); setNotice("Your settings have been saved."); } catch (e) { setError(e instanceof Error ? e.message : "Could not save settings."); } finally { setSaving(false); } }
  async function changePassword(event: React.FormEvent) { event.preventDefault(); setSaving(true); setError(""); setNotice(""); try { await api("/api/auth/password", { method: "PATCH", body: JSON.stringify({ currentPassword, newPassword }) }); setCurrentPassword(""); setNewPassword(""); setNotice("Your password has been changed."); } catch (e) { setError(e instanceof Error ? e.message : "Could not change password."); } finally { setSaving(false); } }
  return <>
    <PageHeading title="Settings" description="Manage your profile and how StudyFlow fits your routine." />
    {error && <Notice>{error}</Notice>}{notice && <Notice tone="success">{notice}</Notice>}{loading && <p className="py-5 text-center text-sm text-[#858B87]">Loading settings…</p>}
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1.2fr)_minmax(300px,0.8fr)]">
      <form onSubmit={saveProfile} className={`${cardClass} space-y-6 p-5 sm:p-6`}>
        <div><div className="flex items-center gap-2 font-semibold text-[#10231D]"><UserRound size={18} className="text-[#087F68]" />Profile</div><p className="mt-1 text-sm text-[#858B87]">Your profile is private to your StudyFlow account.</p></div>
        <label className="block text-sm font-medium text-[#69756F]">Display name<input className={`${inputClass} mt-1.5`} maxLength={80} value={displayName} onChange={(e) => setDisplayName(e.target.value)} placeholder="Your name" /></label>
        <label className="block text-sm font-medium text-[#69756F]">Email address<input className={`${inputClass} mt-1.5 bg-[#F5F6F1]`} value={profile?.email || ""} readOnly /><span className="mt-1 block text-xs text-[#858B87]">Email changes require re-verifying your Google or email account.</span></label>
        <div><h2 className="font-semibold text-[#10231D]">Preferences</h2><div className="mt-3 grid gap-4 sm:grid-cols-2"><label className="text-sm text-[#69756F]">Weekly study goal (minutes)<input className={`${inputClass} mt-1.5`} type="number" min={30} max={10080} step={30} value={weeklyGoalMinutes} onChange={(e) => setWeeklyGoalMinutes(Number(e.target.value))} /></label><label className="text-sm text-[#69756F]">Appearance<select className={`${inputClass} mt-1.5`} value={theme} onChange={(e) => setTheme(e.target.value as "light" | "dark")}><option value="light">Light</option><option value="dark">Dark</option></select></label></div>
          <label className="mt-4 flex items-center gap-3 rounded-xl bg-[#F5F6F1] p-4 text-sm text-[#53605A]"><input type="checkbox" checked={emailNotifications} onChange={(e) => setEmailNotifications(e.target.checked)} className="h-4 w-4 accent-[#087F68]" /><Bell size={17} />Email notification preference</label>
        </div>
        <button className={buttonClass} disabled={saving}>Save settings</button>
      </form>
      <div className="space-y-5">
        <section className={`${cardClass} p-5`}><div className="flex items-center gap-2 font-semibold text-[#10231D]"><LockKeyhole size={18} className="text-[#087F68]" />Password</div><p className="mt-1 text-sm text-[#858B87]">Choose a new password for email sign-in.</p><form onSubmit={changePassword} className="mt-4 space-y-3"><input className={inputClass} type="password" minLength={1} autoComplete="current-password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} placeholder="Current password" required /><input className={inputClass} type="password" minLength={8} maxLength={72} autoComplete="new-password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="New password (8+ characters)" required /><button className={buttonClass} disabled={saving}>Change password</button></form></section>
        <section className={`${cardClass} p-5`}><div className="flex items-center gap-2 font-semibold text-[#10231D]">{theme === "dark" ? <Moon size={18} className="text-[#087F68]" /> : <Sun size={18} className="text-[#087F68]" />}StudyFlow account</div><p className="mt-2 text-sm leading-6 text-[#758079]">Study plans, tasks, and progress belong to your signed-in account. Signing out is available from the sidebar.</p></section>
      </div>
    </div>
  </>;
}
