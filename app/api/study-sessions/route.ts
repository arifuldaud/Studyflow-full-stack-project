import { NextResponse } from "next/server";
import { and, desc, eq, gte } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/src/db";
import { studySessions, subjects } from "@/src/db/schema";
import { getSessionUserId } from "@/src/lib/auth";

const sessionSchema = z.object({
  title: z.string().trim().min(1).max(160),
  subjectId: z.string().uuid().nullable().optional(),
  startsAt: z.string().datetime().optional(),
  durationMinutes: z.number().int().min(1).max(600),
  sessionType: z.enum(["study", "focus", "break"]).default("focus"),
  completed: z.boolean().default(true),
});

export async function GET(request: Request) {
  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ message: "Sign in to view study sessions." }, { status: 401 });
  const since = new URL(request.url).searchParams.get("since");
  try {
    const clauses = [eq(studySessions.userId, userId)];
    if (since) clauses.push(gte(studySessions.startsAt, new Date(since)));
    const rows = await getDb().select({ session: studySessions, subjectName: subjects.name, subjectColor: subjects.color })
      .from(studySessions).leftJoin(subjects, eq(studySessions.subjectId, subjects.id)).where(and(...clauses)).orderBy(desc(studySessions.startsAt));
    return NextResponse.json({ sessions: rows.map((row) => ({ ...row.session, subjectName: row.subjectName, subjectColor: row.subjectColor })) });
  } catch (error) {
    console.error("Study sessions list failed", error);
    return NextResponse.json({ message: "Could not load study sessions." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ message: "Sign in to save a study session." }, { status: 401 });
  const parsed = sessionSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ message: "Check the session details." }, { status: 400 });
  try {
    const db = getDb();
    if (parsed.data.subjectId) {
      const [subject] = await db.select({ id: subjects.id }).from(subjects).where(and(eq(subjects.id, parsed.data.subjectId), eq(subjects.userId, userId))).limit(1);
      if (!subject) return NextResponse.json({ message: "Subject not found." }, { status: 400 });
    }
    const started = parsed.data.startsAt ? new Date(parsed.data.startsAt) : new Date(Date.now() - parsed.data.durationMinutes * 60_000);
    const [session] = await db.insert(studySessions).values({
      userId,
      title: parsed.data.title,
      subjectId: parsed.data.subjectId ?? null,
      startsAt: started,
      durationMinutes: parsed.data.durationMinutes,
      sessionType: parsed.data.sessionType,
      completedAt: parsed.data.completed ? new Date() : null,
    }).returning();
    return NextResponse.json({ session }, { status: 201 });
  } catch (error) {
    console.error("Study session save failed", error);
    return NextResponse.json({ message: "Could not save study session." }, { status: 500 });
  }
}
