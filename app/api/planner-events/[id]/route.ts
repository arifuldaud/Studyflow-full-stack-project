import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { getDb } from "@/src/db";
import { plannerEvents } from "@/src/db/schema";
import { getSessionUserId } from "@/src/lib/auth";

type Context = { params: Promise<{ id: string }> };

export async function DELETE(_request: Request, context: Context) {
  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ message: "Sign in to delete planner events." }, { status: 401 });
  try {
    const { id } = await context.params;
    const [event] = await getDb().delete(plannerEvents).where(and(eq(plannerEvents.id, id), eq(plannerEvents.userId, userId))).returning({ id: plannerEvents.id });
    return event ? NextResponse.json({ ok: true }) : NextResponse.json({ message: "Event not found." }, { status: 404 });
  } catch (error) {
    console.error("Planner event delete failed", error);
    return NextResponse.json({ message: "Could not delete planner event." }, { status: 500 });
  }
}
