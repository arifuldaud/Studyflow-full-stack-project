"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowDownWideNarrow, Search } from "lucide-react";
import { api, inputClass, Subject, Task } from "@/src/lib/workspace";
import { AddTaskButton, EmptyState, Notice, PageHeading, TaskEditor, TaskRow } from "@/src/Components/workspace/WorkspaceUI";

export default function TasksPage() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [filter, setFilter] = useState("all");
  const [priority, setPriority] = useState("all");
  const [subjectId, setSubjectId] = useState("all");
  const [search, setSearch] = useState("");
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  useEffect(() => { Promise.all([api<{ tasks: Task[] }>("/api/tasks"), api<{ subjects: Subject[] }>("/api/subjects")]).then(([t, s]) => { setTasks(t.tasks); setSubjects(s.subjects); }).catch((e) => setError(e.message)).finally(() => setLoading(false)); }, []);

  const visible = useMemo(() => tasks.filter((task) => {
    if (filter === "pending" && task.completedAt) return false;
    if (filter === "completed" && !task.completedAt) return false;
    if (priority !== "all" && task.priority !== priority) return false;
    if (subjectId !== "all" && task.subjectId !== subjectId) return false;
    if (search && !task.title.toLowerCase().includes(search.toLowerCase()) && !task.notes?.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  }).sort((a, b) => Number(Boolean(a.completedAt)) - Number(Boolean(b.completedAt)) || ({ high: 0, medium: 1, low: 2 }[a.priority] - { high: 0, medium: 1, low: 2 }[b.priority]) || (a.dueAt ? new Date(a.dueAt).getTime() : Infinity) - (b.dueAt ? new Date(b.dueAt).getTime() : Infinity)), [tasks, filter, priority, subjectId, search]);

  async function addTask(value: Record<string, unknown>) { const data = await api<{ task: Task }>("/api/tasks", { method: "POST", body: JSON.stringify(value) }); setTasks((current) => [data.task, ...current]); setAdding(false); }
  async function deleteTask(id: string) { try { await api(`/api/tasks/${id}`, { method: "DELETE" }); setTasks((current) => current.filter((task) => task.id !== id)); } catch (e) { setError(e instanceof Error ? e.message : "Could not delete task."); } }
  function updateTask(updated: Task) { setTasks((current) => current.map((task) => task.id === updated.id ? updated : task)); }

  return <>
    <PageHeading title="Tasks" description="Keep your study work clear, organized, and moving forward." action={<AddTaskButton onClick={() => setAdding((value) => !value)} />} />
    {error && <Notice>{error}</Notice>}
    {adding && <div className="mb-5"><TaskEditor subjects={subjects} onCancel={() => setAdding(false)} onSave={addTask} /></div>}
    <section className="mb-5 grid gap-3 rounded-2xl border border-[#E5E7E2] bg-white p-4 sm:grid-cols-2 xl:grid-cols-[minmax(220px,1fr)_170px_160px_180px]">
      <label className="relative"><Search size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#858B87]" /><input value={search} onChange={(e) => setSearch(e.target.value)} className={`${inputClass} pl-10`} placeholder="Search tasks" /></label>
      <select value={filter} onChange={(e) => setFilter(e.target.value)} className={inputClass} aria-label="Filter task status"><option value="all">All tasks</option><option value="pending">Pending</option><option value="completed">Completed</option></select>
      <select value={priority} onChange={(e) => setPriority(e.target.value)} className={inputClass} aria-label="Filter priority"><option value="all">Any priority</option><option value="high">High priority</option><option value="medium">Medium priority</option><option value="low">Low priority</option></select>
      <select value={subjectId} onChange={(e) => setSubjectId(e.target.value)} className={inputClass} aria-label="Filter subject"><option value="all">All subjects</option>{subjects.map((subject) => <option key={subject.id} value={subject.id}>{subject.name}</option>)}</select>
    </section>
    <div className="mb-3 flex items-center gap-2 text-sm text-[#758079]"><ArrowDownWideNarrow size={16} />Sorted by priority and nearest deadline <span className="ml-auto">{visible.length} task{visible.length === 1 ? "" : "s"}</span></div>
    {loading ? <p className="py-12 text-center text-sm text-[#858B87]">Loading tasks…</p> : visible.length ? <div className="space-y-3">{visible.map((task) => <TaskRow key={task.id} task={task} subjects={subjects} onChange={updateTask} onDelete={(id) => void deleteTask(id)} />)}</div> : <EmptyState title="No matching tasks" description="Add a task or change your filters to see more." />}
    {!subjects.length && <p className="mt-4 text-sm text-[#758079]">Add a subject first to organize your tasks by class.</p>}
  </>;
}
