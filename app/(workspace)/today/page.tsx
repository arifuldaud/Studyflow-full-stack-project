"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowRight, CalendarClock, Check, Clock3, LoaderCircle, Sparkles } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { api, buttonClass, cardClass, inputClass, Subject, Task } from "@/src/lib/workspace";
import { EmptyState, Notice, TaskRow } from "@/src/Components/workspace/WorkspaceUI";

type Insight = { daily: { date: string; label: string; minutes: number; completedTasks: number }[]; summary: { completedTasks: number; focusMinutes: number } };

export default function TodayPage() {
  const router = useRouter();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [insights, setInsights] = useState<Insight | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [title, setTitle] = useState("");
  const [adding, setAdding] = useState(false);
  const [planHours, setPlanHours] = useState(2);
  const [planning, setPlanning] = useState(false);
  const [message, setMessage] = useState("");

  const refresh = useCallback(async () => {
    try {
      const [taskData, subjectData, insightData] = await Promise.all([
        api<{ tasks: Task[] }>("/api/tasks"), api<{ subjects: Subject[] }>("/api/subjects"), api<Insight>("/api/insights"),
      ]);
      setTasks(taskData.tasks); setSubjects(subjectData.subjects); setInsights(insightData);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not load your dashboard."); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => {
    let active = true;
    Promise.all([api<{ tasks: Task[] }>("/api/tasks"), api<{ subjects: Subject[] }>("/api/subjects"), api<Insight>("/api/insights")])
      .then(([taskData, subjectData, insightData]) => { if (!active) return; setTasks(taskData.tasks); setSubjects(subjectData.subjects); setInsights(insightData); })
      .catch((cause) => { if (active) setError(cause instanceof Error ? cause.message : "Could not load your dashboard."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const todayTasks = useMemo(() => {
    const today = new Date().toDateString();
    return tasks.filter((task) => {
      if (task.dueAt && new Date(task.dueAt).toDateString() === today) return true;
      if (task.completedAt && new Date(task.completedAt).toDateString() === today) return true;
      return !task.dueAt && !task.completedAt;
    });
  }, [tasks]);
  const doneCount = todayTasks.filter((task) => Boolean(task.completedAt)).length;
  const completion = todayTasks.length ? Math.round(doneCount / todayTasks.length * 100) : 0;
  const pending = tasks.filter((task) => !task.completedAt);

  async function quickAdd(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!title.trim()) return;
    setAdding(true); setError(""); setLoading(true);
    try { await api("/api/tasks", { method: "POST", body: JSON.stringify({ title: title.trim(), priority: "medium", estimatedMinutes: 30 }) }); setTitle(""); await refresh(); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Could not add task."); }
    finally { setAdding(false); }
  }

  async function planDay() {
    if (!pending.length) { setMessage("You are all caught up. Add a task to plan a study session."); return; }
    setPlanning(true); setError(""); setMessage("");
    const priorityScore = { high: 0, medium: 1, low: 2 };
    const sorted = [...pending].sort((a, b) => priorityScore[a.priority] - priorityScore[b.priority] || (a.dueAt ? new Date(a.dueAt).getTime() : Infinity) - (b.dueAt ? new Date(b.dueAt).getTime() : Infinity));
    const now = new Date();
    now.setMinutes(Math.ceil(now.getMinutes() / 30) * 30, 0, 0);
    let cursor = now.getTime() + 15 * 60_000;
    let minutesLeft = planHours * 60;
    const chosen: Task[] = [];
    for (const task of sorted) {
      if (task.estimatedMinutes <= minutesLeft) { chosen.push(task); minutesLeft -= task.estimatedMinutes + 5; }
    }
    try {
      for (const task of chosen) {
        const startsAt = new Date(cursor); const endsAt = new Date(cursor + task.estimatedMinutes * 60_000);
        await api("/api/planner-events", { method: "POST", body: JSON.stringify({ title: task.title, taskId: task.id, subjectId: task.subjectId, startsAt: startsAt.toISOString(), endsAt: endsAt.toISOString(), eventType: "study" }) });
        cursor = endsAt.getTime() + 5 * 60_000;
      }
      setMessage(chosen.length ? `Added ${chosen.length} prioritized session${chosen.length === 1 ? "" : "s"} to your planner.` : "No task fits the time you selected. Increase available time or shorten a task.");
      if (chosen.length) window.setTimeout(() => router.push("/planner"), 850);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not create your study plan."); }
    finally { setPlanning(false); }
  }

  async function deleteTask(id: string) {
    try { await api(`/api/tasks/${id}`, { method: "DELETE" }); setTasks((current) => current.filter((task) => task.id !== id)); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Could not delete task."); }
  }
  function updateTask(updated: Task) { setTasks((current) => current.map((task) => task.id === updated.id ? updated : task)); }

  return <>
    <div className="mb-6"><h1 className="text-3xl font-bold tracking-tight text-[#10231D]">Today</h1><p className="mt-1 text-[#758079]">Here&apos;s what&apos;s on your plate today.</p></div>
    {error && <Notice>{error}</Notice>}{message && <Notice tone="success">{message}</Notice>}
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1.8fr)_minmax(310px,0.9fr)]">
      <section className={`${cardClass} p-5 sm:p-6`}>
        <div className="mb-3 flex items-center justify-between"><span className="text-[#758079]">Today&apos;s progress</span><strong className="text-xl text-[#10231D]">{completion}%</strong></div>
        <div className="h-2.5 overflow-hidden rounded-full bg-[#EEF0EB]"><div className="h-full rounded-full bg-[#087F68] transition-[width] duration-700" style={{ width: `${completion}%` }} /></div>
        <p className="mt-2 text-sm text-[#858B87]">{doneCount} of {todayTasks.length} tasks done</p>
        <div className="mt-6 h-32 w-full">
          {loading ? <div className="grid h-full place-items-center text-sm text-[#858B87]">Loading your activity…</div> : insights?.daily.length ? <ResponsiveContainer width="100%" height="100%"><BarChart data={insights.daily} margin={{ top: 4, right: 2, left: -28, bottom: 0 }}>
            <CartesianGrid vertical={false} stroke="#E9ECE6" />
            <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fill: "#758079", fontSize: 12 }} />
            <YAxis hide />
            <Tooltip cursor={{ fill: "#F5F6F1" }} formatter={(value) => [`${value} minutes`, "Study time"]} />
            <Bar dataKey="minutes" fill="#087F68" radius={[7, 7, 0, 0]} minPointSize={6} />
          </BarChart></ResponsiveContainer> : <div className="grid h-full place-items-center text-sm text-[#858B87]">Your completed focus sessions will appear here.</div>}
        </div>
      </section>
      <section className="flex min-h-[260px] flex-col rounded-2xl bg-[#10231D] p-6 text-white sm:p-7">
        <div><div className="flex items-center gap-2 font-semibold"><Sparkles size={18} className="text-[#E5B94A]" />Plan my day</div><p className="mt-1 text-sm text-white/75">Let StudyFlow suggest a simple schedule for today.</p></div>
        <div className="mt-auto flex flex-col gap-3 pt-8 sm:flex-row xl:flex-col"><label className="sr-only" htmlFor="available-time">Available study time</label><select id="available-time" value={planHours} onChange={(e) => setPlanHours(Number(e.target.value))} className="rounded-xl border border-white/20 bg-white/10 px-3 py-3 text-sm text-white outline-none [&>option]:text-[#10231D]"><option value={1}>1 hour available</option><option value={2}>2 hours available</option><option value={3}>3 hours available</option><option value={4}>4 hours available</option></select><button type="button" disabled={planning} onClick={planDay} className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#087F68] px-4 py-3 font-semibold transition hover:bg-[#0b9278] disabled:opacity-60">{planning ? <LoaderCircle className="animate-spin" size={18} /> : <CalendarClock size={18} />}Plan my day</button></div>
      </section>
    </div>

    <form onSubmit={quickAdd} className="my-5 flex gap-2"><input className={inputClass} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Quick add a task for today..." aria-label="New task title" maxLength={160} /><button type="submit" disabled={adding || !title.trim()} className={buttonClass}><Check size={17} /><span className="hidden sm:inline">Add</span></button></form>

    <div className="mb-3 flex items-center justify-between"><h2 className="text-lg font-semibold text-[#10231D]">Today&apos;s tasks <span className="ml-1 text-sm font-normal text-[#858B87]">{todayTasks.length}</span></h2><Link href="/tasks" className="inline-flex items-center gap-1 text-sm font-semibold text-[#087F68] hover:underline">All tasks <ArrowRight size={15} /></Link></div>
    {loading ? <div className="py-12 text-center text-sm text-[#858B87]">Loading tasks…</div> : todayTasks.length ? <div className="space-y-3">{todayTasks.map((task) => <TaskRow key={task.id} task={task} subjects={subjects} onChange={updateTask} onDelete={(id) => void deleteTask(id)} />)}</div> : <EmptyState title="A clear day starts here" description="Add a task above or browse your task list to plan your study time." icon="✓" />}
    <div className="mt-4 flex items-center gap-2 text-xs text-[#858B87]"><Clock3 size={14} />Total focus time this week: {Math.floor((insights?.summary.focusMinutes || 0) / 60)}h {(insights?.summary.focusMinutes || 0) % 60}m</div>
  </>;
}
