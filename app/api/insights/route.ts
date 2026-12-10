import { NextResponse } from "next/server";
import { and, eq, isNotNull } from "drizzle-orm";
import { getDb } from "@/src/db";
import { tasks, studySessions, subjects } from "@/src/db/schema";
import { getSessionUserId } from "@/src/lib/auth";

export async function GET() {
  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ message: "Sign in to view insights." }, { status: 401 });
  try {
    const db = getDb();
    const [allTasks, finishedTasks, sessions, allSubjects] = await Promise.all([
      db.select({ id: tasks.id, completedAt: tasks.completedAt }).from(tasks).where(eq(tasks.userId, userId)),
      db.select({ completedAt: tasks.completedAt }).from(tasks).where(and(eq(tasks.userId, userId), isNotNull(tasks.completedAt))),
      db.select({ subjectId: studySessions.subjectId, durationMinutes: studySessions.durationMinutes, startsAt: studySessions.startsAt }).from(studySessions).where(eq(studySessions.userId, userId)),
      db.select({ id: subjects.id, name: subjects.name, color: subjects.color }).from(subjects).where(eq(subjects.userId, userId)),
    ]);
    const now = new Date();
    const weekStart = new Date(now);
    weekStart.setDate(now.getDate() - ((now.getDay() + 2) % 7));
    weekStart.setHours(0, 0, 0, 0);
    const weekSessions = sessions.filter((session) => session.startsAt >= weekStart);
    const daily = Array.from({ length: 7 }, (_, index) => {
      const date = new Date(weekStart);
      date.setDate(weekStart.getDate() + index);
      const key = date.toDateString();
      return {
        date: date.toISOString(),
        label: date.toLocaleDateString("en", { weekday: "short" }),
        minutes: weekSessions.filter((session) => session.startsAt.toDateString() === key).reduce((sum, session) => sum + session.durationMinutes, 0),
        completedTasks: finishedTasks.filter((task) => task.completedAt?.toDateString() === key).length,
      };
    });
    const bySubject = allSubjects.map((subject) => ({
      name: subject.name,
      color: subject.color,
      minutes: sessions.filter((session) => session.subjectId === subject.id).reduce((sum, session) => sum + session.durationMinutes, 0),
    }));
    const completedCount = finishedTasks.length;
    const focusMinutes = sessions.reduce((sum, session) => sum + session.durationMinutes, 0);
    const monthStart = new Date(now);
    monthStart.setDate(now.getDate() - 34);
    monthStart.setHours(0, 0, 0, 0);
    const monthly = Array.from({ length: 5 }, (_, index) => {
      const start = new Date(monthStart);
      start.setDate(monthStart.getDate() + index * 7);
      const end = new Date(start);
      end.setDate(start.getDate() + 7);
      return {
        label: `Week ${index + 1}`,
        minutes: sessions.filter((session) => session.startsAt >= start && session.startsAt < end).reduce((sum, session) => sum + session.durationMinutes, 0),
        completedTasks: finishedTasks.filter((task) => task.completedAt && task.completedAt >= start && task.completedAt < end).length,
      };
    });
    return NextResponse.json({
      summary: { taskCount: allTasks.length, completedTasks: completedCount, completionRate: allTasks.length ? Math.round(completedCount / allTasks.length * 100) : 0, focusMinutes, weeklyMinutes: weekSessions.reduce((sum, session) => sum + session.durationMinutes, 0) },
      daily,
      monthly,
      bySubject,
      mostProductiveDay: daily.reduce((best, day) => day.minutes > best.minutes ? day : best, daily[0]),
    });
  } catch (error) {
    console.error("Insights load failed", error);
    return NextResponse.json({ message: "Could not load insights." }, { status: 500 });
  }
}
