import { NextResponse } from "next/server";
import { and, desc, eq, ilike, isNotNull, isNull, or } from "drizzle-orm";
import { getDb } from "@/src/db";
import { tasks, subjects } from "@/src/db/schema";
import { getSessionUserId } from "@/src/lib/auth";
import { taskSchema } from "@/src/lib/validation";

export async function GET(request: Request) {
  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ message: "Sign in to view your tasks." }, { status: 401 });
  const params = new URL(request.url).searchParams;
  const status = params.get("status");
  const priority = params.get("priority");
  const subjectId = params.get("subjectId");
  const search = params.get("search")?.trim();
  const clauses = [eq(tasks.userId, userId)];
  if (status === "completed") clauses.push(isNotNull(tasks.completedAt));
  if (status === "pending") clauses.push(isNull(tasks.completedAt));
  if (["low", "medium", "high"].includes(priority ?? "")) clauses.push(eq(tasks.priority, priority!));
  if (subjectId) clauses.push(eq(tasks.subjectId, subjectId));
  if (search) clauses.push(or(ilike(tasks.title, `%${search}%`), ilike(tasks.notes, `%${search}%`))!);
  try {
    const rows = await getDb().select({ task: tasks, subjectName: subjects.name, subjectColor: subjects.color })
      .from(tasks).leftJoin(subjects, eq(tasks.subjectId, subjects.id)).where(and(...clauses)).orderBy(desc(tasks.createdAt));
    return NextResponse.json({ tasks: rows.map(({ task, subjectName, subjectColor }) => ({ ...task, subjectName, subjectColor })) });
  } catch (error) {
    console.error("Task list failed", error);
    return NextResponse.json({ message: "Could not load tasks." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ message: "Sign in to add a task." }, { status: 401 });
  const parsed = taskSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ message: "Check the task details and try again." }, { status: 400 });
  try {
    const db = getDb();
    if (parsed.data.subjectId) {
      const [subject] = await db.select({ id: subjects.id }).from(subjects).where(and(eq(subjects.id, parsed.data.subjectId), eq(subjects.userId, userId))).limit(1);
      if (!subject) return NextResponse.json({ message: "That subject was not found." }, { status: 400 });
    }
    const [task] = await db.insert(tasks).values({ ...parsed.data, dueAt: parsed.data.dueAt ? new Date(parsed.data.dueAt) : null, userId }).returning();
    return NextResponse.json({ task }, { status: 201 });
  } catch (error) {
    console.error("Task creation failed", error);
    return NextResponse.json({ message: "Could not create task." }, { status: 500 });
  }
}
