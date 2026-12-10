"use client";

import { useEffect, useState } from "react";
import { BookOpen, Clock3, Pencil, Plus, Trash2, X } from "lucide-react";
import { api, buttonClass, cardClass, inputClass, mutedButtonClass, Subject } from "@/src/lib/workspace";
import { EmptyState, Notice, PageHeading } from "@/src/Components/workspace/WorkspaceUI";

export default function SubjectsPage() {
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [name, setName] = useState(""); const [description, setDescription] = useState(""); const [color, setColor] = useState("#087F68");
  const [editing, setEditing] = useState<string | null>(null); const [error, setError] = useState(""); const [loading, setLoading] = useState(true); const [saving, setSaving] = useState(false);
  useEffect(() => { api<{ subjects: Subject[] }>("/api/subjects").then((data) => setSubjects(data.subjects)).catch((e) => setError(e.message)).finally(() => setLoading(false)); }, []);
  function reset() { setName(""); setDescription(""); setColor("#087F68"); setEditing(null); }
  function startEdit(subject: Subject) { setName(subject.name); setDescription(subject.description || ""); setColor(subject.color); setEditing(subject.id); }
  async function submit(event: React.FormEvent) {
    event.preventDefault(); setSaving(true); setError("");
    try {
      if (editing) { const data = await api<{ subject: Subject }>(`/api/subjects/${editing}`, { method: "PATCH", body: JSON.stringify({ name, description, color }) }); setSubjects((list) => list.map((s) => s.id === editing ? { ...s, ...data.subject } : s)); }
      else { const data = await api<{ subject: Subject }>("/api/subjects", { method: "POST", body: JSON.stringify({ name, description, color }) }); setSubjects((list) => [...list, data.subject].sort((a, b) => a.name.localeCompare(b.name))); }
      reset();
    } catch (e) { setError(e instanceof Error ? e.message : "Could not save subject."); }
    finally { setSaving(false); }
  }
  async function remove(subject: Subject) {
    if (!window.confirm(`Delete ${subject.name}? Existing tasks will remain, but their subject will be cleared.`)) return;
    try { await api(`/api/subjects/${subject.id}`, { method: "DELETE" }); setSubjects((list) => list.filter((s) => s.id !== subject.id)); }
    catch (e) { setError(e instanceof Error ? e.message : "Could not delete subject."); }
  }

  return <>
    <PageHeading title="Subjects" description="Organize your work by class and see where your study time goes." />
    {error && <Notice>{error}</Notice>}
    <form onSubmit={submit} className={`${cardClass} mb-6 grid gap-3 p-4 md:grid-cols-[1fr_1.3fr_80px_auto] md:items-end`}>
      <label className="text-xs font-semibold text-[#69756F]">Subject name<input required maxLength={80} value={name} onChange={(e) => setName(e.target.value)} className={`${inputClass} mt-1`} placeholder="e.g. Physics" /></label>
      <label className="text-xs font-semibold text-[#69756F]">Description<input maxLength={500} value={description} onChange={(e) => setDescription(e.target.value)} className={`${inputClass} mt-1`} placeholder="What are you studying?" /></label>
      <label className="text-xs font-semibold text-[#69756F]">Color<input type="color" value={color} onChange={(e) => setColor(e.target.value)} className="mt-1 h-12 w-full cursor-pointer rounded-xl border border-[#E5E7E2] bg-white p-2" /></label>
      <div className="flex gap-2"><button disabled={saving} className={buttonClass}><Plus size={17} />{editing ? "Update" : "Add subject"}</button>{editing && <button type="button" className={mutedButtonClass} onClick={reset}><X size={16} /></button>}</div>
    </form>
    {loading ? <p className="py-10 text-center text-sm text-[#858B87]">Loading subjects…</p> : subjects.length ? <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{subjects.map((subject) => {
      const percent = subject.taskCount ? Math.round((subject.completedTasks || 0) / subject.taskCount * 100) : 0;
      return <article key={subject.id} className={`${cardClass} p-5`}><div className="flex items-start gap-3"><span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl text-white" style={{ background: subject.color }}><BookOpen size={20} /></span><div className="min-w-0 flex-1"><h2 className="truncate font-semibold text-[#10231D]">{subject.name}</h2><p className="mt-1 line-clamp-2 min-h-10 text-sm text-[#858B87]">{subject.description || "No description yet."}</p></div><div className="flex"><button aria-label={`Edit ${subject.name}`} onClick={() => startEdit(subject)} className="grid h-9 w-9 place-items-center rounded-lg text-[#758079] hover:bg-[#F5F6F1]"><Pencil size={15} /></button><button aria-label={`Delete ${subject.name}`} onClick={() => void remove(subject)} className="grid h-9 w-9 place-items-center rounded-lg text-[#758079] hover:bg-red-50 hover:text-red-600"><Trash2 size={16} /></button></div></div>
        <div className="mt-5 grid grid-cols-3 gap-2 text-center"><div className="rounded-xl bg-[#F5F6F1] p-3"><div className="font-bold text-[#10231D]">{subject.taskCount || 0}</div><div className="text-xs text-[#858B87]">Tasks</div></div><div className="rounded-xl bg-[#F5F6F1] p-3"><div className="font-bold text-[#10231D]">{subject.completedTasks || 0}</div><div className="text-xs text-[#858B87]">Done</div></div><div className="rounded-xl bg-[#F5F6F1] p-3"><div className="inline-flex items-center gap-1 font-bold text-[#10231D]"><Clock3 size={13} />{Math.floor((subject.studyMinutes || 0) / 60)}h</div><div className="text-xs text-[#858B87]">Study</div></div></div>
        <div className="mt-4"><div className="mb-1 flex justify-between text-xs text-[#758079]"><span>Task progress</span><span>{percent}%</span></div><div className="h-2 rounded-full bg-[#EEF0EB]"><div className="h-2 rounded-full transition-all" style={{ width: `${percent}%`, background: subject.color }} /></div></div>
      </article>;
    })}</div> : <EmptyState title="Your subjects start here" description="Add classes to organize tasks and understand your study habits." icon="⌂" />}
  </>;
}
