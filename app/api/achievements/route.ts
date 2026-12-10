import { NextResponse } from "next/server";
import { and, eq, gte } from "drizzle-orm";
import { getDb } from "@/src/db";
import { achievements, goals, studySessions, tasks, userAchievements } from "@/src/db/schema";
import { getSessionUserId } from "@/src/lib/auth";

const catalog = [
  { key: "first-task", title: "First Task Completed", description: "Finish your first study task.", category: "tasks", targetValue: 1 },
  { key: "five-tasks", title: "Five Tasks Finished", description: "Complete five study tasks.", category: "tasks", targetValue: 5 },
  { key: "fifty-tasks", title: "Task Champion", description: "Complete fifty study tasks.", category: "tasks", targetValue: 50 },
  { key: "five-day-streak", title: "5-Day Study Streak", description: "Study on five consecutive days.", category: "consistency", targetValue: 5 },
  { key: "ten-hours", title: "Ten Hours of Focus", description: "Log ten hours of focused study.", category: "focus", targetValue: 600 },
  { key: "weekly-goal", title: "Weekly Goal Achieved", description: "Reach a study goal you set for the week.", category: "goals", targetValue: 1 },
];

export async function GET() {
  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ message: "Sign in to view achievements." }, { status: 401 });
  try {
    const db = getDb();
    await db.insert(achievements).values(catalog).onConflictDoNothing({ target: achievements.key });
    const [completed, sessions, weeklyGoals, unlocked] = await Promise.all([
      db.select({ id: tasks.id, completedAt: tasks.completedAt }).from(tasks).where(and(eq(tasks.userId, userId), gte(tasks.completedAt, new Date(0)))),
      db.select({ durationMinutes: studySessions.durationMinutes, startsAt: studySessions.startsAt }).from(studySessions).where(eq(studySessions.userId, userId)),
      db.select({ currentValue: goals.currentValue, targetValue: goals.targetValue }).from(goals).where(and(eq(goals.userId, userId), eq(goals.period, "weekly"))),
      db.select({ achievementId: userAchievements.achievementId }).from(userAchievements).where(and(eq(userAchievements.userId, userId), gte(userAchievements.unlockedAt, new Date(0)))),
    ]);
    const taskCount = completed.length;
    const focusMinutes = sessions.reduce((sum, item) => sum + item.durationMinutes, 0);
    const weeklyGoalDone = weeklyGoals.some((goal) => goal.currentValue >= goal.targetValue);
    const activeDays = new Set([...completed.flatMap((task) => task.completedAt ? [task.completedAt.toISOString().slice(0, 10)] : []), ...sessions.map((session) => session.startsAt.toISOString().slice(0, 10))]);
    const streakDate = new Date();
    streakDate.setUTCHours(0, 0, 0, 0);
    if (!activeDays.has(streakDate.toISOString().slice(0, 10))) streakDate.setUTCDate(streakDate.getUTCDate() - 1);
    let streak = 0;
    while (activeDays.has(streakDate.toISOString().slice(0, 10))) { streak += 1; streakDate.setUTCDate(streakDate.getUTCDate() - 1); }
    const metrics: Record<string, number> = { "first-task": taskCount, "five-tasks": taskCount, "fifty-tasks": taskCount, "five-day-streak": streak, "ten-hours": focusMinutes, "weekly-goal": weeklyGoalDone ? 1 : 0 };
    const all = await db.select().from(achievements);
    const unlockedIds = new Set(unlocked.map((item) => item.achievementId));
    const existingRows = new Set(unlocked.map((item) => item.achievementId));
    for (const item of all) {
      if ((metrics[item.key] ?? 0) >= item.targetValue && !existingRows.has(item.id)) {
        await db.insert(userAchievements).values({ userId, achievementId: item.id, unlockedAt: new Date() }).onConflictDoNothing();
        unlockedIds.add(item.id);
      }
    }
    return NextResponse.json({ achievements: all.map((item) => ({ ...item, progress: Math.min(metrics[item.key] ?? 0, item.targetValue), unlocked: unlockedIds.has(item.id) })) });
  } catch (error) {
    console.error("Achievements load failed", error);
    return NextResponse.json({ message: "Could not load achievements." }, { status: 500 });
  }
}
