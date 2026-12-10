"use client";

import { useEffect, useState } from "react";
import { Check, Minus, Plus, Target, Trash2 } from "lucide-react";
import { api, buttonClass, cardClass, Goal, inputClass, mutedButtonClass } from "@/src/lib/workspace";
import { EmptyState, Notice, PageHeading } from "@/src/Components/workspace/WorkspaceUI";

export default function GoalsPage() {
  const [goals, setGoals] = useState<Goal[]>([]); const [title, setTitle] = useState(""); const [period, setPeriod] = useState<Goal["period"]>("weekly"); const [targetValue, setTargetValue] = useState(5); const [unit, setUnit] = useState("tasks"); const [targetDate, setTargetDate] = useState("");
  const [error, setError] = useState(""); const [loading, setLoading] = useState(true); const [saving, setSaving] = useState(false);
  useEffect(() => { api<{ goals: Goal[] }>("/api/goals").then((data) => setGoals(data.goals)).catch((e) => setError(e.message)).finally(() => setLoading(false)); }, []);
  async function create(event: React.FormEvent) { event.preventDefault(); setSaving(true); setError(""); try { const data = await api<{ goal: Goal }>("/api/goals", { method: "POST", body: JSON.stringify({ title, period, targetValue, unit, targetDate: targetDate ? new Date(`${targetDate}T23:59:59`).toISOString() : null }) }); setGoals((list) => [data.goal, ...list]); setTitle(""); setTargetDate(""); } catch (e) { setError(e instanceof Error ? e.message : "Could not create goal."); } finally { setSaving(false); } }
  async function update(goal: Goal, currentValue: number) { try { const data = await api<{ goal: Goal }>(`/api/goals/${goal.id}`, { method: "PATCH", body: JSON.stringify({ currentValue, completed: currentValue >= goal.targetValue }) }); setGoals((list) => list.map((g) => g.id === goal.id ? { ...g, ...data.goal } : g)); } catch (e) { setError(e instanceof Error ? e.message : "Could not update goal."); } }
  async function remove(goal: Goal) { if (!window.confirm(`Delete goal “${goal.title}”?`)) return; try { await api(`/api/goals/${goal.id}`, { method: "DELETE" }); setGoals((list) => list.filter((g) => g.id !== goal.id)); } catch (e) { setError(e instanceof Error ? e.message : "Could not delete goal."); } }

  return <>
    <PageHeading title="Goals" description="Set a clear target and make steady progress toward it." />
    {error && <Notice>{error}</Notice>}
    <form onSubmit={create} className={`${cardClass} mb-6 grid gap-3 p-4 md:grid-cols-[minmax(180px,1fr)_130px_115px_135px_170px_auto] md:items-end`}>
      <label className="text-xs font-semibold text-[#69756F]">Goal<input className={`${inputClass} mt-1`} required maxLength={160} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Complete calculus revision" /></label>
      <label className="text-xs font-semibold text-[#69756F]">Period<select className={`${inputClass} mt-1`} value={period} onChange={(e) => setPeriod(e.target.value as Goal["period"])}><option value="daily">Daily</option><option value="weekly">Weekly</option><option value="monthly">Monthly</option></select></label>
      <label className="text-xs font-semibold text-[#69756F]">Target<input className={`${inputClass} mt-1`} type="number" min={1} max={10000} value={targetValue} onChange={(e) => setTargetValue(Number(e.target.value))} /></label>
      <label className="text-xs font-semibold text-[#69756F]">Measure<select className={`${inputClass} mt-1`} value={unit} onChange={(e) => setUnit(e.target.value)}><option value="tasks">Tasks</option><option value="minutes">Focus minutes</option><option value="chapters">Chapters</option><option value="sessions">Sessions</option></select></label>
      <label className="text-xs font-semibold text-[#69756F]">Target date<input type="date" value={targetDate} onChange={(e) => setTargetDate(e.target.value)} className={`${inputClass} mt-1`} /></label>
      <button className={buttonClass} disabled={saving}><Plus size={17} />Create goal</button>
    </form>
    {loading ? <p className="py-10 text-center text-sm text-[#858B87]">Loading goals…</p> : goals.length ? <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{goals.map((goal) => {
      const percent = Math.min(100, Math.round(goal.currentValue / goal.targetValue * 100)); const done = Boolean(goal.completedAt) || percent >= 100;
      return <article key={goal.id} className={`${cardClass} p-5`}><div className="flex items-start gap-3"><span className={`grid h-10 w-10 place-items-center rounded-xl ${done ? "bg-[#E6F3EF] text-[#087F68]" : "bg-[#F5F6F1] text-[#69756F]"}`}>{done ? <Check size={20} /> : <Target size={20} />}</span><div className="min-w-0 flex-1"><span className="text-xs font-semibold uppercase tracking-wide text-[#087F68]">{goal.period} goal</span><h2 className="mt-1 font-semibold text-[#10231D]">{goal.title}</h2></div><button onClick={() => void remove(goal)} aria-label="Delete goal" className="grid h-8 w-8 place-items-center rounded-lg text-[#858B87] hover:bg-red-50 hover:text-red-600"><Trash2 size={16} /></button></div>
        <div className="mt-5 flex items-end justify-between"><span className="text-2xl font-bold text-[#10231D]">{goal.currentValue}<span className="text-base font-medium text-[#858B87]"> / {goal.targetValue}</span></span><span className="text-sm font-semibold text-[#087F68]">{percent}%</span></div>
        <div className="mt-2 h-2.5 rounded-full bg-[#EEF0EB]"><div className="h-full rounded-full bg-[#087F68] transition-all" style={{ width: `${percent}%` }} /></div>
        <div className="mt-4 flex items-center justify-between text-sm text-[#758079]"><span>{goal.unit}</span><div className="flex gap-2"><button disabled={goal.currentValue <= 0 || done} onClick={() => void update(goal, Math.max(0, goal.currentValue - 1))} className={mutedButtonClass} aria-label="Reduce progress"><Minus size={15} /></button><button disabled={done} onClick={() => void update(goal, Math.min(goal.targetValue, goal.currentValue + 1))} className={buttonClass} aria-label="Increase progress"><Plus size={15} />Progress</button></div></div>
      </article>;
    })}</div> : <EmptyState title="Make a goal you can reach" description="Create a daily, weekly, or monthly target and check in as you make progress." icon="◎" />}
  </>;
}
