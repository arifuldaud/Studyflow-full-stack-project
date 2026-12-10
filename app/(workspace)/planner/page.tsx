"use client";

import { useEffect, useMemo, useState } from "react";
import { CalendarDays, Clock3, Plus, Trash2 } from "lucide-react";
import { api, buttonClass, cardClass, inputClass, PlannerEvent, Subject, Task } from "@/src/lib/workspace";
import { EmptyState, Notice, PageHeading } from "@/src/Components/workspace/WorkspaceUI";

type View = "day" | "week" | "month";
function dateInput(date: Date) { const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000); return local.toISOString().slice(0, 16); }
function weekStart(date: Date) { const start = new Date(date); const offset = (start.getDay() + 6) % 7; start.setDate(start.getDate() - offset); start.setHours(0, 0, 0, 0); return start; }

export default function PlannerPage() {
  const [events, setEvents] = useState<PlannerEvent[]>([]); const [tasks, setTasks] = useState<Task[]>([]); const [subjects, setSubjects] = useState<Subject[]>([]);
  const [view, setView] = useState<View>("week"); const [cursor, setCursor] = useState(() => new Date()); const [title, setTitle] = useState(""); const [subjectId, setSubjectId] = useState(""); const [taskId, setTaskId] = useState("");
  const [startsAt, setStartsAt] = useState(() => { const d = new Date(); d.setHours(d.getHours() + 1, 0, 0, 0); return dateInput(d); }); const [duration, setDuration] = useState(60);
  const [error, setError] = useState(""); const [loading, setLoading] = useState(true); const [saving, setSaving] = useState(false);

  const range = useMemo(() => { const start = view === "day" ? new Date(cursor) : view === "week" ? weekStart(cursor) : new Date(cursor.getFullYear(), cursor.getMonth(), 1); start.setHours(0, 0, 0, 0); const end = new Date(start); if (view === "day") end.setDate(end.getDate() + 1); else if (view === "week") end.setDate(end.getDate() + 7); else end.setMonth(end.getMonth() + 1); return { start, end }; }, [cursor, view]);
  useEffect(() => {
    let active = true;
    Promise.all([api<{ events: PlannerEvent[] }>(`/api/planner-events?start=${encodeURIComponent(range.start.toISOString())}&end=${encodeURIComponent(range.end.toISOString())}`), api<{ tasks: Task[] }>("/api/tasks?status=pending"), api<{ subjects: Subject[] }>("/api/subjects")])
      .then(([e, t, s]) => { if (!active) return; setEvents(e.events); setTasks(t.tasks); setSubjects(s.subjects); })
      .catch((cause) => { if (active) setError(cause instanceof Error ? cause.message : "Could not load planner."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [range]);

  async function create(event: React.FormEvent) {
    event.preventDefault(); setSaving(true); setError("");
    try { const start = new Date(startsAt); const end = new Date(start.getTime() + duration * 60000); const data = await api<{ event: PlannerEvent }>("/api/planner-events", { method: "POST", body: JSON.stringify({ title, subjectId: subjectId || null, taskId: taskId || null, startsAt: start.toISOString(), endsAt: end.toISOString(), eventType: "study" }) }); setEvents((list) => [...list, data.event].sort((a, b) => a.startsAt.localeCompare(b.startsAt))); setTitle(""); setTaskId(""); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Could not schedule event."); } finally { setSaving(false); }
  }
  async function remove(id: string) { try { await api(`/api/planner-events/${id}`, { method: "DELETE" }); setEvents((list) => list.filter((event) => event.id !== id)); } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not delete event."); } }
  function shift(direction: number) { const next = new Date(cursor); if (view === "day") next.setDate(next.getDate() + direction); else if (view === "week") next.setDate(next.getDate() + 7 * direction); else next.setMonth(next.getMonth() + direction); setLoading(true); setCursor(next); }
  function changeView(next: View) { setView(next); setLoading(true); }
  const titleRange = view === "day" ? range.start.toLocaleDateString([], { weekday: "long", month: "long", day: "numeric" }) : view === "month" ? range.start.toLocaleDateString([], { month: "long", year: "numeric" }) : `${range.start.toLocaleDateString([], { month: "short", day: "numeric" })} – ${new Date(range.end.getTime() - 1).toLocaleDateString([], { month: "short", day: "numeric" })}`;
  const days = Array.from({ length: view === "day" ? 1 : view === "week" ? 7 : new Date(range.end.getTime() - 1).getDate() }, (_, i) => { const d = new Date(range.start); d.setDate(d.getDate() + i); return d; });

  return <>
    <PageHeading title="Planner" description="Give your study sessions a time and a place." />
    {error && <Notice>{error}</Notice>}
    <form onSubmit={create} className={`${cardClass} mb-6 grid gap-3 p-4 md:grid-cols-[minmax(180px,1fr)_180px_200px_170px_110px_auto] md:items-end`}>
      <label className="text-xs font-semibold text-[#69756F]">Session title<input value={title} onChange={(e) => setTitle(e.target.value)} required maxLength={160} className={`${inputClass} mt-1`} placeholder="e.g. Biology revision" /></label>
      <label className="text-xs font-semibold text-[#69756F]">Subject<select value={subjectId} onChange={(e) => setSubjectId(e.target.value)} className={`${inputClass} mt-1`}><option value="">No subject</option>{subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></label>
      <label className="text-xs font-semibold text-[#69756F]">Link task<select value={taskId} onChange={(e) => { setTaskId(e.target.value); const task = tasks.find((t) => t.id === e.target.value); if (task) { setTitle(task.title); setSubjectId(task.subjectId || ""); setDuration(task.estimatedMinutes); } }} className={`${inputClass} mt-1`}><option value="">No task</option>{tasks.map((t) => <option key={t.id} value={t.id}>{t.title}</option>)}</select></label>
      <label className="text-xs font-semibold text-[#69756F]">Starts at<input type="datetime-local" value={startsAt} onChange={(e) => setStartsAt(e.target.value)} required className={`${inputClass} mt-1`} /></label>
      <label className="text-xs font-semibold text-[#69756F]">Minutes<input type="number" min={5} max={600} step={5} value={duration} onChange={(e) => setDuration(Number(e.target.value))} className={`${inputClass} mt-1`} /></label>
      <button className={buttonClass} disabled={saving}><Plus size={17} />Schedule</button>
    </form>

    <section className={`${cardClass} p-4 sm:p-5`}>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3"><div className="flex items-center gap-2"><button className="rounded-lg border border-[#E5E7E2] px-3 py-2 text-sm hover:bg-[#F5F6F1]" onClick={() => shift(-1)} type="button" aria-label="Previous period">‹</button><button className="rounded-lg border border-[#E5E7E2] px-3 py-2 text-sm hover:bg-[#F5F6F1]" onClick={() => { setLoading(true); setCursor(new Date()); }} type="button">Today</button><button className="rounded-lg border border-[#E5E7E2] px-3 py-2 text-sm hover:bg-[#F5F6F1]" onClick={() => shift(1)} type="button" aria-label="Next period">›</button><h2 className="ml-2 font-semibold text-[#10231D]">{titleRange}</h2></div><div className="flex rounded-xl bg-[#F5F6F1] p-1">{(["day", "week", "month"] as const).map((value) => <button key={value} type="button" onClick={() => changeView(value)} className={`rounded-lg px-3 py-1.5 text-sm capitalize ${view === value ? "bg-white font-semibold text-[#087F68] shadow-sm" : "text-[#758079]"}`}>{value}</button>)}</div></div>
      {loading ? <p className="py-10 text-center text-sm text-[#858B87]">Loading sessions…</p> : <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{days.map((day) => { const dayEvents = events.filter((event) => new Date(event.startsAt).toDateString() === day.toDateString()); return <div key={day.toISOString()} className="min-h-40 rounded-xl border border-[#E5E7E2] bg-[#FBFCFA] p-3"><div className="mb-3 flex items-center justify-between"><div className="font-semibold text-[#10231D]">{day.toLocaleDateString([], { weekday: "short", month: "short", day: "numeric" })}</div>{day.toDateString() === new Date().toDateString() && <span className="rounded-full bg-[#E6F3EF] px-2 py-0.5 text-[11px] font-semibold text-[#087F68]">Today</span>}</div>{dayEvents.length ? <div className="space-y-2">{dayEvents.map((event) => <article key={event.id} className="rounded-lg border-l-4 border-[#087F68] bg-white p-3 shadow-sm"><div className="flex items-start gap-2"><div className="min-w-0 flex-1"><div className="font-medium text-[#202B27]">{event.title}</div><div className="mt-1 flex flex-wrap gap-2 text-xs text-[#858B87]"><span className="inline-flex items-center gap-1"><Clock3 size={12} />{new Date(event.startsAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })} – {new Date(event.endsAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}</span>{event.subjectName && <span>{event.subjectName}</span>}</div></div><button onClick={() => void remove(event.id)} className="text-[#9AA29D] hover:text-red-600" aria-label="Delete event"><Trash2 size={15} /></button></div></article>)}</div> : <p className="pt-3 text-sm text-[#A3AAA5]">No sessions scheduled</p>}</div>; })}</div>}
    </section>
    {!loading && !events.length && <div className="mt-5"><EmptyState title="Plan your next study session" description="Add a session above or use “Plan my day” on your Today page." icon="▦" /></div>}
    <p className="mt-4 flex items-center gap-2 text-xs text-[#858B87]"><CalendarDays size={14} />Your planner is private to your account.</p>
  </>;
}
