import { NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { getDb } from "@/src/db";
import { goals } from "@/src/db/schema";
import { getSessionUserId } from "@/src/lib/auth";
import { goalSchema } from "@/src/lib/validation";

export async function GET() {
  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ message: "Sign in to view goals." }, { status: 401 });
  try {
    return NextResponse.json({ goals: await getDb().select().from(goals).where(eq(goals.userId, userId)).orderBy(desc(goals.createdAt)) });
  } catch (error) {
    console.error("Goal list failed", error);
    return NextResponse.json({ message: "Could not load goals." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const userId = await getSessionUserId();
  if (!userId) return NextResponse.json({ message: "Sign in to add a goal." }, { status: 401 });
  const parsed = goalSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ message: "Check the goal details and try again." }, { status: 400 });
  try {
    const [goal] = await getDb().insert(goals).values({ ...parsed.data, userId, targetDate: parsed.data.targetDate ? new Date(parsed.data.targetDate) : null }).returning();
    return NextResponse.json({ goal }, { status: 201 });
  } catch (error) {
    console.error("Goal creation failed", error);
    return NextResponse.json({ message: "Could not create goal." }, { status: 500 });
  }
}
