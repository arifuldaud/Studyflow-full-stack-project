import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { getDb } from "@/src/db";
import { goals } from "@/src/db/schema";
import { getSessionUserId } from "@/src/lib/auth";
import { goalSchema } from "@/src/lib/validation";

type Context = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, context: Context) {
  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ message: "Sign in to update goals." }, { status: 401 });
  const body = await request.json().catch(() => null);
  if (body && typeof body.completed === "boolean") {
    try {
      const { id } = await context.params;
      const [goal] = await getDb().update(goals).set({ currentValue: typeof body.currentValue === "number" ? body.currentValue : undefined, completedAt: body.completed ? new Date() : null })
        .where(and(eq(goals.id, id), eq(goals.userId, userId))).returning();
      return goal ? NextResponse.json({ goal }) : NextResponse.json({ message: "Goal not found." }, { status: 404 });
    } catch (error) {
      console.error("Goal completion update failed", error);
      return NextResponse.json({ message: "Could not update goal." }, { status: 500 });
    }
  }
  const parsed = goalSchema.partial().safeParse(body);
  if (!parsed.success) return NextResponse.json({ message: "Check the goal details and try again." }, { status: 400 });
  try {
    const { id } = await context.params;
    const [goal] = await getDb().update(goals).set({ ...parsed.data, targetDate: parsed.data.targetDate === undefined ? undefined : parsed.data.targetDate ? new Date(parsed.data.targetDate) : null })
      .where(and(eq(goals.id, id), eq(goals.userId, userId))).returning();
    return goal ? NextResponse.json({ goal }) : NextResponse.json({ message: "Goal not found." }, { status: 404 });
  } catch (error) {
    console.error("Goal update failed", error);
    return NextResponse.json({ message: "Could not update goal." }, { status: 500 });
  }
}

export async function DELETE(_request: Request, context: Context) {
  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ message: "Sign in to delete goals." }, { status: 401 });
  try {
    const { id } = await context.params;
    const [goal] = await getDb().delete(goals).where(and(eq(goals.id, id), eq(goals.userId, userId))).returning({ id: goals.id });
    return goal ? NextResponse.json({ ok: true }) : NextResponse.json({ message: "Goal not found." }, { status: 404 });
  } catch (error) {
    console.error("Goal deletion failed", error);
    return NextResponse.json({ message: "Could not delete goal." }, { status: 500 });
  }
}
