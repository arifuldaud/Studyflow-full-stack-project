import { NextResponse } from "next/server";
import { and, asc, eq, gte, lte } from "drizzle-orm";
import { getDb } from "@/src/db";
import { plannerEvents, subjects, tasks } from "@/src/db/schema";
import { getSessionUserId } from "@/src/lib/auth";
import { eventSchema } from "@/src/lib/validation";

export async function GET(request: Request) {
  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ message: "Sign in to view your planner." }, { status: 401 });
  const params = new URL(request.url).searchParams;
  const start = params.get("start");
  const end = params.get("end");
  try {
    const clauses = [eq(plannerEvents.userId, userId)];
    if (start) clauses.push(gte(plannerEvents.startsAt, new Date(start)));
    if (end) clauses.push(lte(plannerEvents.startsAt, new Date(end)));
    const rows = await getDb().select({ event: plannerEvents, subjectName: subjects.name, taskTitle: tasks.title })
      .from(plannerEvents).leftJoin(subjects, eq(plannerEvents.subjectId, subjects.id)).leftJoin(tasks, eq(plannerEvents.taskId, tasks.id))
      .where(and(...clauses)).orderBy(asc(plannerEvents.startsAt));
    return NextResponse.json({ events: rows.map((row) => ({ ...row.event, subjectName: row.subjectName, taskTitle: row.taskTitle })) });
  } catch (error) {
    console.error("Planner list failed", error);
    return NextResponse.json({ message: "Could not load planner events." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ message: "Sign in to schedule a session." }, { status: 401 });
  const parsed = eventSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ message: "Check the event details and times." }, { status: 400 });
  try {
    const db = getDb();
    if (parsed.data.subjectId) {
      const [subject] = await db.select({ id: subjects.id }).from(subjects).where(and(eq(subjects.id, parsed.data.subjectId), eq(subjects.userId, userId))).limit(1);
      if (!subject) return NextResponse.json({ message: "Subject not found." }, { status: 400 });
    }
    if (parsed.data.taskId) {
      const [task] = await db.select({ id: tasks.id }).from(tasks).where(and(eq(tasks.id, parsed.data.taskId), eq(tasks.userId, userId))).limit(1);
      if (!task) return NextResponse.json({ message: "Task not found." }, { status: 400 });
    }
    const [event] = await db.insert(plannerEvents).values({ ...parsed.data, userId, startsAt: new Date(parsed.data.startsAt), endsAt: new Date(parsed.data.endsAt) }).returning();
    return NextResponse.json({ event }, { status: 201 });
  } catch (error) {
    console.error("Planner event creation failed", error);
    return NextResponse.json({ message: "Could not create planner event." }, { status: 500 });
  }
}
