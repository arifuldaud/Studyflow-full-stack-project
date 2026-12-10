"use client";

import { useState } from "react";
import { Check, Clock3, Pencil, Plus, Trash2, X } from "lucide-react";
import { buttonClass, cardClass, inputClass, mutedButtonClass, Task, Subject } from "@/src/lib/workspace";

export function PageHeading({ title, description, action }: { title: string; description: string; action?: React.ReactNode }) {
  return <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"><div><h1 className="text-3xl font-bold tracking-tight text-[#10231D]">{title}</h1><p className="mt-1 text-[#758079]">{description}</p></div>{action}</div>;
}

export function Notice({ children, tone = "error" }: { children: React.ReactNode; tone?: "error" | "success" }) {
  return <div role={tone === "error" ? "alert" : "status"} className={`mb-4 rounded-xl border px-4 py-3 text-sm ${tone === "error" ? "border-red-200 bg-red-50 text-red-700" : "border-[#B8DED1] bg-[#E6F3EF] text-[#087F68]"}`}>{children}</div>;
}

export function EmptyState({ title, description, icon = "✦" }: { title: string; description: string; icon?: string }) {
  return <div className={`${cardClass} grid min-h-48 place-items-center p-8 text-center`}><div><div className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-2xl bg-[#E6F3EF] text-2xl text-[#087F68]">{icon}</div><h3 className="font-semibold text-[#202B27]">{title}</h3><p className="mt-1 max-w-sm text-sm text-[#858B87]">{description}</p></div></div>;
}

export function TaskEditor({ subjects, initial, onSave, onCancel, submitLabel = "Save task" }: {
  subjects: Subject[]; initial?: Partial<Task>; onSave: (value: Record<string, unknown>) => Promise<void>; onCancel?: () => void; submitLabel?: string;
}) {
  const [title, setTitle] = useState(initial?.title || "");
  const [subjectId, setSubjectId] = useState(initial?.subjectId || "");
  const [priority, setPriority] = useState(initial?.priority || "medium");
  const [minutes, setMinutes] = useState(initial?.estimatedMinutes || 30);
  const [due, setDue] = useState(initial?.dueAt ? new Date(initial.dueAt).toISOString().slice(0, 16) : "");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setSaving(true); setError("");
    try { await onSave({ title, subjectId: subjectId || null, priority, estimatedMinutes: Number(minutes), dueAt: due ? new Date(due).toISOString() : null }); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Could not save this task."); }
    finally { setSaving(false); }
  }
  return <form onSubmit={submit} className="grid gap-3 rounded-2xl border border-[#DCE9E3] bg-[#FAFCFA] p-4 md:grid-cols-[minmax(180px,1fr)_170px_130px_110px_210px_auto] md:items-end">
    <label className="text-xs font-semibold text-[#69756F]">Task title<input autoFocus required maxLength={160} value={title} onChange={(e) => setTitle(e.target.value)} className={`${inputClass} mt-1 text-sm`} placeholder="e.g. Review chapter 4" /></label>
    <label className="text-xs font-semibold text-[#69756F]">Subject<select value={subjectId} onChange={(e) => setSubjectId(e.target.value)} className={`${inputClass} mt-1 text-sm`}><option value="">No subject</option>{subjects.map((subject) => <option key={subject.id} value={subject.id}>{subject.name}</option>)}</select></label>
    <label className="text-xs font-semibold text-[#69756F]">Priority<select value={priority} onChange={(e) => setPriority(e.target.value as Task["priority"])} className={`${inputClass} mt-1 text-sm`}><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option></select></label>
    <label className="text-xs font-semibold text-[#69756F]">Minutes<input type="number" min={5} max={600} step={5} value={minutes} onChange={(e) => setMinutes(Number(e.target.value))} className={`${inputClass} mt-1 text-sm`} /></label>
    <label className="text-xs font-semibold text-[#69756F]">Deadline<input type="datetime-local" value={due} onChange={(e) => setDue(e.target.value)} className={`${inputClass} mt-1 text-sm`} /></label>
    <div className="flex gap-2"><button disabled={saving} className={buttonClass} type="submit"><Check size={16} />{saving ? "Saving" : submitLabel}</button>{onCancel && <button className={mutedButtonClass} type="button" onClick={onCancel} aria-label="Cancel"><X size={16} /></button>}</div>
    {error && <p role="alert" className="text-sm text-red-600 md:col-span-full">{error}</p>}
  </form>;
}

export function TaskRow({ task, onChange, onDelete, subjects }: { task: Task; subjects: Subject[]; onChange: (task: Task) => void; onDelete: (id: string) => void }) {
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  if (editing) return <TaskEditor subjects={subjects} initial={task} submitLabel="Update" onCancel={() => setEditing(false)} onSave={async (value) => { setBusy(true); try { const response = await fetch(`/api/tasks/${task.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(value) }); const data = await response.json(); if (!response.ok) throw new Error(data.message); onChange({ ...task, ...data.task, subjectName: subjects.find((item) => item.id === data.task.subjectId)?.name || null }); setEditing(false); } finally { setBusy(false); } }} />;
  return <article className={`${cardClass} flex items-center gap-3 p-4 transition hover:border-[#C5DCD3] ${task.completedAt ? "opacity-70" : ""}`}>
    <button type="button" disabled={busy} onClick={async () => { setBusy(true); try { const response = await fetch(`/api/tasks/${task.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ completed: !task.completedAt }) }); const data = await response.json(); if (!response.ok) throw new Error(data.message); onChange({ ...task, ...data.task }); } catch (error) { window.alert(error instanceof Error ? error.message : "Could not update task."); } finally { setBusy(false); } }} aria-label={task.completedAt ? "Mark task pending" : "Mark task complete"} className={`grid h-6 w-6 shrink-0 place-items-center rounded-md border transition ${task.completedAt ? "border-[#087F68] bg-[#087F68] text-white" : "border-[#D6DDD7] hover:border-[#087F68]"}`}>{task.completedAt && <Check size={15} />}</button>
    <div className="min-w-0 flex-1"><div className={`font-medium ${task.completedAt ? "text-[#858B87] line-through" : "text-[#202B27]"}`}>{task.title}</div><div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-[#758079]">
      {task.subjectName && <span className="rounded-full border border-[#E5E7E2] px-2.5 py-1"><span className="mr-1.5 inline-block h-2 w-2 rounded-full" style={{ backgroundColor: task.subjectColor || "#087F68" }} />{task.subjectName}</span>}
      <span className={`rounded-full border px-2.5 py-1 ${task.priority === "high" ? "border-[#F4C6B8] text-[#B5472C]" : task.priority === "low" ? "border-[#E5E7E2]" : "border-[#EAD9B0] text-[#A36A00]"}`}>{task.priority}</span>
      <span className="inline-flex items-center gap-1"><Clock3 size={13} />{task.estimatedMinutes}m</span>
      {task.dueAt && <span>Due {new Date(task.dueAt).toLocaleString([], { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}</span>}
    </div></div>
    <button type="button" onClick={() => setEditing(true)} aria-label="Edit task" className="grid h-9 w-9 place-items-center rounded-lg text-[#758079] transition hover:bg-[#F5F6F1] hover:text-[#087F68]"><Pencil size={16} /></button>
    <button type="button" onClick={() => onDelete(task.id)} aria-label="Delete task" className="grid h-9 w-9 place-items-center rounded-lg text-[#758079] transition hover:bg-red-50 hover:text-red-600"><Trash2 size={17} /></button>
  </article>;
}

export function AddTaskButton({ onClick }: { onClick: () => void }) { return <button type="button" onClick={onClick} className={buttonClass}><Plus size={18} />Add task</button>; }
