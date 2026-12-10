"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Pause, Play, RotateCcw, Timer, Volume2 } from "lucide-react";
import { api, buttonClass, cardClass, inputClass, Subject } from "@/src/lib/workspace";
import { Notice, PageHeading } from "@/src/Components/workspace/WorkspaceUI";

type Mode = "focus" | "short" | "long";
type SavedSession = { id: string; durationMinutes: number; startsAt: string; sessionType: string };

export default function FocusPage() {
  const [mode, setMode] = useState<Mode>("focus"); const [focusMinutes, setFocusMinutes] = useState(25); const [shortMinutes, setShortMinutes] = useState(5); const [longMinutes, setLongMinutes] = useState(15);
  const [remaining, setRemaining] = useState(25 * 60); const [running, setRunning] = useState(false); const [sessions, setSessions] = useState<SavedSession[]>([]); const [subjects, setSubjects] = useState<Subject[]>([]); const [subjectId, setSubjectId] = useState("");
  const [error, setError] = useState(""); const [notice, setNotice] = useState(""); const [saving, setSaving] = useState(false); const [savingTimerSettings, setSavingTimerSettings] = useState(false); const startedAt = useRef<Date | null>(null); const completedRef = useRef(false); const countRef = useRef(0);
  const durationFor = useCallback((target: Mode) => (target === "focus" ? focusMinutes : target === "short" ? shortMinutes : longMinutes) * 60, [focusMinutes, shortMinutes, longMinutes]);
  useEffect(() => { Promise.all([api<{ subjects: Subject[] }>("/api/subjects"), api<{ sessions: SavedSession[] }>("/api/study-sessions"), api<{ user: { focusMinutes: number; shortBreakMinutes: number; longBreakMinutes: number } }>("/api/settings")]).then(([s, d, settings]) => { setSubjects(s.subjects); setSessions(d.sessions); countRef.current = d.sessions.filter((x) => x.sessionType === "focus").length; setFocusMinutes(settings.user.focusMinutes); setShortMinutes(settings.user.shortBreakMinutes); setLongMinutes(settings.user.longBreakMinutes); setRemaining(settings.user.focusMinutes * 60); }).catch((e) => setError(e.message)); }, []);
  const todaysSessions = useMemo(() => sessions.filter((session) => new Date(session.startsAt).toDateString() === new Date().toDateString()), [sessions]);
  const todayMinutes = todaysSessions.reduce((sum, session) => sum + session.durationMinutes, 0);
  const onComplete = useCallback(async () => {
    if (completedRef.current) return;
    completedRef.current = true; setRunning(false);
    if (mode === "focus") {
      setSaving(true);
      try {
        const data = await api<{ session: SavedSession }>("/api/study-sessions", { method: "POST", body: JSON.stringify({ title: subjectId ? `Focus: ${subjects.find((s) => s.id === subjectId)?.name || "Study"}` : "Focus session", subjectId: subjectId || null, startsAt: (startedAt.current || new Date(Date.now() - durationFor("focus") * 1000)).toISOString(), durationMinutes: focusMinutes, sessionType: "focus", completed: true }) });
        setSessions((all) => [data.session, ...all]); countRef.current += 1; setNotice("Focus session saved. Nice work!");
      } catch (e) { setError(e instanceof Error ? e.message : "Could not save focus session."); }
      finally { setSaving(false); }
      const nextMode: Mode = countRef.current > 0 && countRef.current % 4 === 0 ? "long" : "short";
      setMode(nextMode); setRemaining(durationFor(nextMode));
    } else { setMode("focus"); setRemaining(durationFor("focus")); setNotice("Break complete. Ready for another focus session?"); }
  }, [mode, subjectId, subjects, durationFor, focusMinutes]);
  const completionRef = useRef(onComplete);
  useEffect(() => { completionRef.current = onComplete; }, [onComplete]);
  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => setRemaining((seconds) => {
      if (seconds <= 1) { window.setTimeout(() => void completionRef.current(), 0); return 0; }
      return seconds - 1;
    }), 1000);
    return () => window.clearInterval(timer);
  }, [running]);

  function selectMode(next: Mode) { setRunning(false); completedRef.current = false; setMode(next); setRemaining(durationFor(next)); startedAt.current = null; }
  function toggleTimer() { if (running) { setRunning(false); return; } if (!remaining) setRemaining(durationFor(mode)); if (mode === "focus" && !startedAt.current) startedAt.current = new Date(); completedRef.current = false; setRunning(true); setNotice(""); }
  function resetTimer() { setRunning(false); completedRef.current = false; startedAt.current = null; setRemaining(durationFor(mode)); }
  function updateDuration(target: Mode, value: number) { const safe = Math.min(90, Math.max(1, value || 1)); if (target === "focus") setFocusMinutes(safe); if (target === "short") setShortMinutes(safe); if (target === "long") setLongMinutes(safe); if (target === mode && !running) setRemaining(safe * 60); }
  async function saveTimerSettings() { setSavingTimerSettings(true); setError(""); try { await api("/api/settings", { method: "PATCH", body: JSON.stringify({ focusMinutes, shortBreakMinutes: shortMinutes, longBreakMinutes: longMinutes }) }); setNotice("Timer settings saved to your account."); } catch (e) { setError(e instanceof Error ? e.message : "Could not save timer settings."); } finally { setSavingTimerSettings(false); } }
  const display = `${String(Math.floor(remaining / 60)).padStart(2, "0")}:${String(remaining % 60).padStart(2, "0")}`;
  const progressPercent = 100 - remaining / durationFor(mode) * 100;

  return <>
    <PageHeading title="Focus" description="A little focused time adds up. Choose a subject and begin." />
    {error && <Notice>{error}</Notice>}{notice && <Notice tone="success">{notice}</Notice>}
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1.4fr)_minmax(300px,0.8fr)]">
      <section className={`${cardClass} flex flex-col items-center px-5 py-8 sm:px-10`}>
        <div className="mb-7 flex rounded-xl bg-[#F5F6F1] p-1">{(["focus", "short", "long"] as Mode[]).map((item) => <button key={item} onClick={() => selectMode(item)} className={`rounded-lg px-4 py-2 text-sm capitalize transition ${mode === item ? "bg-white font-semibold text-[#087F68] shadow-sm" : "text-[#758079]"}`} type="button">{item === "short" ? "Short break" : item === "long" ? "Long break" : "Focus"}</button>)}</div>
        <div className="relative grid h-64 w-64 place-items-center rounded-full" style={{ background: `conic-gradient(#087F68 ${progressPercent}%, #EEF0EB ${progressPercent}% 100%)` }}><div className="grid h-[calc(100%-18px)] w-[calc(100%-18px)] place-items-center rounded-full bg-white"><div className="text-center"><div className="font-mono text-6xl font-semibold tracking-tight text-[#10231D]">{display}</div><div className="mt-2 text-sm capitalize text-[#858B87]">{mode === "focus" ? "Time to focus" : `${mode} break`}</div></div></div></div>
        <div className="mt-7 flex items-center gap-3"><button onClick={toggleTimer} className={buttonClass}><span className="grid h-5 w-5 place-items-center">{running ? <Pause size={17} /> : <Play size={17} />}</span>{running ? "Pause" : "Start focus"}</button><button onClick={resetTimer} className="grid h-11 w-11 place-items-center rounded-xl border border-[#E5E7E2] text-[#69756F] transition hover:bg-[#F5F6F1]" aria-label="Reset timer"><RotateCcw size={17} /></button></div>
        <label className="mt-6 w-full max-w-xs text-sm font-medium text-[#69756F]">Study subject<select value={subjectId} onChange={(e) => setSubjectId(e.target.value)} className={`${inputClass} mt-1`}><option value="">Choose a subject</option>{subjects.map((subject) => <option key={subject.id} value={subject.id}>{subject.name}</option>)}</select></label>
      </section>
      <div className="space-y-5">
        <section className={`${cardClass} p-5`}><div className="flex items-center gap-2 font-semibold text-[#10231D]"><Timer size={18} className="text-[#087F68]" />Today&apos;s focus</div><div className="mt-5 grid grid-cols-2 gap-3"><div className="rounded-xl bg-[#F5F6F1] p-4"><div className="text-2xl font-bold text-[#10231D]">{Math.floor(todayMinutes / 60)}h {todayMinutes % 60}m</div><div className="mt-1 text-sm text-[#858B87]">Study time</div></div><div className="rounded-xl bg-[#F5F6F1] p-4"><div className="text-2xl font-bold text-[#10231D]">{todaysSessions.filter((s) => s.sessionType === "focus").length}</div><div className="mt-1 text-sm text-[#858B87]">Focus sessions</div></div></div><div className="mt-4 flex items-center gap-2 text-xs text-[#858B87]"><Volume2 size={14} />Completed focus blocks are saved to your study history.</div></section>
        <section className={`${cardClass} p-5`}><h2 className="font-semibold text-[#10231D]">Timer settings</h2><div className="mt-4 space-y-3">{([['Focus', focusMinutes, 'focus'], ['Short break', shortMinutes, 'short'], ['Long break', longMinutes, 'long']] as const).map(([label, value, key]) => <label key={key} className="flex items-center justify-between gap-4 text-sm text-[#69756F]">{label}<span className="flex items-center gap-2"><input type="number" min={1} max={90} value={value} onChange={(e) => updateDuration(key, Number(e.target.value))} className="w-20 rounded-lg border border-[#E5E7E2] px-3 py-2 text-right text-[#202B27]" /><span>min</span></span></label>)}</div><p className="mt-3 text-xs text-[#858B87]">Set any duration from 1 to 90 minutes.</p><button type="button" className={`${buttonClass} mt-4 w-full`} onClick={() => void saveTimerSettings()} disabled={savingTimerSettings}>{savingTimerSettings ? "Saving…" : "Save timer settings"}</button></section>
        {saving && <p className="text-center text-sm text-[#758079]">Saving your focus session…</p>}
      </div>
    </div>
  </>;
}
