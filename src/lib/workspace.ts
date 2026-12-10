export type Subject = { id: string; name: string; description?: string | null; color: string; taskCount?: number; completedTasks?: number; studyMinutes?: number };
export type Task = {
  id: string; title: string; notes?: string | null; subjectId?: string | null; subjectName?: string | null;
  subjectColor?: string | null; priority: "low" | "medium" | "high"; estimatedMinutes: number;
  dueAt?: string | Date | null; completedAt?: string | Date | null;
};
export type Goal = { id: string; title: string; period: "daily" | "weekly" | "monthly"; targetValue: number; currentValue: number; unit: string; targetDate?: string | Date | null; completedAt?: string | Date | null };
export type PlannerEvent = { id: string; title: string; startsAt: string; endsAt: string; eventType: string; subjectName?: string | null; taskTitle?: string | null };

export async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, { ...init, headers: { "Content-Type": "application/json", ...init?.headers } });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || "Something went wrong. Please try again.");
  return data as T;
}

export const cardClass = "rounded-2xl border border-[#E5E7E2] bg-white shadow-[0_1px_2px_rgba(16,35,29,0.04)]";
export const buttonClass = "inline-flex items-center justify-center gap-2 rounded-xl bg-[#087F68] px-4 py-2.5 font-semibold text-white transition hover:bg-[#066b59] disabled:cursor-not-allowed disabled:opacity-50";
export const inputClass = "w-full rounded-xl border border-[#E5E7E2] bg-white px-4 py-3 text-[#202B27] outline-none transition placeholder:text-[#858B87] focus:border-[#087F68] focus:ring-2 focus:ring-[#087F68]/15";
export const mutedButtonClass = "inline-flex items-center justify-center gap-2 rounded-xl border border-[#E5E7E2] bg-white px-3 py-2 text-sm font-medium text-[#53605A] transition hover:bg-[#F5F6F1]";
