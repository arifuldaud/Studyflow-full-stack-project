"use client";

import { useEffect, useState } from "react";
import { Award, LockKeyhole, Sparkles } from "lucide-react";
import { api, cardClass } from "@/src/lib/workspace";
import { EmptyState, Notice, PageHeading } from "@/src/Components/workspace/WorkspaceUI";

type Achievement = { id: string; key: string; title: string; description: string; category: string; targetValue: number; progress: number; unlocked: boolean };
export default function AchievementsPage() {
  const [items, setItems] = useState<Achievement[]>([]); const [error, setError] = useState(""); const [loading, setLoading] = useState(true);
  useEffect(() => { api<{ achievements: Achievement[] }>("/api/achievements").then((data) => setItems(data.achievements)).catch((e) => setError(e.message)).finally(() => setLoading(false)); }, []);
  const unlocked = items.filter((item) => item.unlocked).length;
  return <>
    <PageHeading title="Achievements" description="Every finished task and focus block is progress worth celebrating." />
    {error && <Notice>{error}</Notice>}
    <section className="mb-5 flex flex-wrap items-center gap-4 rounded-2xl bg-[#10231D] p-5 text-white"><span className="grid h-12 w-12 place-items-center rounded-xl bg-white/10 text-[#E5B94A]"><Sparkles size={24} /></span><div><div className="text-lg font-semibold">Your milestones</div><div className="text-sm text-white/70">{unlocked} of {items.length} achievements unlocked</div></div><div className="ml-auto h-2 w-full max-w-48 overflow-hidden rounded-full bg-white/15 sm:w-48"><div className="h-full rounded-full bg-[#E5B94A]" style={{ width: items.length ? `${unlocked / items.length * 100}%` : "0%" }} /></div></section>
    {loading ? <p className="py-10 text-center text-sm text-[#858B87]">Loading achievements…</p> : items.length ? <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{items.map((item) => <article key={item.id} className={`${cardClass} p-5 ${item.unlocked ? "border-[#B8DED1]" : ""}`}><div className="flex items-start gap-3"><span className={`grid h-12 w-12 shrink-0 place-items-center rounded-2xl ${item.unlocked ? "bg-[#E6F3EF] text-[#087F68]" : "bg-[#F5F6F1] text-[#A4ACA6]"}`}>{item.unlocked ? <Award size={24} /> : <LockKeyhole size={20} />}</span><div><span className="text-xs font-semibold uppercase tracking-wide text-[#858B87]">{item.category}</span><h2 className="mt-1 font-semibold text-[#10231D]">{item.title}</h2><p className="mt-1 text-sm text-[#758079]">{item.description}</p></div></div><div className="mt-5 flex items-center justify-between text-xs text-[#858B87]"><span>{item.unlocked ? "Unlocked" : `${item.progress} / ${item.targetValue}`}</span>{item.unlocked && <span className="font-semibold text-[#087F68]">Earned</span>}</div><div className="mt-2 h-2 rounded-full bg-[#EEF0EB]"><div className="h-full rounded-full bg-[#087F68] transition-all" style={{ width: `${Math.min(100, item.progress / item.targetValue * 100)}%` }} /></div></article>)}</div> : <EmptyState title="Your achievements are waiting" description="Complete tasks and focus sessions to unlock milestones." icon="☆" />}
  </>;
}
