import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { getDb } from "@/src/db";
import { tasks, subjects } from "@/src/db/schema";
import { getSessionUserId } from "@/src/lib/auth";
import { taskSchema } from "@/src/lib/validation";

type Context = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, context: Context) {
  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ message: "Sign in to update tasks." }, { status: 401 });
  const { id } = await context.params;
  const body = await request.json().catch(() => null);
  if (body && typeof body.completed === "boolean") {
    try {
      const [task] = await getDb().update(tasks).set({ completedAt: body.completed ? new Date() : null, updatedAt: new Date() })
        .where(and(eq(tasks.id, id), eq(tasks.userId, userId))).returning();
      return task ? NextResponse.json({ task }) : NextResponse.json({ message: "Task not found." }, { status: 404 });
    } catch (error) {
      console.error("Task completion update failed", error);
      return NextResponse.json({ message: "Could not update task." }, { status: 500 });
    }
  }
  const parsed = taskSchema.partial().safeParse(body);
  if (!parsed.success) return NextResponse.json({ message: "Check the task details and try again." }, { status: 400 });
  try {
    const db = getDb();
    if (parsed.data.subjectId) {
      const [subject] = await db.select({ id: subjects.id }).from(subjects).where(and(eq(subjects.id, parsed.data.subjectId), eq(subjects.userId, userId))).limit(1);
      if (!subject) return NextResponse.json({ message: "That subject was not found." }, { status: 400 });
    }
    const [task] = await db.update(tasks).set({ ...parsed.data, dueAt: parsed.data.dueAt === undefined ? undefined : parsed.data.dueAt ? new Date(parsed.data.dueAt) : null, updatedAt: new Date() })
      .where(and(eq(tasks.id, id), eq(tasks.userId, userId))).returning();
    return task ? NextResponse.json({ task }) : NextResponse.json({ message: "Task not found." }, { status: 404 });
  } catch (error) {
    console.error("Task update failed", error);
    return NextResponse.json({ message: "Could not update task." }, { status: 500 });
  }
}

export async function DELETE(_request: Request, context: Context) {
  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ message: "Sign in to delete tasks." }, { status: 401 });
  const { id } = await context.params;
  try {
    const [task] = await getDb().delete(tasks).where(and(eq(tasks.id, id), eq(tasks.userId, userId))).returning({ id: tasks.id });
    return task ? NextResponse.json({ ok: true }) : NextResponse.json({ message: "Task not found." }, { status: 404 });
  } catch (error) {
    console.error("Task deletion failed", error);
    return NextResponse.json({ message: "Could not delete task." }, { status: 500 });
  }
}
