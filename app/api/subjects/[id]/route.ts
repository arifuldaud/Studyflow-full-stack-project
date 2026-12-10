import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { getDb } from "@/src/db";
import { subjects } from "@/src/db/schema";
import { getSessionUserId } from "@/src/lib/auth";
import { subjectSchema } from "@/src/lib/validation";

type Context = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, context: Context) {
  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ message: "Sign in to update subjects." }, { status: 401 });
  const parsed = subjectSchema.partial().safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ message: "Check the subject details and try again." }, { status: 400 });
  try {
    const { id } = await context.params;
    const [subject] = await getDb().update(subjects).set(parsed.data).where(and(eq(subjects.id, id), eq(subjects.userId, userId))).returning();
    return subject ? NextResponse.json({ subject }) : NextResponse.json({ message: "Subject not found." }, { status: 404 });
  } catch (error) {
    console.error("Subject update failed", error);
    return NextResponse.json({ message: "Could not update subject." }, { status: 500 });
  }
}

export async function DELETE(_request: Request, context: Context) {
  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ message: "Sign in to delete subjects." }, { status: 401 });
  try {
    const { id } = await context.params;
    const [subject] = await getDb().delete(subjects).where(and(eq(subjects.id, id), eq(subjects.userId, userId))).returning({ id: subjects.id });
    return subject ? NextResponse.json({ ok: true }) : NextResponse.json({ message: "Subject not found." }, { status: 404 });
  } catch (error) {
    console.error("Subject deletion failed", error);
    return NextResponse.json({ message: "Could not delete subject." }, { status: 500 });
  }
}
