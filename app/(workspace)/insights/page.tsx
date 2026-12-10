"use client";

import { useEffect, useState } from "react";
import { Activity, Award, Clock3, Target } from "lucide-react";
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { api, cardClass } from "@/src/lib/workspace";
import { EmptyState, Notice, PageHeading } from "@/src/Components/workspace/WorkspaceUI";

type Data = { summary: { taskCount: number; completedTasks: number; completionRate: number; focusMinutes: number; weeklyMinutes: number }; daily: { label: string; minutes: number; completedTasks: number }[]; monthly: { label: string; minutes: number; completedTasks: number }[]; bySubject: { name: string; color: string; minutes: number }[]; mostProductiveDay: { label: string; minutes: number } };

export default function InsightsPage() {
  const [data, setData] = useState<Data | null>(null); const [error, setError] = useState(""); const [loading, setLoading] = useState(true);
  useEffect(() => { api<Data>("/api/insights").then(setData).catch((e) => setError(e.message)).finally(() => setLoading(false)); }, []);
  return <>
    <PageHeading title="Insights" description="See the time and effort you are putting into your study goals." />
    {error && <Notice>{error}</Notice>}
    {loading ? <p className="py-14 text-center text-sm text-[#858B87]">Loading your study insights…</p> : data ? <>
      <div className="mb-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{[
        { label: "Focus time", value: `${Math.floor(data.summary.focusMinutes / 60)}h ${data.summary.focusMinutes % 60}m`, icon: Clock3 },
        { label: "This week", value: `${Math.floor(data.summary.weeklyMinutes / 60)}h ${data.summary.weeklyMinutes % 60}m`, icon: Activity },
        { label: "Tasks completed", value: `${data.summary.completedTasks} / ${data.summary.taskCount}`, icon: Award },
        { label: "Completion rate", value: `${data.summary.completionRate}%`, icon: Target },
      ].map(({ label, value, icon: Icon }) => <article key={label} className={`${cardClass} p-5`}><div className="flex items-center justify-between"><span className="text-sm text-[#758079]">{label}</span><span className="grid h-9 w-9 place-items-center rounded-xl bg-[#E6F3EF] text-[#087F68]"><Icon size={18} /></span></div><div className="mt-4 text-2xl font-bold text-[#10231D]">{value}</div></article>)}</div>
      <div className="mb-5 grid gap-5 xl:grid-cols-2">
        <section className={`${cardClass} p-5 sm:p-6`}><div className="mb-5"><h2 className="font-semibold text-[#10231D]">Weekly productivity</h2><p className="mt-1 text-sm text-[#858B87]">Study minutes and completed tasks over the last 7 days.</p></div><div className="h-72"><ResponsiveContainer width="100%" height="100%"><BarChart data={data.daily} margin={{ top: 8, right: 8, left: -15, bottom: 0 }}><CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E9ECE6" /><XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fill: "#758079", fontSize: 12 }} /><YAxis tickLine={false} axisLine={false} tick={{ fill: "#858B87", fontSize: 11 }} /><Tooltip /><Bar dataKey="minutes" name="Focus minutes" fill="#087F68" radius={[6, 6, 0, 0]} /><Bar dataKey="completedTasks" name="Tasks completed" fill="#B8DED1" radius={[6, 6, 0, 0]} /></BarChart></ResponsiveContainer></div><div className="mt-3 rounded-xl bg-[#F5F6F1] p-3 text-sm text-[#69756F]">Most productive day: <strong className="text-[#10231D]">{data.mostProductiveDay.label}</strong> ({data.mostProductiveDay.minutes} focus minutes)</div></section>
        <section className={`${cardClass} p-5 sm:p-6`}><div className="mb-5"><h2 className="font-semibold text-[#10231D]">Monthly trend</h2><p className="mt-1 text-sm text-[#858B87]">Study time and completed tasks over the last five weeks.</p></div><div className="h-72"><ResponsiveContainer width="100%" height="100%"><BarChart data={data.monthly} margin={{ top: 8, right: 8, left: -15, bottom: 0 }}><CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E9ECE6" /><XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fill: "#758079", fontSize: 12 }} /><YAxis tickLine={false} axisLine={false} tick={{ fill: "#858B87", fontSize: 11 }} /><Tooltip /><Bar dataKey="minutes" name="Focus minutes" fill="#087F68" radius={[6, 6, 0, 0]} /><Bar dataKey="completedTasks" name="Tasks completed" fill="#B8DED1" radius={[6, 6, 0, 0]} /></BarChart></ResponsiveContainer></div></section>
      </div>
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.5fr)_minmax(300px,0.8fr)]">
        <section className={`${cardClass} p-5 sm:p-6`}><h2 className="font-semibold text-[#10231D]">Study time by subject</h2><p className="mt-1 text-sm text-[#858B87]">All recorded focus sessions.</p>{data.bySubject.some((item) => item.minutes > 0) ? <><div className="mt-3 h-64"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={data.bySubject.filter((item) => item.minutes > 0)} dataKey="minutes" nameKey="name" innerRadius={55} outerRadius={95} paddingAngle={3}>{data.bySubject.filter((item) => item.minutes > 0).map((item) => <Cell key={item.name} fill={item.color} />)}</Pie><Tooltip formatter={(value) => [`${value} minutes`, "Study time"]} /></PieChart></ResponsiveContainer></div><div className="space-y-2">{data.bySubject.filter((item) => item.minutes > 0).map((item) => <div className="flex items-center justify-between gap-3 text-sm" key={item.name}><span className="flex items-center gap-2 truncate text-[#69756F]"><span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: item.color }} />{item.name}</span><span className="font-medium text-[#202B27]">{Math.floor(item.minutes / 60)}h {item.minutes % 60}m</span></div>)}</div></> : <div className="pt-8"><EmptyState title="No subject study time yet" description="Choose a subject in Focus mode, then complete a focus session." /></div>}</section>
      </div>
    </> : null}
  </>;
}
