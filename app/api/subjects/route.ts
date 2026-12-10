import { NextResponse } from "next/server";
import { asc, eq } from "drizzle-orm";
import { getDb } from "@/src/db";
import { subjects, tasks, studySessions } from "@/src/db/schema";
import { getSessionUserId } from "@/src/lib/auth";
import { subjectSchema } from "@/src/lib/validation";

export async function GET() {
  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ message: "Sign in to view subjects." }, { status: 401 });
  try {
    const db = getDb();
    const rows = await db.select().from(subjects).where(eq(subjects.userId, userId)).orderBy(asc(subjects.name));
    const taskRows = await db.select({ subjectId: tasks.subjectId, completedAt: tasks.completedAt, estimatedMinutes: tasks.estimatedMinutes }).from(tasks).where(eq(tasks.userId, userId));
    const sessionRows = await db.select({ subjectId: studySessions.subjectId, durationMinutes: studySessions.durationMinutes }).from(studySessions).where(eq(studySessions.userId, userId));
    return NextResponse.json({ subjects: rows.map((subject) => ({
      ...subject,
      taskCount: taskRows.filter((task) => task.subjectId === subject.id).length,
      completedTasks: taskRows.filter((task) => task.subjectId === subject.id && task.completedAt).length,
      studyMinutes: sessionRows.filter((session) => session.subjectId === subject.id).reduce((sum, item) => sum + item.durationMinutes, 0),
    })) });
  } catch (error) {
    console.error("Subject list failed", error);
    return NextResponse.json({ message: "Could not load subjects." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ message: "Sign in to add a subject." }, { status: 401 });
  const parsed = subjectSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ message: "Enter a valid subject name and color." }, { status: 400 });
  try {
    const [subject] = await getDb().insert(subjects).values({ ...parsed.data, userId }).returning();
    return NextResponse.json({ subject }, { status: 201 });
  } catch (error) {
    console.error("Subject creation failed", error);
    return NextResponse.json({ message: "Could not create subject." }, { status: 500 });
  }
}
